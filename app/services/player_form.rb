class PlayerForm
  def self.call(account_id)
    matches = PlayerMatchHistory.call(account_id, 0).fetch(:matches)
    wins = matches.count { |match| match[:result] == "win" }
    kills = matches.sum { |match| match[:kills].to_i }
    deaths = matches.sum { |match| match[:deaths].to_i }
    assists = matches.sum { |match| match[:assists].to_i }
    heroes = matches.group_by { |match| match[:hero_id] }.map do |hero_id, games|
      { hero_id: hero_id, games: games.size, wins: games.count { |game| game[:result] == "win" } }
    end.sort_by { |hero| [ -hero[:games], hero[:hero_id].to_i ] }.first(5)
    streak = matches.first&.dig(:result)
    {
      games: matches.size, wins: wins, losses: matches.size - wins,
      kda: (kills + assists).to_f / [ deaths, 1 ].max,
      streak: { result: streak, count: matches.take_while { |match| match[:result] == streak }.size },
      recent: matches.first(10).map { |match| match.slice(:match_id, :hero_id, :result) }, heroes: heroes
    }
  end
end
