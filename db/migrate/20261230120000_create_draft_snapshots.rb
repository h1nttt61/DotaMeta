class CreateDraftSnapshots < ActiveRecord::Migration[8.1]
  def change
    create_table :draft_snapshots do |t|
      t.string :name, null: false
      t.jsonb :payload, null: false, default: {}
      t.datetime :collected_at, null: false
      t.timestamps
    end
    add_index :draft_snapshots, :name, unique: true
  end
end
