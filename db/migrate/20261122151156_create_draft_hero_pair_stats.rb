
class CreateDraftHeroPairStats < ActiveRecord::Migration[8.1]
  def change
    create_table :draft_hero_pair_stats do |t|
      t.string :kind, null: false
      t.integer :hero_id, null: false
      t.integer :other_hero_id, null: false
      t.integer :games, null: false, default: 0
      t.integer :wins, null: false, default: 0
      t.string :source, null: false, default: "pro"
      t.string :patch
      t.datetime :collected_at, null: false

      t.timestamps
    end

    add_index :draft_hero_pair_stats,
              [ :kind, :hero_id, :other_hero_id, :source, :patch ],
              unique: true,
              name: "idx_draft_hero_pair_stats_unique"

    add_index :draft_hero_pair_stats, [ :kind, :hero_id ]
  end
end
