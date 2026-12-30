require "set"

class DotaItemCatalog
  def self.call
    Rails.cache.fetch("dota_item_catalog_v3", expires_in: 12.hours) do
      items = OpenDotaClient.get("/constants/items")
      components = items.values.filter_map { |item| item["components"] if item.is_a?(Hash) }.flatten.to_set
      items.each_with_object({}) do |(key, item), catalog|
        next unless item.is_a?(Hash) && item["id"].to_i.positive?

        entry = { id: item["id"], key: key, name: item["dname"].presence || key.humanize, image: item["img"],
                  cost: item["cost"].to_i, quality: item["qual"], neutral: item["is_neutral"],
                  component: components.include?(key) }
        catalog[key] = entry
        catalog[item["id"].to_i] = entry
      end
    end
  rescue OpenDotaClient::Error
    {}
  end
end
