require "rails_helper"

RSpec.describe "Meta patch", type: :request do
  it "returns the patch from the same snapshot used by the meta page" do
    DraftSnapshot.create!(name: "hero_meta", payload: { patch: "7.42", heroes: [] }, collected_at: Time.current)
    get "/api/meta/patch"
    expect(response.parsed_body).to eq("patch" => "7.42")
  end

  it "returns a missing patch when no snapshot exists" do
    get "/api/meta/patch"
    expect(response.parsed_body).to eq("patch" => nil)
  end
end
