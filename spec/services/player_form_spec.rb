require "rails_helper"

RSpec.describe PlayerForm do
  it "summarizes the recent sample and current streak" do
    matches = [
      { match_id: 1, hero_id: 2, result: "win", kills: 4, deaths: 1, assists: 2 },
      { match_id: 2, hero_id: 2, result: "win", kills: 3, deaths: 2, assists: 4 },
      { match_id: 3, hero_id: 3, result: "loss", kills: 1, deaths: 2, assists: 1 }
    ]
    allow(PlayerMatchHistory).to receive(:call).with(123, 0).and_return(matches: matches)
    form = described_class.call(123)
    expect(form).to include(games: 3, wins: 2, losses: 1, kda: 3.0, streak: { result: "win", count: 2 })
    expect(form[:heroes].first).to eq(hero_id: 2, games: 2, wins: 2)
    expect(form[:recent].first).to eq(match_id: 1, hero_id: 2, result: "win")
  end

  it "handles an empty public history" do
    allow(PlayerMatchHistory).to receive(:call).with(123, 0).and_return(matches: [])
    expect(described_class.call(123)).to include(games: 0, kda: 0.0, streak: { result: nil, count: 0 })
  end
end
