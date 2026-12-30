OmniAuth.config.request_validation_phase =
  OmniAuth::AuthenticityTokenProtection.new(key: :_csrf_token)

if Rails.env.production? && ENV["APP_HOST"].present?
  OmniAuth.config.full_host = "https://#{ENV.fetch("APP_HOST")}"
end

Rails.application.config.middleware.use OmniAuth::Builder do
  provider :open_id,
           name: "steam",
           identifier: "https://steamcommunity.com/openid/"
end
