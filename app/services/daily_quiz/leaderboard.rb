module DailyQuiz
  class Leaderboard
    def self.call
      DailyQuizRound.joins(:user)
        .where(status: %w[won lost])
        .where.not(users: { steam_id: [ nil, "" ] })
        .group("users.id", "users.username")
        .order(Arel.sql("SUM(daily_quiz_rounds.points) DESC, COUNT(*) FILTER (WHERE daily_quiz_rounds.status = 'won') DESC, users.id ASC"))
        .limit(100)
        .pluck("users.username", Arel.sql("SUM(daily_quiz_rounds.points)"), Arel.sql("COUNT(*)"),
               Arel.sql("COUNT(*) FILTER (WHERE daily_quiz_rounds.status = 'won')"))
        .each_with_index.map do |(username, points, played, solved), index|
          { rank: index + 1, username: username, points: points.to_i, played: played.to_i, solved: solved.to_i }
        end
    end
  end
end
