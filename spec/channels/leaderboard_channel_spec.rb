require "rails_helper"

RSpec.describe LeaderboardChannel, type: :channel do
  it "subscribes to leaderboard updates" do
    subscribe
    expect(subscription).to be_confirmed
    expect(subscription).to have_stream_from("leaderboard")
  end
end
