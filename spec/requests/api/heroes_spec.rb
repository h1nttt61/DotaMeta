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
end
