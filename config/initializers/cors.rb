origins_list = ENV.fetch("FRONTEND_ORIGINS", Rails.env.production? ? "" : "http://localhost:5173").split(",").map(&:strip).reject(&:empty?)
Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins(*origins_list)
    resource "/api/*", headers: %w[Accept Content-Type X-CSRF-Token],
             methods: [ :get, :post, :patch, :delete, :options ], credentials: true
  end
end unless origins_list.empty?
