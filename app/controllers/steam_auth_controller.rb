class SteamAuthController < ApplicationController
  protect_from_forgery with: :exception
  skip_before_action :verify_authenticity_token, only: :callback

  def start
    return finish("steam_error=auth_required") unless current_user

    state = SecureRandom.hex(32)
    return_to = "#{request.base_url}/auth/steam/callback?#{URI.encode_www_form(state: state)}"
    session[:steam_link] = { "state" => state, "return_to" => return_to, "user_id" => current_user.id }
    redirect_to SteamOpenId.authorization_url(return_to: return_to, realm: "#{request.base_url}/"), allow_other_host: true
  end

  def callback
    pending = session.delete(:steam_link)
    return finish("steam_error=auth_failed") unless current_user && pending &&
      pending["user_id"] == current_user.id && params[:state].is_a?(String) &&
      ActiveSupport::SecurityUtils.secure_compare(pending["state"], params[:state]) &&
      pending["return_to"].start_with?("#{request.base_url}/auth/steam/callback?")

    steam_id = SteamOpenId.verify(request.query_parameters, return_to: pending["return_to"])
    return finish("steam_error=auth_failed") unless steam_id

    current_user.update!(steam_id: steam_id)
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
