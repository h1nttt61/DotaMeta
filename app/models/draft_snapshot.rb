class DraftSnapshot < ApplicationRecord
  validates :name, presence: true, uniqueness: true
  validates :collected_at, presence: true
end
