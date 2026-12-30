class HeroBuildFallback
  PHASES = %w[early_game_items mid_game_items late_game_items].freeze
  STANDALONE = %w[blink overwhelming_blink swift_blink arcane_blink ghost].freeze

  def self.call(hero_id)
    Rails.cache.fetch("hero_item_popularity/v2/#{hero_id}", expires_in: 1.hour) do
      data = OpenDotaClient.get("/heroes/#{hero_id}/itemPopularity")
      catalog = DotaItemCatalog.call
      PHASES.to_h do |phase|
        items = (data[phase] || {}).filter_map do |id, count|
          item = catalog[id.to_i]
          next unless item && item[:cost] >= 1000 && !item[:neutral]
          next if %w[consumable secret secret_shop neutral].include?(item[:quality]) || item[:key].start_with?("recipe_", "ward_")
          next if (item[:component] || item[:quality] == "component") && !STANDALONE.include?(item[:key])
          item.slice(:key, :name, :image).merge(count: count.to_i) if count.to_i.positive?
        end.sort_by { |item| -item[:count] }.first(6)
        [ phase, items ]
      end
    end
  rescue OpenDotaClient::Error
    nil
  end
end
