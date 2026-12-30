require "rails_helper"

RSpec.describe RegionalPlayer, type: :model do
  it "normalizes names and assigns a public key" do
    player = described_class.create!(nickname: "  Player  ", region: "europe")
    expect(player.nickname).to eq("Player")
    expect(player.normalized_name).to eq("player")
    expect(player.player_key).to be_present
  end

  it "rejects unknown regions" do
    expect(described_class.new(nickname: "Player", region: "unknown")).not_to be_valid
  end
end
