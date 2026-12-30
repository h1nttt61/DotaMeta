class Api::MatchesController < ApplicationController
  def show
    render json: DotaMatchDetails.call(params[:id])
  rescue OpenDotaClient::Error
    render json: { error: "Данные матча OpenDota временно недоступны" }, status: :service_unavailable
  end
end
