require "rails_helper"

RSpec.describe "Heroes API", type: :request do
  let(:heroes) do
    [
      { "id" => 1, "localized_name" => "Anti-Mage", "roles" => [ "Carry" ], "pub_pick" => 100 },
      { "id" => 5, "localized_name" => "Crystal Maiden", "roles" => [ "Support", "Disabler" ], "pub_pick" => 200 }
    ]
  end

  before do
    allow(OpenDotaClient).to receive(:get).with("/heroStats").and_return(heroes)
    allow(OpenDotaClient).to receive(:get).with("/constants/patch").and_return([ { "name" => "test" } ])
  end

  it "returns aggregate hero statistics and patch" do
    get "/api/heroes"
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body["patch"]).to eq("test")
    expect(response.parsed_body["heroes"].first).to include(heroes.first.merge("positions" => [ 1 ], "position_source" => "curated"))
  end

  it "filters by role" do
    get "/api/heroes", params: { role: "Carry" }
    expect(response.parsed_body["heroes"].pluck("id")).to eq([ 1 ])
  end

  it "uses curated positions before broad OpenDota role tags" do
    get "/api/heroes", params: { role: "HardSupport" }
    expect(response.parsed_body["heroes"].pluck("id")).to eq([ 5 ])
  end

  it "rejects unknown roles" do
    get "/api/heroes", params: { role: "unknown" }
    expect(response).to have_http_status(:bad_request)
  end

  it "reports upstream failures" do
    allow(OpenDotaClient).to receive(:get).with("/heroStats").and_raise(OpenDotaClient::Error)
    get "/api/heroes"
    expect(response).to have_http_status(:service_unavailable)
  end

  it "returns only the requested hero and position build" do
    allow(HeroBuildFallback).to receive(:call).and_return(nil)
    DraftSnapshot.create!(name: "builds", collected_at: Time.current, payload: { patch: 61, builds: [
      { hero_id: 86, position: 2, games: 3, items: [] }, { hero_id: 86, position: 4, games: 5, items: [] }
    ] })
    get "/api/heroes/86/builds", params: { position: 2 }
    expect(response.parsed_body.dig("build", "position")).to eq(2)
    expect(response.parsed_body.dig("build", "games")).to eq(3)
    expect(response.parsed_body["patch"]).to eq(61)
    get "/api/heroes/86/builds", params: { position: 9 }
    expect(response).to have_http_status(:bad_request)
    get "/api/heroes/86/builds", params: { position: [ 1 ] }
    expect(response).to have_http_status(:bad_request)
  end
end
