require "rails_helper"

RSpec.describe ProItemBuilds do
  let(:items) do
    {
      "staff" => { "cost" => 1200, "qual" => "component" },
      "force_staff" => { "cost" => 2200, "qual" => "rare", "components" => [ "staff" ], "dname" => "Force Staff" },
      "glimmer_cape" => { "cost" => 2150, "qual" => "rare", "dname" => "Glimmer Cape" },
      "tango" => { "cost" => 90, "qual" => "consumable" }
    }
  end
  let(:player) do
    { "hero_id" => 86, "purchase_log" => [
      { "key" => "staff", "time" => 400 }, { "key" => "force_staff", "time" => 800 },
      { "key" => "glimmer_cape", "time" => 1000 }, { "key" => "tango", "time" => -80 }
    ] }
  end

  it "keeps completed items by position and deduplicates matches across refreshes" do
    builds = described_class.new(items)
    teams = [ [ [ player ], { 86 => 2 }, true ] ]
    2.times { builds.record_match("123", 61, teams) }
    group = builds.payload[:builds].first
    expect(group).to include(hero_id: 86, position: 2, games: 1)
    expect(group[:items].pluck(:key)).to contain_exactly("force_staff", "glimmer_cape")
    expect(group[:items].first[:wins]).to eq(1)
    restored = described_class.new(items, builds.payload.as_json)
    restored.record_match("123", 61, teams)
    expect(restored.payload[:builds].first[:games]).to eq(1)
    restored.record_match("124", 62, teams)
    expect(restored.payload[:matches].size).to eq(1)
  end
end
