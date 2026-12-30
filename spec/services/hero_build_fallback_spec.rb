require "rails_helper"

RSpec.describe HeroBuildFallback do
  it "returns phase counts with completed items only" do
    allow(OpenDotaClient).to receive(:get).with("/heroes/82/itemPopularity").and_return(
      "early_game_items" => { "1" => 10, "2" => 20, "3" => 30, "4" => 40 }, "mid_game_items" => {}, "late_game_items" => {}
    )
    allow(DotaItemCatalog).to receive(:call).and_return(
      1 => { key: "blink", name: "Blink Dagger", cost: 2250, quality: "component" },
      2 => { key: "component", name: "Component", cost: 1200, quality: "component" },
      3 => { key: "yasha", name: "Yasha", cost: 2000, quality: "artifact", component: true },
      4 => { key: "ultimate_orb", name: "Ultimate Orb", cost: 2800, quality: "secret_shop" }
    )
    expect(described_class.call(82)["early_game_items"]).to eq([ { key: "blink", name: "Blink Dagger", count: 10 } ])
  end
end
