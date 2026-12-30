require "rails_helper"

RSpec.describe DotaMatchView do
  let(:catalog) do
    blink = { id: 1, key: "blink", name: "Blink Dagger" }
    { 1 => blink, "blink" => blink }
  end
  let(:view) { described_class.new(catalog) }

  it "formats match results from the player's side" do
    summary = view.summary("match_id" => 123, "player_slot" => 130, "radiant_win" => false, "item_0" => 1)
    expect(summary).to include(result: "win", items: [ include(name: "Blink Dagger") ])
  end

  it "orders purchase timings, resolves items and hides anonymous account IDs" do
    player = view.player("account_id" => 4_294_967_295, "player_slot" => 0, "item_0" => 1,
                         "purchase_log" => [ { "key" => "blink", "time" => 600 }, { "key" => "item_blink", "time" => -30 } ])
    expect(player[:account_id]).to be_nil
    expect(player[:purchases_available]).to be(true)
    expect(player[:purchases].map { |entry| entry[:time] }).to eq([ -30, 600 ])
    expect(player[:purchases].first[:item][:name]).to eq("Blink Dagger")
  end

  it "distinguishes an unparsed match from an empty purchase log" do
    expect(view.player("player_slot" => 0)[:purchases_available]).to be(false)
    expect(view.player("player_slot" => 0, "purchase_log" => [])[:purchases_available]).to be(true)
  end
end
