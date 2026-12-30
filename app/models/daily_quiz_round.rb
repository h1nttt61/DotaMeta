class DailyQuizRound < ApplicationRecord
  belongs_to :user
  belongs_to :daily_quiz_puzzle

  validates :status, inclusion: { in: %w[playing won lost] }
  validates :hints_used, numericality: { only_integer: true, in: 0..3 }
  validates :points, numericality: { only_integer: true, in: 0..100 }
end
