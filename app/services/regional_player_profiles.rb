class RegionalPlayerProfiles
  def self.call(player)
    Rails.cache.fetch("regional_profile_candidates/v1/#{player.player_key}", expires_in: 15.minutes) do
      matches = OpenDotaClient.get("/search", params: { q: player.nickname.first(60) })
      candidates = Array(matches).filter_map do |entry|
        id = entry["account_id"].to_i
        next unless id.between?(1, 4_294_967_294)
        { id: id, nickname: entry["personaname"], avatar: entry["avatarfull"], team_match: false }
      end

      if player.team_id.present?
        pros = begin
          Rails.cache.fetch("opendota_pro_directory/v1", expires_in: 1.hour) { OpenDotaClient.get("/proPlayers") }
        rescue OpenDotaClient::Error
          []
        end
        exact = Array(pros).select do |entry|
          entry["team_id"].to_s == player.team_id.to_s &&
            [ entry["name"], entry["personaname"] ].compact.any? { |name| name.strip.casecmp?(player.nickname) } &&
            entry["account_id"].to_i.between?(1, 4_294_967_294)
        end
        if exact.size == 1
          pro = exact.first
          candidates.reject! { |candidate| candidate[:id] == pro["account_id"].to_i }
          candidates.unshift(id: pro["account_id"].to_i, nickname: pro["name"].presence || pro["personaname"],
                             avatar: pro["avatarfull"], team_match: true)
        end
      end
      candidates.uniq { |candidate| candidate[:id] }.first(8)
    end
  end
end
