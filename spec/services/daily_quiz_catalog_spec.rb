require "rails_helper"

RSpec.describe DailyQuiz::Catalog do
  it "has unique hero ids and four clues per hero" do
    heroes = described_class::HEROES
    expect(heroes.map { |hero| hero.fetch("id") }.uniq.size).to eq(heroes.size)
    expect(heroes).to all(satisfy { |hero| hero.fetch("clues").size == 4 && hero.fetch("name").present? })
  end

  it "keeps a daily puzzle stable after its creation" do
    date = Date.new(2026, 12, 30)
    first = DailyQuiz::PuzzleFor.call(date)
    expect(DailyQuiz::PuzzleFor.call(date).id).to eq(first.id)
  end
end
