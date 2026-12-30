require "rails_helper"

RSpec.describe "Daily quiz", type: :request do
  let(:headers) { { "HTTP_ORIGIN" => "http://localhost:5173" } }
  let(:user) { User.create!(email: "quiz@example.com", username: "QuizPlayer", password: "password123", steam_id: "76561198000000001") }
  let(:puzzle) do
    DailyQuizPuzzle.create!(puzzle_date: Time.current.utc.to_date, hero_id: 1, hero_name: "Anti-Mage",
                            clues: [ "Фраза", "Описание", "Mana Break", "Blink" ])
  end

  def login
    post "/api/auth/login", params: { email: user.email, password: "password123" }, headers: headers, as: :json
    expect(response).to have_http_status(:ok)
  end

  def play(path, params = {})
    post "/api/daily-quiz/#{path}", params: { puzzle_date: puzzle.puzzle_date.iso8601 }.merge(params), headers: headers, as: :json
  end

  it "requires a signed-in Steam account for the game and ranking" do
    get "/api/daily-quiz"
    expect(response).to have_http_status(:unauthorized)
    user.update!(steam_id: nil)
    login
    get "/api/daily-quiz"
    expect(response).to have_http_status(:forbidden)
    get "/api/daily-quiz/leaderboard"
    expect(response).to have_http_status(:forbidden)
  end

  it "only exposes unlocked clues and keeps a single round" do
    puzzle
    login
    2.times { get "/api/daily-quiz" }
    data = response.parsed_body
    expect(data.dig("round", "clues")).to eq([ { "kind" => "phrase", "text" => "Фраза" } ])
    expect(data.dig("round", "answer")).to be_nil
    expect(data.fetch("heroes").first.keys).to contain_exactly("id", "name", "aliases")
    expect(DailyQuizRound.where(user: user, daily_quiz_puzzle: puzzle).count).to eq(1)
    expect(response.headers["Cache-Control"]).to include("no-store")
  end

  it "charges for hints and wrong guesses and locks the final score" do
    puzzle
    login
    play("hint", hint_index: 0)
    expect(response.parsed_body.dig("round", "clues").size).to eq(2)
    play("hint", hint_index: 0)
    expect(response).to have_http_status(:conflict)
    play("guess", hero_id: 2)
    play("guess", hero_id: 2)
    expect(response).to have_http_status(:conflict)
    play("guess", hero_id: 1, points: 9999)
    expect(response.parsed_body.dig("round", "points")).to eq(70)
    expect(response.parsed_body.dig("round", "answer", "name")).to eq("Anti-Mage")
    play("hint", hint_index: 1)
    expect(response).to have_http_status(:conflict)
    get "/api/daily-quiz/leaderboard"
    expect(response.parsed_body.fetch("leaderboard").first).to include("username" => "QuizPlayer", "points" => 70, "solved" => 1)
  end

  it "rejects invalid and stale submissions and ends after four misses" do
    puzzle
    login
    play("guess", hero_id: "1abc")
    expect(response).to have_http_status(:conflict)
    play("guess", hero_id: 2, puzzle_date: "2000-01-01")
    expect(response).to have_http_status(:conflict)
    [ 2, 3, 4, 5 ].each { |id| play("guess", hero_id: id) }
    expect(response.parsed_body.dig("round", "status")).to eq("lost")
    expect(response.parsed_body.dig("round", "points")).to eq(0)
    play("guess", hero_id: 1)
    expect(response).to have_http_status(:conflict)
  end

  it "opens at most three hints" do
    puzzle
    login
    3.times { |index| play("hint", hint_index: index) }
    expect(response.parsed_body.dig("round", "clues").size).to eq(4)
    play("hint", hint_index: 3)
    expect(response).to have_http_status(:conflict)
    play("guess", hero_id: 1)
    expect(response.parsed_body.dig("round", "points")).to eq(40)
  end
end
