require "rails_helper"

RSpec.describe "Steam connection", type: :request do
  before do
    allow_any_instance_of(OmniAuth::Strategies::OpenID)
      .to receive(:request_phase).and_return([ 200, { "content-type" => "text/plain" }, [ "ready" ] ])
  end

  it "rejects a request without a CSRF token" do
    post "/auth/steam"
    expect(response).not_to have_http_status(:ok)
  end

  it "accepts a Rails CSRF token from the same session" do
    get "/api/csrf"
    token = response.parsed_body.fetch("csrf_token")
    post "/auth/steam", params: { authenticity_token: token }
    expect(response).to have_http_status(:ok)
  end
end
