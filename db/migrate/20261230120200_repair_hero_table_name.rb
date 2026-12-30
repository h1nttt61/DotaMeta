class RepairHeroTableName < ActiveRecord::Migration[8.1]
  def change
    rename_table :heros, :heroes if table_exists?(:heros) && !table_exists?(:heroes)
  end
end
