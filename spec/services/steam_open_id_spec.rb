require "rails_helper"

RSpec.describe SteamOpenId do
  let(:return_to) { "https://example.com/auth/steam/callback?state=secret" }
  let(:identity) { "http://steamcommunity.com/openid/id/76561198000000001" }
  let(:fields) do
    {
      "openid.ns" => described_class::NAMESPACE, "openid.mode" => "id_res",
      "openid.op_endpoint" => described_class::ENDPOINT, "openid.claimed_id" => identity,
      "openid.identity" => identity, "openid.return_to" => return_to,
      "openid.response_nonce" => "#{Time.current.utc.iso8601}nonce",
      "openid.assoc_handle" => "handle", "openid.sig" => "signature",
      "openid.signed" => described_class::REQUIRED_SIGNED.join(",")
    }
  end

  it "accepts the Steam ID only after HTTPS direct verification" do
    response = Net::HTTPOK.new("1.1", "200", "OK")
    allow(response).to receive(:body).and_return("ns:#{described_class::NAMESPACE}\nis_valid:true\n")
    http = instance_double(Net::HTTP)
    expect(http).to receive(:post).with("/openid/login", anything, anything).and_return(response)
    expect(Net::HTTP).to receive(:start).with("steamcommunity.com", 443, hash_including(use_ssl: true)).and_yield(http)
    expect(described_class.verify(fields, return_to: return_to)).to eq("76561198000000001")
  end

  it "rejects altered identity, return URL, unsigned fields and expired nonces" do
    expect(Net::HTTP).not_to receive(:start)
    [
      { "openid.identity" => "http://evil.example/id" },
      { "openid.return_to" => "https://evil.example/" },
      { "openid.signed" => "identity" },
      { "openid.response_nonce" => "2000-01-01T00:00:00Zold" },
      { "openid.op_endpoint" => "https://evil.example/" }
    ].each do |change|
      expect(described_class.verify(fields.merge(change), return_to: return_to)).to be_nil
    end
  end
end
