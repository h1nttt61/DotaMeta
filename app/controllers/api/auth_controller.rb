class Api::AuthController < Api::BaseController
  before_action :require_api_user!, only: [ :update_profile ]

  def status
    render json: { authenticated: current_user.present?, user: current_user && user_data(current_user) }
  end

  def register
    user = User.new(params.permit(:email, :username, :password, :password_confirmation))
    if user.save
      sign_in(:user, user)
      render json: { authenticated: true, user: user_data(user) }, status: :created
    else
      render json: { errors: user.errors.full_messages }, status: :unprocessable_content
    end
  end

  def login
    user = User.find_for_database_authentication(email: params[:email].to_s.strip.downcase)
    if user && params[:password].is_a?(String) && user.valid_password?(params[:password])
      sign_in(:user, user)
      render json: { authenticated: true, user: user_data(user) }
    else
      render json: { errors: [ "Неверный email или пароль." ] }, status: :unauthorized
    end
  end

  def logout
    sign_out(:user)
    render json: { authenticated: false, user: nil }
  end

  def update_profile
    if current_user.update(params.permit(:username))
      render json: { authenticated: true, user: user_data(current_user) }
    else
      render json: { errors: current_user.errors.full_messages }, status: :unprocessable_content
    end
  end

  private

  def user_data(user)
    { id: user.id, email: user.email, username: user.username, steam_id: user.steam_id, steam_connected: user.steam_id.present? }
  end
end
