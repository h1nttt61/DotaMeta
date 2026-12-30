class HeroMetaService
  def self.call(role = "ALL")
    raise ArgumentError, "Неизвестная роль" unless role == "ALL" || HeroPositions::FILTERS.key?(role)
    data = Rails.cache.fetch("hero_meta/v3", expires_in: 30.minutes) do
      heroes = OpenDotaClient.get("/heroStats").map do |hero|
        positions, source = HeroPositions.for(hero)
        hero.merge("positions" => positions, "position_source" => source)
      end
      patches = begin
        OpenDotaClient.get("/constants/patch")
      rescue OpenDotaClient::Error
        []
      end
      { patch: patches.is_a?(Array) ? patches.last&.dig("name") : nil, heroes: heroes }
    end
    return data if role == "ALL"
    filtered = data[:heroes].select { |hero| hero["positions"].include?(HeroPositions::FILTERS.fetch(role)) }
    { patch: data[:patch], heroes: filtered }
  end
end
