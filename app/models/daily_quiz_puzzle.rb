class DailyQuizPuzzle < ApplicationRecord
  has_many :daily_quiz_rounds, dependent: :restrict_with_exception

  validates :puzzle_date, :hero_id, :hero_name, :clues, presence: true
end
