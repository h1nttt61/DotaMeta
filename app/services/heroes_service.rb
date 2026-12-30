require "net/http"
require "json"

class HeroesService
  URL = "https://api.opendota.com/api/constants/heroes"

  def self.call
    Rails.cache.fetch("dota_heroes", expires_in: 12.hours) do
      uri = URI(URL)
      response = Net::HTTP.get_response(uri)

      unless response.is_a?(Net::HTTPSuccess)
        raise "OpenDota вернул ошибку: #{response.code}"
      end

      data = JSON.parse(response.body)

      data.map do |id, hero|
        {
          id: id.to_i,
          name: hero["name"],
          localized_name: hero["localized_name"],
          primary_attr: hero["primary_attr"],
          attack_type: hero["attack_type"],
          roles: hero["roles"],
          legs: hero["legs"]
        }
      end
    end
  end
end
