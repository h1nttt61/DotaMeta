class CreateDailyQuiz < ActiveRecord::Migration[8.1]
  def change
    create_table :daily_quiz_puzzles do |t|
      t.date :puzzle_date, null: false
      t.integer :hero_id, null: false
      t.string :hero_name, null: false
      t.jsonb :clues, null: false
      t.timestamps
    end
    add_index :daily_quiz_puzzles, :puzzle_date, unique: true

    create_table :daily_quiz_rounds do |t|
      t.references :user, null: false, foreign_key: true
      t.references :daily_quiz_puzzle, null: false, foreign_key: true, index: false
      t.integer :hints_used, null: false, default: 0
      t.jsonb :guesses, null: false, default: []
      t.string :status, null: false, default: "playing"
      t.integer :points, null: false, default: 0
      t.datetime :completed_at
      t.timestamps
    end
    add_index :daily_quiz_rounds, [ :user_id, :daily_quiz_puzzle_id ], unique: true, name: "index_daily_quiz_rounds_on_user_and_puzzle"
    add_check_constraint :daily_quiz_rounds, "hints_used BETWEEN 0 AND 3", name: "daily_quiz_hints_range"
    add_check_constraint :daily_quiz_rounds, "points BETWEEN 0 AND 100", name: "daily_quiz_points_range"
    add_check_constraint :daily_quiz_rounds, "status IN ('playing', 'won', 'lost')", name: "daily_quiz_status"
  end
end
