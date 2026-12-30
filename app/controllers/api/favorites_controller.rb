class Api::FavoritesController < Api::BaseController
  before_action :require_api_user!, except: :index

  def index
    render json: { favorite_hero_ids: current_user ? current_user.user_favorites.pluck(:hero_id) : [] }
  end

  def create
    favorite = current_user.user_favorites.find_or_initialize_by(hero_id: params[:hero_id])
    if favorite.save
      render json: { success: true, hero_id: favorite.hero_id }, status: :created
    else
      render json: { errors: favorite.errors.full_messages }, status: :unprocessable_content
    end
  rescue ActiveRecord::RecordNotUnique
    render json: { success: true, hero_id: params[:hero_id].to_i }
  end

  def destroy
    favorite = current_user.user_favorites.find_by(hero_id: params[:id])
    if favorite&.destroy
      render json: { success: true, hero_id: favorite.hero_id }
    else
      render json: { error: "Герой не найден в избранном" }, status: :not_found
    end
  end
end
