class HeroMetaService
  CACHE_KEY = "hero_meta/v4"

  def self.call(role = "ALL")
    raise ArgumentError, "Неизвестная роль" unless role == "ALL" || HeroPositions::FILTERS.key?(role)
    data = Rails.cache.fetch(CACHE_KEY, expires_in: 5.minutes) do
      snapshot = DraftSnapshot.find_by(name: "hero_meta")
      if snapshot
        { patch: snapshot.payload["patch"], heroes: snapshot.payload.fetch("heroes"), collected_at: snapshot.collected_at }
      else
        refresh
      end
    end
    return data if role == "ALL"
    data.merge(heroes: data[:heroes].select { |hero| hero["positions"].include?(HeroPositions::FILTERS.fetch(role)) })
  end

  def self.refresh
    heroes = OpenDotaClient.get("/heroStats").map do |hero|
      positions, source = HeroPositions.for(hero)
      hero.merge("positions" => positions, "position_source" => source)
    end
    raise OpenDotaClient::Error, "Empty hero statistics" if heroes.empty?
    patches = begin
      OpenDotaClient.get("/constants/patch")
    rescue OpenDotaClient::Error
      []
    end
    patch = patches.is_a?(Array) ? patches.last&.dig("name") : nil
    now = Time.current
    DraftSnapshot.upsert({ name: "hero_meta", payload: { patch: patch, heroes: heroes }, collected_at: now }, unique_by: :name)
    data = { patch: patch, heroes: heroes, collected_at: now }
    Rails.cache.write(CACHE_KEY, data, expires_in: 5.minutes)
    data
  end
end
