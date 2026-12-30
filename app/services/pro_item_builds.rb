class ProItemBuilds
  MAX_MATCHES = 500
  MIN_COST = 1_000
  STANDALONE_COMPONENTS = %w[blink overwhelming_blink swift_blink arcane_blink ghost].freeze

  def initialize(items, previous = {})
    @items = items.is_a?(Hash) ? items : {}
    @matches = Array(previous["matches"]).index_by { |match| match["id"].to_s }
    @patch = previous["patch"]
  end

  def record_match(id, patch, teams)
    if @patch != patch
      @matches.clear
      @patch = patch
    end
    entries = teams.flat_map do |players, positions, won|
      players.filter_map do |player|
        log = player["purchase_log"]
        position = positions[player["hero_id"].to_i]
        next unless position && log.is_a?(Array) && log.any?

        { hero_id: player["hero_id"].to_i, position: position, won: won, items: completed_items(log) }
      end
    end
    return if entries.empty?

    @matches[id.to_s] = { "id" => id.to_s, "entries" => entries.as_json }
  end

  def payload
    matches = @matches.values.sort_by { |match| -match["id"].to_i }.first(MAX_MATCHES)
    groups = {}
    matches.each do |match|
      match["entries"].each do |entry|
        key = [ entry["hero_id"], entry["position"] ]
        group = groups[key] ||= { hero_id: key[0], position: key[1], games: 0, items: {} }
        group[:games] += 1
        entry["items"].each do |item|
          stat = group[:items][item["key"]] ||= { games: 0, wins: 0, times: [] }
          stat[:games] += 1
          stat[:wins] += 1 if entry["won"]
          stat[:times] << item["time"]
        end
      end
    end
    builds = groups.values.map do |group|
      items = group[:items].filter_map do |key, stat|
        info = @items[key]
        next unless info
        times = stat[:times].sort
        { key: key, name: info["dname"], img: info["img"], cost: info["cost"], games: stat[:games],
          wins: stat[:wins], median_time: times[times.size / 2] }
      end.sort_by { |item| [ -item[:games], item[:median_time] ] }.first(12)
      group.merge(items: items)
    end
    { patch: @patch, matches: matches, builds: builds }
  end

  private

  def completed_items(log)
    purchases = log.filter_map do |entry|
      next unless entry.is_a?(Hash) && entry["key"].is_a?(String) && entry["time"].is_a?(Numeric)
      [ entry["key"], entry["time"] ] if @items.key?(entry["key"])
    end.sort_by(&:last).uniq(&:first)
    purchased = purchases.map(&:first)
    components = purchased.flat_map { |key| ingredients(key, []) }.uniq
    purchases.filter_map do |key, time|
      item = @items[key]
      next if key.start_with?("recipe_", "tpscroll", "ward_") || item["cost"].to_i < MIN_COST
      next if %w[consumable secret neutral].include?(item["qual"]) || item["is_neutral"]
      next if components.include?(key)
      next if item["qual"] == "component" && !STANDALONE_COMPONENTS.include?(key)

      { key: key, time: time }
    end
  end

  def ingredients(key, visited)
    return [] if visited.include?(key)
    components = Array(@items.dig(key, "components"))
    components + components.flat_map { |component| ingredients(component, visited + [ key ]) }
  end
end
