class PlayerInsights
  def self.call(account_id)
    Rails.cache.fetch("player_insights/v1/#{account_id}", expires_in: 15.minutes) do
      record = OpenDotaClient.get("/players/#{account_id}/wl")
      heroes = OpenDotaClient.get("/players/#{account_id}/heroes")
      {
        wins: record["win"], losses: record["lose"],
        heroes: Array(heroes).sort_by { |hero| -hero["games"].to_i }.first(8).map do |hero|
          { hero_id: hero["hero_id"], games: hero["games"], wins: hero["win"] }
        end
      }
    end
  end
end
