require "rails_helper"

RSpec.describe RegionalPlayerProfiles do
  let(:player) { instance_double(RegionalPlayer, player_key: "test-key", nickname: "Player", team_id: 42) }

  it "marks a unique matching nickname and team while keeping other candidates separate" do
    allow(OpenDotaClient).to receive(:get).with("/search", params: { q: "Player" })
      .and_return([ { "account_id" => 10, "personaname" => "Player" } ])
    allow(OpenDotaClient).to receive(:get).with("/proPlayers").and_return([
      { "account_id" => 20, "name" => "Player", "team_id" => 42 },
      { "account_id" => 10, "name" => "Player", "team_id" => 11 }
    ])
    expect(described_class.call(player)).to include(
      include(id: 20, team_match: true), include(id: 10, team_match: false)
    )
  end

  it "does not mark ambiguous matches as verified" do
    allow(OpenDotaClient).to receive(:get).with("/search", params: { q: "Player" })
      .and_return([ { "account_id" => 10, "personaname" => "Player" } ])
    allow(OpenDotaClient).to receive(:get).with("/proPlayers").and_return([
      { "account_id" => 10, "name" => "Player", "team_id" => 42 },
      { "account_id" => 20, "name" => "Player", "team_id" => 42 }
    ])
    expect(described_class.call(player).none? { |candidate| candidate[:team_match] }).to be(true)
  end
end
