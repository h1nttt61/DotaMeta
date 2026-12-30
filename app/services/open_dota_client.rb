require "net/http"
require "json"
require "openssl"

class OpenDotaClient
  class Error < StandardError; end
  BASE_URL = "https://api.opendota.com/api"

  def self.get(path, params: {})
    raise ArgumentError, "Invalid API path" unless path.match?(%r{\A/[a-zA-Z0-9_/?=&.-]+\z}) && !path.include?("..")
    uri = URI("#{BASE_URL}#{path}")
    uri.query = URI.encode_www_form(params) if params.present?
    response = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 5, read_timeout: 12) do |http|
      http.get(uri.request_uri)
    end
    raise Error, "OpenDota HTTP #{response.code}" unless response.is_a?(Net::HTTPSuccess)
    JSON.parse(response.body)
  rescue JSON::ParserError, Timeout::Error, SocketError, IOError, SystemCallError, OpenSSL::SSL::SSLError => e
    raise Error, "OpenDota unavailable (#{e.class})"
  end
end
