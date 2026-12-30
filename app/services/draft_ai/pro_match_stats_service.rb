class DraftAi::ProMatchStatsService
  MATCH_LIMIT = 40
  REQUEST_INTERVAL = 1.1

  def initialize
    @last_request_at = nil
  end

  def call
    # A PostgreSQL advisory lock prevents overlapping scheduled refreshes.
    ApplicationRecord.transaction do
      locked = ApplicationRecord.connection.select_value("SELECT pg_try_advisory_xact_lock(78542109)")
      raise "Draft refresh already running" unless locked

      summaries = request("/proMatches")
      raise "Invalid pro match list" unless summaries.is_a?(Array)
      synergies = Hash.new { |h, k| h[k] = { games: 0, wins: 0 } }
      counters = Hash.new { |h, k| h[k] = { games: 0, wins: 0 } }
      positions = Hash.new { |h, k| h[k] = { games: 0, wins: 0 } }
      heroes = Hash.new { |h, k| h[k] = { games: 0, wins: 0, bans: 0 } }
      ban_matches = 0
      position_matches = 0
      builds = nil
      patch = nil
      analyzed = 0

      summaries.uniq { |m| m["match_id"] }.first(MATCH_LIMIT).each do |summary|
        id = summary["match_id"].to_s
        next unless id.match?(/\A\d+\z/)
        match = request("/matches/#{id}")
        next unless match.is_a?(Hash) && match["patch"].present?
        patch ||= match["patch"]
        next unless match["patch"] == patch && [ true, false ].include?(match["radiant_win"])
        players = Array(match["players"]).select { |p| p["hero_id"].to_i.positive? }
        next unless players.size == 10 && players.map { |p| p["hero_id"] }.uniq.size == 10
        radiant, dire = players.partition { |p| p.key?("isRadiant") ? p["isRadiant"] == true : p["player_slot"].to_i < 128 }
        next unless radiant.size == 5 && dire.size == 5
        win = match["radiant_win"]
        [ [ radiant, win ], [ dire, !win ] ].each do |team, won|
          team.each do |player|
            stats = heroes[player["hero_id"].to_i]
            stats[:games] += 1
            stats[:wins] += 1 if won
          end
        end
        if match["picks_bans"].is_a?(Array) && match["picks_bans"].any?
          ban_matches += 1
          match["picks_bans"].each do |entry|
            id = entry["hero_id"].to_i
            heroes[id][:bans] += 1 if id.positive? && entry["is_pick"] == false
          end
        end
        record_pairs(synergies, radiant, win)
        record_pairs(synergies, dire, !win)
        record_counters(counters, radiant, dire, win)
        record_counters(counters, dire, radiant, !win)
        radiant_positions = ProPositionEstimator.call(radiant)
        dire_positions = ProPositionEstimator.call(dire)
        if radiant_positions && dire_positions
          radiant_positions.each { |hero, position| record(positions, [ hero, position ], win) }
          dire_positions.each { |hero, position| record(positions, [ hero, position ], !win) }
          position_matches += 1
          builds ||= ProItemBuilds.new(request("/constants/items"), DraftSnapshot.find_by(name: "builds")&.payload || {})
          builds.record_match(id, patch, [ [ radiant, radiant_positions, win ], [ dire, dire_positions, !win ] ])
        end
        analyzed += 1
      end

      raise "Insufficient valid matches; existing snapshot preserved" if analyzed.zero?
      payload = { matches_requested: MATCH_LIMIT, matches_analyzed: analyzed, current_patch: patch,
                  ban_matches: ban_matches,
                  hero_stats: heroes.map { |hero, stats| stats.merge(hero_id: hero) },
                  position_matches: position_matches,
                  position_stats: positions.map { |(hero, position), stats| stats.merge(hero_id: hero, position: position) },
                  sample_scope: "recent_professional_matches", synergies: format_stats(synergies), counters: format_stats(counters) }
      now = Time.current
      DraftSnapshot.upsert({ name: "pro", payload: payload, collected_at: now, created_at: now, updated_at: now }, unique_by: :name)
      if builds
        DraftSnapshot.upsert({ name: "builds", payload: builds.payload, collected_at: now, created_at: now, updated_at: now }, unique_by: :name)
      end
      payload
    end
  end

  private

  def request(path)
    if @last_request_at
      wait = REQUEST_INTERVAL - (Process.clock_gettime(Process::CLOCK_MONOTONIC) - @last_request_at)
      sleep(wait) if wait.positive?
    end
    @last_request_at = Process.clock_gettime(Process::CLOCK_MONOTONIC)
    OpenDotaClient.get(path)
  end

  def record_pairs(stats, team, won)
    team.map { |p| p["hero_id"].to_i }.sort.combination(2) { |pair| record(stats, pair, won) }
  end

  def record_counters(stats, team, opponents, won)
    team.map { |p| p["hero_id"].to_i }.product(opponents.map { |p| p["hero_id"].to_i }).each do |pair|
      record(stats, pair, won)
    end
  end

  def record(stats, pair, won)
    stats[pair][:games] += 1
    stats[pair][:wins] += 1 if won
  end

  def format_stats(stats)
    stats.map do |(first, second), values|
      { hero_id: first, other_hero_id: second, games: values[:games], wins: values[:wins] }
    end.sort_by { |row| -row[:games] }
  end
end
