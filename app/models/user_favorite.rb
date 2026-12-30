class UserFavorite < ApplicationRecord
  belongs_to :user
  validates :hero_id, numericality: { only_integer: true, greater_than: 0 }, uniqueness: { scope: :user_id }
end
