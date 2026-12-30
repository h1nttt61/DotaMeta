require "rails_helper"

RSpec.describe "Steam connection", type: :request do
  let(:user) { User.create!(email: "steam@example.com", username: "SteamPlayer", password: "password123") }

  def login
    post "/api/auth/login", params: { email: user.email, password: "password123" }, as: :json
  end

  def start_link
    post "/auth/steam"
    expect(response).to have_http_status(:found)
    URI.decode_www_form(URI(response.location).query).to_h
  end

  it "redirects to the HTTPS Steam endpoint with a session-bound return URL" do
    login
    query = start_link
    expect(URI(response.location).to_s).to start_with("https://steamcommunity.com/openid/login?")
    expect(query["openid.mode"]).to eq("checkid_setup")
    expect(query["openid.return_to"]).to include("/auth/steam/callback?state=")
  end

  it "links only a verified assertion for the same session and rejects replay" do
    login
    query = start_link
    callback = URI(query.fetch("openid.return_to"))
    allow(SteamOpenId).to receive(:verify).and_return("76561198000000001")
    get callback.request_uri
    expect(user.reload.steam_id).to eq("76561198000000001")
    get callback.request_uri
    expect(SteamOpenId).to have_received(:verify).once
  end

  it "rejects a mismatched state before verification" do
    login
    start_link
    expect(SteamOpenId).not_to receive(:verify)
    get "/auth/steam/callback", params: { state: "wrong" }
    expect(user.reload.steam_id).to be_nil
  end

  it "requires a signed-in user to start" do
    post "/auth/steam"
    expect(response.location).to include("steam_error=auth_required")
  end
end
