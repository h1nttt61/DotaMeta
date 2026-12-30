class AddAccountIntegrityIndexes < ActiveRecord::Migration[8.1]
  def change
    add_index :users, :steam_id, unique: true, where: "steam_id IS NOT NULL AND steam_id <> ''"
    add_index :user_favorites, [ :user_id, :hero_id ], unique: true
  end
end
