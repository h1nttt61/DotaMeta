# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_30_130000) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "daily_quiz_puzzles", force: :cascade do |t|
    t.date "puzzle_date", null: false
    t.integer "hero_id", null: false
    t.string "hero_name", null: false
    t.jsonb "clues", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["puzzle_date"], name: "index_daily_quiz_puzzles_on_puzzle_date", unique: true
  end

  create_table "daily_quiz_rounds", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.bigint "daily_quiz_puzzle_id", null: false
    t.integer "hints_used", default: 0, null: false
    t.jsonb "guesses", default: [], null: false
    t.string "status", default: "playing", null: false
    t.integer "points", default: 0, null: false
    t.datetime "completed_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["user_id", "daily_quiz_puzzle_id"], name: "index_daily_quiz_rounds_on_user_and_puzzle", unique: true
    t.index ["user_id"], name: "index_daily_quiz_rounds_on_user_id"
    t.check_constraint "hints_used >= 0 AND hints_used <= 3", name: "daily_quiz_hints_range"
    t.check_constraint "points >= 0 AND points <= 100", name: "daily_quiz_points_range"
    t.check_constraint "status::text = ANY (ARRAY['playing'::character varying, 'won'::character varying, 'lost'::character varying]::text[])", name: "daily_quiz_status"
  end

  create_table "draft_hero_pair_stats", force: :cascade do |t|
    t.datetime "collected_at", null: false
    t.datetime "created_at", null: false
    t.integer "games", default: 0, null: false
    t.integer "hero_id", null: false
    t.string "kind", null: false
    t.integer "other_hero_id", null: false
    t.string "patch"
    t.string "source", default: "pro", null: false
    t.datetime "updated_at", null: false
    t.integer "wins", default: 0, null: false
    t.index ["kind", "hero_id", "other_hero_id", "source", "patch"], name: "idx_draft_hero_pair_stats_unique", unique: true
    t.index ["kind", "hero_id"], name: "index_draft_hero_pair_stats_on_kind_and_hero_id"
  end

  create_table "draft_snapshots", force: :cascade do |t|
    t.string "name", null: false
    t.jsonb "payload", default: {}, null: false
    t.datetime "collected_at", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["name"], name: "index_draft_snapshots_on_name", unique: true
  end

  create_table "hero_stats", force: :cascade do |t|
    t.datetime "created_at", null: false
    t.bigint "hero_id", null: false
    t.integer "matches"
    t.decimal "pick_rate"
    t.datetime "updated_at", null: false
    t.decimal "win_rate"
    t.integer "wins"
    t.index ["hero_id"], name: "index_hero_stats_on_hero_id"
  end

  create_table "heroes", force: :cascade do |t|
    t.datetime "created_at", null: false
    t.string "localized_name"
    t.string "name"
    t.string "primary_attr"
    t.jsonb "roles"
    t.datetime "updated_at", null: false
  end

  create_table "regional_players", force: :cascade do |t|
    t.string "country"
    t.datetime "created_at", null: false
    t.integer "current_rank"
    t.datetime "last_seen_at"
    t.string "nickname", null: false
    t.string "normalized_name", null: false
    t.uuid "player_key", default: -> { "gen_random_uuid()" }, null: false
    t.string "region", null: false
    t.bigint "team_id"
    t.string "team_tag"
    t.datetime "updated_at", null: false
    t.index ["player_key"], name: "index_regional_players_on_player_key", unique: true
    t.index ["region", "current_rank"], name: "index_regional_players_on_region_and_current_rank"
    t.index ["region", "normalized_name"], name: "index_regional_players_on_region_and_normalized_name"
    t.index ["region", "team_id"], name: "index_regional_players_on_region_and_team_id"
  end

  create_table "solid_cable_messages", force: :cascade do |t|
    t.binary "channel", null: false
    t.binary "payload", null: false
    t.datetime "created_at", null: false
    t.bigint "channel_hash", null: false
    t.index ["channel"], name: "index_solid_cable_messages_on_channel"
    t.index ["channel_hash"], name: "index_solid_cable_messages_on_channel_hash"
    t.index ["created_at"], name: "index_solid_cable_messages_on_created_at"
  end

  create_table "user_favorites", force: :cascade do |t|
    t.datetime "created_at", null: false
    t.integer "hero_id"
    t.datetime "updated_at", null: false
    t.bigint "user_id", null: false
    t.index ["user_id", "hero_id"], name: "index_user_favorites_on_user_id_and_hero_id", unique: true
    t.index ["user_id"], name: "index_user_favorites_on_user_id"
  end

  create_table "users", force: :cascade do |t|
    t.datetime "created_at", null: false
    t.string "email", default: "", null: false
    t.string "encrypted_password", default: "", null: false
    t.datetime "remember_created_at"
    t.datetime "reset_password_sent_at"
    t.string "reset_password_token"
    t.string "steam_id"
    t.datetime "updated_at", null: false
    t.string "username"
    t.index ["email"], name: "index_users_on_email", unique: true
    t.index ["reset_password_token"], name: "index_users_on_reset_password_token", unique: true
    t.index ["steam_id"], name: "index_users_on_steam_id", unique: true, where: "((steam_id IS NOT NULL) AND ((steam_id)::text <> ''::text))"
  end

  add_foreign_key "daily_quiz_rounds", "daily_quiz_puzzles"
  add_foreign_key "daily_quiz_rounds", "users"
  add_foreign_key "hero_stats", "heroes"
  add_foreign_key "user_favorites", "users"
end
