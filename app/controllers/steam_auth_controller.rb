class SteamAuthController < ApplicationController
  skip_before_action :verify_authenticity_token, only: :callback

  def callback
    return finish("steam_error=auth_required") unless current_user

    auth = request.env["omniauth.auth"]
    uid = auth && auth["uid"].to_s
    match = %r{\Ahttps://steamcommunity\.com/openid/id/(7656119\d{10})\z}.match(uid.to_s)
    return finish("steam_error=auth_failed") unless auth && auth["provider"] == "steam" && match

    current_user.update!(steam_id: match[1])
    finish("steam_connected=true")
  rescue ActiveRecord::RecordNotUnique, ActiveRecord::RecordInvalid
    finish("steam_error=already_connected")
  end

  def failure
    finish("steam_error=auth_failed")
  end

  private

  def finish(query)
    redirect_to "#{ENV.fetch("FRONTEND_URL", Rails.env.production? ? "" : "http://localhost:5173")}/?#{query}", allow_other_host: true
  end
end
