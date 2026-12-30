class Api::PlayerMatchesController < ApplicationController
  def index
    account_id = params[:account_id].to_i
    offset_string = params.fetch(:offset, "0").to_s
    unless account_id.between?(1, 4_294_967_294) && offset_string.match?(/\A\d{1,5}\z/) &&
           offset_string.to_i <= PlayerMatchHistory::MAX_OFFSET
      return render json: { error: "Некорректный запрос" }, status: :bad_request
    end

    render json: PlayerMatchHistory.call(account_id, offset_string.to_i)
  rescue OpenDotaClient::Error
    render json: { error: "История матчей OpenDota временно недоступна" }, status: :service_unavailable
  end
end
