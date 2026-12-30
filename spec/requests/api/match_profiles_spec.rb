require "rails_helper"

RSpec.describe "Match profiles", type: :request do
  before do
    allow(DotaItemCatalog).to receive(:call).and_return({})
  end

  it "paginates player history and rejects invalid offsets" do
    allow(OpenDotaClient).to receive(:get).with("/players/123/matches", params: { limit: 20, offset: 0 })
      .and_return([ { "match_id" => 321, "player_slot" => 0, "radiant_win" => true } ])
    get "/api/players/123/matches"
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.dig("matches", 0, "result")).to eq("win")
    expect(response.parsed_body["next_offset"]).to be_nil
    get "/api/players/123/matches", params: { offset: "-1" }
    expect(response).to have_http_status(:bad_request)
    get "/api/players/4294967295/matches"
    expect(response).to have_http_status(:bad_request)
  end

  it "returns match players without private replay fields" do
    allow(OpenDotaClient).to receive(:get).with("/matches/321").and_return(
      "match_id" => 321, "radiant_win" => true, "version" => 1,
      "players" => [ { "account_id" => 123, "player_slot" => 0, "hero_id" => 1,
                        "purchase_log" => [ { "key" => "blink", "time" => 100 } ], "chat" => "private" } ]
    )
    get "/api/matches/321"
    expect(response).to have_http_status(:ok)
    player = response.parsed_body.fetch("players").first
    expect(player.dig("purchases", 0, "time")).to eq(100)
    expect(player).not_to have_key("chat")
  end

  it "reports upstream errors without exposing exception details" do
    allow(OpenDotaClient).to receive(:get).and_raise(OpenDotaClient::Error, "upstream failure")
    get "/api/matches/321"
    expect(response).to have_http_status(:service_unavailable)
    expect(response.body).not_to include("upstream failure")
  end
end
