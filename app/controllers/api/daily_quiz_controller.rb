class Api::DailyQuizController < Api::BaseController
  before_action :require_api_user!
  before_action :require_steam!
  before_action :disable_cache
  rescue_from DailyQuiz::Play::InvalidAction, with: :invalid_action

  def show
    render json: { round: DailyQuiz::RoundView.call(round), heroes: DailyQuiz::Catalog.heroes }
  end

  def hint
    check_date!
    DailyQuiz::Play.new(round).hint!(params[:hint_index])
    render json: { round: DailyQuiz::RoundView.call(round) }
  end

  def guess
    check_date!
    DailyQuiz::Play.new(round).guess!(params[:hero_id])
    render json: { round: DailyQuiz::RoundView.call(round) }
  end

  def leaderboard
    render json: { leaderboard: DailyQuiz::Leaderboard.call }
  end

  private

  def require_steam!
    return if performed? || current_user&.steam_id.present?

    render json: { error: "Привяжи Steam для участия" }, status: :forbidden
  end

  def disable_cache
    response.headers["Cache-Control"] = "no-store"
  end

  def round
    @round ||= DailyQuizRound.create_or_find_by!(user: current_user, daily_quiz_puzzle: DailyQuiz::PuzzleFor.call)
  end

  def check_date!
    raise DailyQuiz::Play::InvalidAction, "День сменился. Обнови игру" unless params[:puzzle_date] == Time.current.utc.to_date.iso8601
  end

  def invalid_action(error)
    render json: { error: error.message }, status: :conflict
  end
end
