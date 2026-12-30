class ProPositionEstimator
  # Estimate positions from lane assignments and last hits at ten minutes.
  # Skip incomplete or ambiguous teams rather than inventing positions.
  def self.call(players)
    return nil unless players.size == 5 && players.all? { |p| p["lane_role"].to_i.between?(1, 4) && p.dig("lh_t", 10).is_a?(Numeric) }

    ranked = players.sort_by { |p| -p.dig("lh_t", 10) }
    assignments = (1..5).to_a.permutation.map do |positions|
      score = players.each_with_index.sum do |player, index|
        position = positions[index]
        lane = player["lane_role"].to_i
        rank = ranked.index(player)
        lane_score = case lane
        when 1 then [ 1, 5 ].include?(position) ? 5 : 0
        when 2 then position == 2 ? 8 : 0
        when 3 then [ 3, 4 ].include?(position) ? 5 : 0
        else [ 4, 5 ].include?(position) ? 2 : 0
        end
        lane_score - (rank - (position - 1)).abs + (player["is_roaming"] && position >= 4 ? 2 : 0)
      end
      [ score, positions ]
    end.sort_by { |score, _| -score }
    return nil if assignments[0][0] == assignments[1][0]

    players.zip(assignments.first[1]).to_h { |player, position| [ player["hero_id"].to_i, position ] }
  end
end
