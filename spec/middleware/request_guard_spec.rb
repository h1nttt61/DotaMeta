require "rails_helper"

RSpec.describe RequestGuard do
  let(:app) { ->(_env) { [ 200, {}, [ "ok" ] ] } }
  let(:guard) { described_class.new(app) }
  let(:env) { { "PATH_INFO" => "/api/auth/login", "REMOTE_ADDR" => "127.0.0.1" } }

  it "limits repeated authentication requests" do
    20.times { expect(guard.call(env).first).to eq(200) }
    expect(guard.call(env).first).to eq(429)
  end

  it "rejects oversized requests" do
    expect(guard.call(env.merge("CONTENT_LENGTH" => "65537")).first).to eq(413)
  end
end
