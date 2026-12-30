module Api
  class RegionalPlayersController < ApplicationController
    def profiles
      player = RegionalPlayer.find_by!(player_key: params[:player_key])
      render json: { candidates: RegionalPlayerProfiles.call(player) }
    rescue ActiveRecord::RecordNotFound
      render json: { error: "Игрок не найден" }, status: :not_found
    rescue OpenDotaClient::Error
      render json: { error: "Поиск OpenDota временно недоступен" }, status: :service_unavailable
    end

    def show
      player = RegionalPlayer.find_by!(player_key: params[:player_key])

      render json: {
        player: {
          player_key: player.player_key,
          nickname: player.nickname,
          region: player.region,
          rank: player.current_rank,
          country: player.country,
          team_id: player.team_id,
          team_tag: player.team_tag,
          last_seen_at: player.last_seen_at
        }
      }
    rescue ActiveRecord::RecordNotFound
      render json: {
        error: "Игрок не найден"
      }, status: :not_found
    end
  end
end
