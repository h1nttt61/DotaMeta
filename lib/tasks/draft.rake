namespace :draft do
  desc "Refresh professional draft statistics"
  task refresh: :environment do
    DraftAi::ProMatchStatsService.new.call
    puts "Draft snapshot refreshed"
  end
end
