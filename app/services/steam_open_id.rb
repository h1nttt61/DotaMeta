require "net/http"
require "openssl"
require "uri"
require "time"

class SteamOpenId
  ENDPOINT = "https://steamcommunity.com/openid/login"
  NAMESPACE = "http://specs.openid.net/auth/2.0"
  IDENTIFIER_SELECT = "#{NAMESPACE}/identifier_select"
  CLAIMED_ID = %r{\Ahttps?://steamcommunity\.com/openid/id/(7656119\d{10})\z}
  REQUIRED_SIGNED = %w[op_endpoint claimed_id identity return_to response_nonce assoc_handle].freeze

  def self.authorization_url(return_to:, realm:)
    query = {
      "openid.ns" => NAMESPACE, "openid.mode" => "checkid_setup",
      "openid.return_to" => return_to, "openid.realm" => realm,
      "openid.identity" => IDENTIFIER_SELECT, "openid.claimed_id" => IDENTIFIER_SELECT
    }
    "#{ENDPOINT}?#{URI.encode_www_form(query)}"
  end

  def self.verify(params, return_to:)
    fields = params.to_h.select { |key, value| key.match?(/\Aopenid\.[a-zA-Z0-9_.]+\z/) && value.is_a?(String) }
    return unless fields.size.between?(8, 30) && fields.values.all? { |value| value.bytesize <= 4096 }
    return unless fields["openid.ns"] == NAMESPACE && fields["openid.mode"] == "id_res"
    return unless fields["openid.op_endpoint"] == ENDPOINT && fields["openid.return_to"] == return_to
    claimed = CLAIMED_ID.match(fields["openid.claimed_id"].to_s)
    return unless claimed && fields["openid.identity"] == claimed[0]
    return unless fields["openid.sig"].present? && fields["openid.assoc_handle"].present?
    return unless (REQUIRED_SIGNED - fields["openid.signed"].to_s.split(",")).empty?

    nonce_time = Time.iso8601(fields["openid.response_nonce"].to_s[0, 20])
    return if (Time.current - nonce_time).abs > 300

    fields["openid.mode"] = "check_authentication"
    uri = URI(ENDPOINT)
    response = Net::HTTP.start(uri.host, uri.port, use_ssl: true, verify_mode: OpenSSL::SSL::VERIFY_PEER,
                               open_timeout: 5, read_timeout: 8) do |http|
      http.post(uri.request_uri, URI.encode_www_form(fields), "Content-Type" => "application/x-www-form-urlencoded")
    end
    claimed[1] if response.is_a?(Net::HTTPSuccess) && response.body.lines.map(&:strip).include?("is_valid:true")
  rescue ArgumentError, Timeout::Error, SocketError, IOError, SystemCallError, OpenSSL::SSL::SSLError
    nil
  end
end
