Rails.application.configure do
  config.content_security_policy do |policy|
    policy.default_src :self
    policy.script_src :self
    policy.style_src :self, :unsafe_inline
    policy.img_src :self, :data, "https://cdn.cloudflare.steamstatic.com", "https://*.steamstatic.com", "https://*.steamcdn-a.akamaihd.net", "https://*.steamusercontent.com"
    policy.connect_src :self, "https://api.opendota.com", *(Rails.env.development? ? [ "ws://localhost:5173", "http://localhost:5173" ] : [])
    policy.object_src :none
    policy.base_uri :self
    policy.frame_ancestors :none
    policy.form_action :self, "https://steamcommunity.com"
  end
end
