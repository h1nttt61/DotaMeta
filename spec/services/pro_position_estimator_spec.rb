require "rails_helper"

RSpec.describe ProPositionEstimator do
  let(:players) do
    [ [ 1, 1, 90 ], [ 2, 2, 75 ], [ 3, 3, 50 ], [ 4, 3, 12 ], [ 5, 1, 8 ] ].map do |id, lane, hits|
      { "hero_id" => id, "lane_role" => lane, "lh_t" => Array.new(10, 0) + [ hits ] }
    end
  end

  it "estimates distinct positions from lanes and last hits" do
    expect(described_class.call(players)).to eq(1 => 1, 2 => 2, 3 => 3, 4 => 4, 5 => 5)
  end

  it "skips incomplete teams" do
    players.first.delete("lh_t")
    expect(described_class.call(players)).to be_nil
  end
end
