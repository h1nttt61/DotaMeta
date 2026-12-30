class Api::BaseController < ApplicationController
  protect_from_forgery with: :exception

  rescue_from ActionController::InvalidAuthenticityToken do
    render json: { error: "Недействительный CSRF-токен" }, status: :unprocessable_content
  end

  private

  def require_api_user!
    render json: { error: "Требуется авторизация" }, status: :unauthorized unless current_user
  end
end
