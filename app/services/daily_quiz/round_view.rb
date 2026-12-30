module DailyQuiz
  class RoundView
    KINDS = %w[phrase description skill skill].freeze

    def self.call(round)
      puzzle = round.daily_quiz_puzzle
      finished = round.status != "playing"
      {
        puzzle_date: puzzle.puzzle_date,
        status: round.status,
        hints_used: round.hints_used,
        clues: puzzle.clues.first(round.hints_used + 1).each_with_index.map do |clue, index|
          { kind: KINDS.fetch(index), text: clue }
        end,
        guesses: round.guesses,
        points: round.points,
        answer: finished ? { id: puzzle.hero_id, name: puzzle.hero_name } : nil
      }
    end
  end
end
