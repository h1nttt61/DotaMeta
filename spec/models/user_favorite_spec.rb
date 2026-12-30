require "rails_helper"

RSpec.describe UserFavorite, type: :model do
  let(:user) { User.create!(email: "favorite@example.com", password: "password123") }

  it "prevents duplicate favorites" do
    described_class.create!(user: user, hero_id: 1)
    expect(described_class.new(user: user, hero_id: 1)).not_to be_valid
  end

  it "rejects invalid hero IDs" do
    expect(described_class.new(user: user, hero_id: 0)).not_to be_valid
  end
end
