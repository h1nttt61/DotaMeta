require "rails_helper"

RSpec.describe DraftAi::ProMatchStatsService do
  subject(:service) { described_class.new }

  let(:players) do
    (1..10).map { |id| { "hero_id" => id, "player_slot" => id <= 5 ? id - 1 : 128 + id - 6 } }
  end

  before do
    allow(service).to receive(:sleep)
    allow(OpenDotaClient).to receive(:get).with("/proMatches").and_return([ { "match_id" => 123 } ])
    allow(OpenDotaClient).to receive(:get).with("/constants/items").and_return({})
    allow(OpenDotaClient).to receive(:get).with("/matches/123").and_return(
      { "patch" => 1, "radiant_win" => true, "players" => players }
    )
  end

  it "records directional counters and unordered synergies in a snapshot" do
    service.call
    payload = DraftSnapshot.find_by!(name: "pro").payload
    expect(payload["matches_analyzed"]).to eq(1)
    expect(payload["hero_stats"]).to include(hash_including("hero_id" => 1, "games" => 1, "wins" => 1))
    expect(payload["hero_stats"]).to include(hash_including("hero_id" => 6, "games" => 1, "wins" => 0))
    expect(payload["synergies"].size).to eq(20)
    expect(payload["counters"].size).to eq(50)
    expect(payload["counters"]).to include(hash_including("hero_id" => 1, "other_hero_id" => 6, "wins" => 1))
    expect(payload["counters"]).to include(hash_including("hero_id" => 6, "other_hero_id" => 1, "wins" => 0))
  end

  it "counts bans only when the match includes draft data" do
    allow(OpenDotaClient).to receive(:get).with("/matches/123").and_return(
      { "patch" => 1, "radiant_win" => true, "players" => players,
        "picks_bans" => [ { "hero_id" => 11, "is_pick" => false }, { "hero_id" => 1, "is_pick" => true } ] }
    )
    service.call
    payload = DraftSnapshot.find_by!(name: "pro").payload
    expect(payload["ban_matches"]).to eq(1)
    expect(payload["hero_stats"]).to include(hash_including("hero_id" => 11, "games" => 0, "bans" => 1))
  end

  it "preserves the previous snapshot when no valid matches are available" do
    DraftSnapshot.create!(name: "pro", payload: { "old" => true }, collected_at: Time.current)
    allow(OpenDotaClient).to receive(:get).with("/proMatches").and_return([])
    expect { service.call }.to raise_error(/Insufficient/)
    expect(DraftSnapshot.find_by!(name: "pro").payload).to eq("old" => true)
  end

  it "records position statistics only when both teams can be estimated" do
    allow(ProPositionEstimator).to receive(:call).and_return({ 1 => 1 }, { 6 => 5 })
    service.call
    payload = DraftSnapshot.find_by!(name: "pro").payload
    expect(payload["position_matches"]).to eq(1)
    expect(payload["position_stats"]).to include(hash_including("hero_id" => 1, "position" => 1, "wins" => 1))
  end
end
