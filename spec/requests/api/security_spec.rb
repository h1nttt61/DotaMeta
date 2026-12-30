require "rails_helper"

RSpec.describe "API security", type: :request do
  around do |example|
    previous = ActionController::Base.allow_forgery_protection
    ActionController::Base.allow_forgery_protection = true
    example.run
  ensure
    ActionController::Base.allow_forgery_protection = previous
  end

  it "rejects a matching origin without a CSRF token" do
    post "/api/auth/login", params: { email: "a@example.com", password: "password" },
         headers: { "HTTP_ORIGIN" => "http://www.example.com" }, as: :json
    expect(response).to have_http_status(:unprocessable_content)
  end

  it "accepts a token issued to the same session" do
    get "/api/csrf"
    token = response.parsed_body.fetch("csrf_token")
    post "/api/auth/login", params: { email: "a@example.com", password: "password" },
         headers: { "HTTP_X_CSRF_TOKEN" => token }, as: :json
    expect(response).to have_http_status(:unauthorized)
  end

  it "requires authentication to update a profile" do
    get "/api/csrf"
    token = response.parsed_body.fetch("csrf_token")
    patch "/api/auth/profile", params: { username: "test" }, headers: { "HTTP_X_CSRF_TOKEN" => token }, as: :json
    expect(response).to have_http_status(:unauthorized)
  end
end
