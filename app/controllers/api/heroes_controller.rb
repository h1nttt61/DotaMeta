class Api::HeroesController < Api::BaseController
  def index
    render json: HeroMetaService.call(params[:role].presence || "ALL")
  rescue ArgumentError => e
    render json: { error: e.message }, status: :bad_request
  rescue OpenDotaClient::Error => e
    Rails.logger.warn(e.message)
    render json: { error: "Статистика героев временно недоступна" }, status: :service_unavailable
  end
end
