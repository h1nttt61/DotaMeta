module DailyQuiz
  class Play
    class InvalidAction < StandardError; end

    def initialize(round)
      @round = round
    end

    def hint!(index)
      @round.with_lock do
        ensure_playing!
        raise InvalidAction, "Подсказка уже открыта" unless index.to_s == @round.hints_used.to_s
        raise InvalidAction, "Подсказок больше нет" if @round.hints_used >= 3

        @round.update!(hints_used: @round.hints_used + 1)
      end
    end

    def guess!(value)
      id = Integer(value.to_s, 10, exception: false)
      raise InvalidAction, "Выбери героя из списка" unless id && Catalog.find(id) && value.to_s == id.to_s

      @round.with_lock do
        ensure_playing!
        raise InvalidAction, "Этот герой уже выбран" if @round.guesses.include?(id)

        guesses = @round.guesses + [ id ]
        if id == @round.daily_quiz_puzzle.hero_id
          points = [ 10, 100 - 20 * @round.hints_used - 10 * @round.guesses.size ].max
          @round.update!(guesses: guesses, status: "won", points: points, completed_at: Time.current)
        elsif guesses.size >= 4
          @round.update!(guesses: guesses, status: "lost", points: 0, completed_at: Time.current)
        else
          @round.update!(guesses: guesses)
        end
      end
    end

    private

    def ensure_playing!
      raise InvalidAction, "Игра уже завершена" unless @round.status == "playing"
    end
  end
end
