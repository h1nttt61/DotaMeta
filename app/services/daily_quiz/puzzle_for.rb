require "openssl"

module DailyQuiz
  class PuzzleFor
    def self.call(date = Time.current.utc.to_date)
      existing = DailyQuizPuzzle.find_by(puzzle_date: date)
      return existing if existing

      cycle, position = date.jd.divmod(Catalog::HEROES.size)
      key = Rails.application.secret_key_base
      deck = Catalog::HEROES.sort_by do |hero|
        OpenSSL::HMAC.hexdigest("SHA256", key, "daily-quiz-v1:#{cycle}:#{hero.fetch('id')}")
      end
      hero = deck.fetch(position)
      DailyQuizPuzzle.create_or_find_by!(puzzle_date: date) do |puzzle|
        puzzle.hero_id = hero.fetch("id")
        puzzle.hero_name = hero.fetch("name")
        puzzle.clues = hero.fetch("clues")
      end
    end
  end
end
