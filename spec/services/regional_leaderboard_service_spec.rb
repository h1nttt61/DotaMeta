require "rails_helper"

RSpec.describe RegionalLeaderboardService do
  let(:service) { described_class.new("europe") }
  let(:row) do
    { region: "europe", nickname: "Player", normalized_name: "player", team_id: 42, team_tag: "ABC", country: "ru", rank: 1 }
  end

  it "preserves profile links across refreshes and separates duplicate nicknames" do
    first = service.send(:persist_players, [ row, row.merge(rank: 2, team_id: 43) ])
    second = service.send(:persist_players, [ row.merge(rank: 3), row.merge(rank: 4, team_id: 43) ])
    expect(second.map { |player| player[:player_key] }).to eq(first.map { |player| player[:player_key] })
    expect(RegionalPlayer.count).to eq(2)
    expect(RegionalPlayer.find_by!(player_key: first.first[:player_key]).current_rank).to eq(3)
  end

  it "writes a full ranking in a bounded number of queries" do
    rows = 100.times.map { |index| row.merge(nickname: "Player#{index}", normalized_name: "player#{index}", rank: index + 1) }
    queries = []
    subscriber = ActiveSupport::Notifications.subscribe("sql.active_record") do |*args|
      sql = args.last[:sql]
      queries << sql unless sql.match?(/\A(?:BEGIN|COMMIT|SAVEPOINT|RELEASE|ROLLBACK)/i)
    end
    service.send(:persist_players, rows)
    expect(queries.size).to be <= 4
  ensure
    ActiveSupport::Notifications.unsubscribe(subscriber) if subscriber
  end
end
