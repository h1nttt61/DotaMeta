class Api::HeroesController < Api::BaseController
  def index
    render json: HeroMetaService.call(params[:role].presence || "ALL")
  rescue ArgumentError => e
    render json: { error: e.message }, status: :bad_request
  rescue OpenDotaClient::Error => e
    Rails.logger.warn(e.message)
    render json: { error: "Статистика героев временно недоступна" }, status: :service_unavailable
  end

  def builds
    requested = params[:position].presence
    if requested && (!requested.is_a?(String) || !requested.match?(/\A[1-5]\z/))
      return render(json: { error: "Неизвестная позиция" }, status: :bad_request)
    end

    hero_id = params[:id].to_i
    projection = <<~SQL.squish
      collected_at, payload->'patch' AS build_patch,
      (SELECT COALESCE(jsonb_agg(entry), '[]'::jsonb)
       FROM jsonb_array_elements(COALESCE(payload->'builds', '[]'::jsonb)) entry
       WHERE entry->>'hero_id' = '#{hero_id}') AS hero_builds
    SQL
    snapshot = DraftSnapshot.select(projection).find_by(name: "builds")
    groups = Array(snapshot&.[]("hero_builds"))
    position = requested&.to_i || groups.max_by { |row| row["games"] }&.dig("position")
    group = groups.find { |row| row["position"] == position }
    fallback = HeroBuildFallback.call(hero_id) if group.blank? || group["items"].blank?
    render json: { position: position, positions: groups.map { |row| { position: row["position"], games: row["games"] } },
                   build: group, fallback: fallback, patch: snapshot&.[]("build_patch"), collected_at: snapshot&.collected_at }
  end
end
