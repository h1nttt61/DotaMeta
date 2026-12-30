class PlayerMatchHistory
  PAGE_SIZE = 20
  MAX_OFFSET = 10_000

  def self.call(account_id, offset)
    Rails.cache.fetch("player_matches/v1/#{account_id}/#{offset}", expires_in: 5.minutes) do
      data = OpenDotaClient.get("/players/#{account_id}/matches", params: { limit: PAGE_SIZE, offset: offset })
      raise OpenDotaClient::Error, "Invalid matches response" unless data.is_a?(Array)

      view = DotaMatchView.new
      { matches: data.map { |match| view.summary(match) },
        next_offset: data.size == PAGE_SIZE && offset + PAGE_SIZE <= MAX_OFFSET ? offset + PAGE_SIZE : nil }
    end
  end
end
