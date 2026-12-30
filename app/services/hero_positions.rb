require "yaml"

class HeroPositions
  FILTERS = { "Carry" => 1, "Mid" => 2, "Offlane" => 3, "SoftSupport" => 4, "HardSupport" => 5 }.freeze
  KEYS = %w[carry mid offlane soft_support hard_support].freeze
  ROLE_HINTS = {
    1 => %w[Carry], 2 => %w[Nuker Escape], 3 => %w[Initiator Durable],
    4 => %w[Disabler], 5 => %w[Support]
  }.freeze
  CURATED = YAML.safe_load_file(Rails.root.join("config/hero_roles.yml")).freeze

  def self.for(hero)
    id = hero["id"].to_i
    positions = KEYS.each_with_index.filter_map { |key, index| index + 1 if Array(CURATED[key]).include?(id) }
    return [ positions, "curated" ] if positions.any?

    roles = Array(hero["roles"])
    inferred = ROLE_HINTS.filter_map { |position, hints| position if (roles & hints).any? }
    [ inferred, "inferred" ]
  end
end
