
class DraftHeroPairStat < ApplicationRecord
  validates :kind, inclusion: { in: %w[synergy counter] }
  validates :hero_id, :other_hero_id, :games, :wins, :collected_at, presence: true
  validates :games, numericality: { greater_than_or_equal_to: 0 }
  validates :wins, numericality: { greater_than_or_equal_to: 0 }
end
