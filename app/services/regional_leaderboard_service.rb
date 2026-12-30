require "net/http"
require "json"
require "uri"
require "set"

class RegionalLeaderboardService
  BASE_URL = "https://www.dota2.com/webapi/ILeaderboard/GetDivisionLeaderboard/v0001"
  REGIONS = %w[europe americas se_asia china].freeze
  LIMIT = 1500

  def self.call(region)
    new(region).call
  end

  def initialize(region)
    @region = region.to_s.downcase
    raise ArgumentError, "Некорректный регион" unless REGIONS.include?(@region)
  end

  def call
    Rails.cache.fetch("regional_leaderboard/#{@region}", expires_in: 30.minutes) do
      fetch_players
    end
  rescue Timeout::Error, SocketError, IOError, SystemCallError, OpenSSL::SSL::SSLError, RuntimeError => e
    Rails.logger.warn("Regional leaderboard refresh failed: #{e.class}")
    cached = RegionalPlayer.where(region: @region).order(:current_rank).limit(LIMIT)
    raise if cached.empty?
    cached.map do |player|
      { player_key: player.player_key, rank: player.current_rank, nickname: player.nickname,
        team_id: player.team_id, team_tag: player.team_tag, country: player.country, region: player.region }
    end
  end

  private

  def fetch_players
    uri = URI(BASE_URL)
    uri.query = URI.encode_www_form(
      division: @region,
      leaderboard: 0
    )

    response = Net::HTTP.start(
      uri.host,
      uri.port,
      use_ssl: true,
      open_timeout: 5,
      read_timeout: 10
    ) do |http|
      request = Net::HTTP::Get.new(uri)
      request["User-Agent"] = "Mozilla/5.0"
      request["Referer"] = "https://www.dota2.com/leaderboards"
      http.request(request)
    end

    unless response.is_a?(Net::HTTPSuccess)
      raise "Dota 2 API error: HTTP #{response.code}"
    end

    data = JSON.parse(response.body)
    players = data["leaderboard"] || data.dig("result", "leaderboard") || []

    rows = players.first(LIMIT).filter_map do |player|
      nickname = player["name"].to_s.strip

      next if nickname.empty?

      {
        rank: player["rank"],
        nickname: nickname,
        normalized_name: nickname.downcase,
        team_id: player["team_id"],
        team_tag: player["team_tag"],
        country: player["country"],
        region: @region
      }
    end

    persist_players(rows)
  end

  def persist_players(rows)
    RegionalPlayer.transaction do
      lock_id = 78_542_200 + REGIONS.index(@region)
      RegionalPlayer.connection.execute("SELECT pg_advisory_xact_lock(#{lock_id})")
      existing = RegionalPlayer.where(region: @region).to_a.group_by(&:normalized_name)
      used = Set.new
      now = Time.current
      records = rows.map do |player|
        candidates = Array(existing[player[:normalized_name]]).reject { |record| used.include?(record.id) }
        record = match_candidate(candidates, player)
        used << record.id if record
        player.slice(:region, :nickname, :normalized_name, :team_id, :team_tag, :country).merge(
          player_key: record&.player_key || SecureRandom.uuid, current_rank: player[:rank],
          last_seen_at: now, created_at: now, updated_at: now
        )
      end
      if records.any?
        RegionalPlayer.upsert_all(records, unique_by: :index_regional_players_on_player_key, record_timestamps: false,
          update_only: %i[nickname team_id team_tag country current_rank last_seen_at updated_at])
      end
      records.map do |record|
        record.slice(:player_key, :nickname, :team_id, :team_tag, :country, :region)
              .merge(rank: record[:current_rank])
      end
    end
  end

  def match_candidate(candidates, player)
    exact = candidates.select { |record| record.team_id == player[:team_id] && record.country == player[:country] }
    return exact.first if exact.one?
    country = candidates.select { |record| record.country == player[:country] }
    return country.first if country.one? && player[:country].present?
    team = candidates.select { |record| record.team_id == player[:team_id] }
    return team.first if team.one? && player[:team_id].present?
    candidates.first if candidates.one?
  end
end
