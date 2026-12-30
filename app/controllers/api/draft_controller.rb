class Api::DraftController < Api::BaseController
  def pro_stats
    snapshot = DraftSnapshot.find_by(name: "pro")
    render json: snapshot ? snapshot.payload.merge("collected_at" => snapshot.collected_at) : {
      matches_analyzed: 0, synergies: [], counters: [], status: "not_collected"
    }
  end
end
