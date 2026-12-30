class PlayerProfileService
  def self.call(account_id)
    id = account_id.to_i
    Rails.cache.fetch("player_profile/v2/#{id}", expires_in: 5.minutes) do
      data = OpenDotaClient.get("/players/#{id}")
      profile = data["profile"] || {}
      {
        id: id, nickname: profile["personaname"].presence || "Игрок ##{id}",
        avatar: profile["avatarfull"], steam_url: profile["profileurl"],
        estimated_mmr: data["computed_mmr"], rank_tier: data["rank_tier"],
        leaderboard_rank: data["leaderboard_rank"]
      }
    end
  end
end
