class DotaMatchView
  def initialize(catalog = nil)
    @catalog = catalog
  end

  def summary(match)
    radiant = match["player_slot"].to_i < 128
    {
      match_id: match["match_id"], hero_id: match["hero_id"], start_time: match["start_time"],
      duration: match["duration"], result: radiant == match["radiant_win"] ? "win" : "loss",
      kills: match["kills"], deaths: match["deaths"], assists: match["assists"],
      game_mode: match["game_mode"], items: slots(match, "item_", 6)
    }
  end

  def player(player)
    log = player["purchase_log"]
    {
      account_id: public_account_id(player["account_id"]), player_slot: player["player_slot"],
      nickname: player["personaname"].presence || player["name"].presence,
      hero_id: player["hero_id"], radiant: player["player_slot"].to_i < 128,
      kills: player["kills"], deaths: player["deaths"], assists: player["assists"],
      gold_per_min: player["gold_per_min"], xp_per_min: player["xp_per_min"],
      last_hits: player["last_hits"], hero_damage: player["hero_damage"],
      items: slots(player, "item_", 6), backpack: slots(player, "backpack_", 3),
      neutral: item(player["item_neutral"]), purchases_available: log.is_a?(Array),
      purchases: Array(log).filter_map do |entry|
        next unless entry.is_a?(Hash) && entry["time"].is_a?(Numeric) && entry["key"].is_a?(String)
        key = entry["key"].delete_prefix("item_")
        { time: entry["time"], item: item(key) }
      end.sort_by { |entry| entry[:time] }.first(200)
    }
  end

  private

  def slots(data, prefix, count)
    count.times.filter_map { |index| item(data["#{prefix}#{index}"]) }
  end

  def item(value)
    return if value.blank? || value == 0
    @catalog ||= DotaItemCatalog.call
    @catalog[value] || { key: value.to_s, name: value.is_a?(Numeric) ? "Предмет ##{value}" : value.to_s.humanize }
  end

  def public_account_id(value)
    id = value.to_i
    id if id.between?(1, 4_294_967_294)
  end
end
