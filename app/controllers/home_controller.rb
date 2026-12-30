class HomeController < ApplicationController
  def index
    if Rails.env.production?
      send_file Rails.root.join("public/spa/index.html"), type: "text/html", disposition: "inline"
    else
      redirect_to ENV.fetch("FRONTEND_URL", "http://localhost:5173") + request.path, allow_other_host: true
    end
  end
end
