require "rails_helper"

RSpec.describe DailyQuiz::Leaderboard do
  def create_player(name, steam_id)
    User.create!(username: name, email: "#{name}@example.com", password: "password123", steam_id: steam_id)
  end

  def create_round(user, date, status, points)
    puzzle = DailyQuizPuzzle.create!(puzzle_date: date, hero_id: 1, hero_name: "Anti-Mage", clues: [ "a", "b", "c", "d" ])
    DailyQuizRound.create!(user: user, daily_quiz_puzzle: puzzle, status: status, points: points)
  end

  it "sums completed rounds and excludes unlinked players and unfinished games" do
    first = create_player("first", "76561198000000011")
    second = create_player("second", "76561198000000012")
    unlinked = create_player("unlinked", nil)
    create_round(first, Date.new(2026, 1, 1), "won", 80)
    create_round(first, Date.new(2026, 1, 2), "won", 70)
    create_round(second, Date.new(2026, 1, 3), "won", 100)
    create_round(second, Date.new(2026, 1, 4), "playing", 0)
    create_round(unlinked, Date.new(2026, 1, 5), "won", 100)

    expect(described_class.call).to eq([
      { rank: 1, username: "first", points: 150, played: 2, solved: 2 },
      { rank: 2, username: "second", points: 100, played: 1, solved: 1 }
    ])
  end
end
