namespace :draft do
  desc "Refresh professional draft statistics"
  task refresh: :environment do
    begin
      HeroMetaService.refresh
    rescue OpenDotaClient::Error => e
      Rails.logger.warn("Hero meta refresh failed: #{e.message}")
    end
    DraftAi::ProMatchStatsService.new.call
    puts "Draft snapshot refreshed"
  end
end
