Rails.application.routes.draw do
  root "home#index"
  get "up" => "rails/health#show", as: :rails_health_check
  devise_for :users, skip: :all
  post "/auth/steam", to: "steam_auth#start"
  get "/auth/steam/callback", to: "steam_auth#callback"
  get "/auth/failure", to: "steam_auth#failure"

  namespace :api do
    get "meta/patch", to: "meta#patch"
    get "heroes", to: "heroes#index"
    get "heroes/:id/builds", to: "heroes#builds", constraints: { id: /\d+/ }
    get "csrf", to: "csrf#show"
    get "auth/status", to: "auth#status"
    post "auth/register", to: "auth#register"
    post "auth/login", to: "auth#login"
    delete "auth/logout", to: "auth#logout"
    patch "auth/profile", to: "auth#update_profile"
    get "leaderboard", to: "leaderboard#index"
    get "players/:account_id", to: "players#show", constraints: { account_id: /\d+/ }
    get "players/:account_id/matches", to: "player_matches#index", constraints: { account_id: /\d{1,10}/ }
    get "players/:account_id/insights", to: "players#insights", constraints: { account_id: /\d{1,10}/ }
    get "players/:account_id/form", to: "players#form", constraints: { account_id: /\d{1,10}/ }
    get "matches/:id", to: "matches#show", constraints: { id: /[1-9]\d{0,19}/ }
    get "teams", to: "teams#index"
    get "teams/:id", to: "team_profiles#show", constraints: { id: /\d+/ }
    get "regional-leaderboard", to: "regional_leaderboards#index"
    get "regional-players/:player_key", to: "regional_players#show"
    get "regional-players/:player_key/profiles", to: "regional_players#profiles"
    get "draft/pro-stats", to: "draft#pro_stats"
    get "daily-quiz", to: "daily_quiz#show"
    post "daily-quiz/hint", to: "daily_quiz#hint"
    post "daily-quiz/guess", to: "daily_quiz#guess"
    get "daily-quiz/leaderboard", to: "daily_quiz#leaderboard"
    resources :favorites, only: [ :index, :create, :destroy ]
  end

  # React Router routes. Keep API and authentication errors as 404s.
  get "*path", to: "home#index", constraints: ->(request) { request.path.match?(%r{\A/(heroes|meta|matches|draft|draft-lab|daily-quiz|compare|register|login|profile|leaderboard|teams|regional-players)(/[^/.]+)?\z}) }
end
