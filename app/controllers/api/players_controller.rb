module Api
  class PlayersController < ApplicationController
    def form
      id = params[:account_id].to_i
      return head :bad_request unless id.between?(1, 4_294_967_294)

      render json: PlayerForm.call(id)
    rescue OpenDotaClient::Error
      render json: { error: "Форма игрока временно недоступна" }, status: :service_unavailable
    end

    def insights
      id = params[:account_id].to_i
      return head :bad_request unless id.between?(1, 4_294_967_294)

      render json: PlayerInsights.call(id)
    rescue OpenDotaClient::Error
      render json: { error: "Статистика OpenDota временно недоступна" }, status: :service_unavailable
    end

    def show
      account_id = params[:account_id]

      unless account_id.match?(/\A\d+\z/) && account_id.to_i.between?(1, 4_294_967_294)
        return render json: {
          error: "Некорректный ID игрока"
        }, status: :bad_request
      end

      player = PlayerProfileService.call(account_id)

      render json: player
    rescue OpenDotaClient::Error
      render json: {
        error: "Не удалось загрузить профиль игрока"
      }, status: :service_unavailable
    end
  end
end
