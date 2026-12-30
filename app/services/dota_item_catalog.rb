class DotaItemCatalog
  def self.call
    Rails.cache.fetch("dota_item_catalog_v1", expires_in: 12.hours) do
      OpenDotaClient.get("/constants/items").each_with_object({}) do |(key, item), catalog|
        next unless item.is_a?(Hash) && item["id"].to_i.positive?

        entry = { id: item["id"], key: key, name: item["dname"].presence || key.humanize, image: item["img"] }
        catalog[key] = entry
        catalog[item["id"].to_i] = entry
      end
    end
  rescue OpenDotaClient::Error
    {}
  end
end
