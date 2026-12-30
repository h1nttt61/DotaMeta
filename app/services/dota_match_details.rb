class DotaMatchDetails
  def self.call(match_id)
    Rails.cache.fetch("match_details/v1/#{match_id}", expires_in: 5.minutes) do
      match = OpenDotaClient.get("/matches/#{match_id}")
      raise OpenDotaClient::Error, "Invalid match response" unless match.is_a?(Hash) && match["players"].is_a?(Array)

      view = DotaMatchView.new
      {
        match_id: match["match_id"], start_time: match["start_time"], duration: match["duration"],
        radiant_win: match["radiant_win"], radiant_score: match["radiant_score"], dire_score: match["dire_score"],
        game_mode: match["game_mode"], parsed: match["version"].present?,
        players: match["players"].map { |player| view.player(player) }.sort_by { |player| player[:player_slot].to_i }
      }
    end
  end
end
