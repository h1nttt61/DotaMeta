class Api::MetaController < Api::BaseController
  def patch
    version = DraftSnapshot.where(name: "hero_meta").pick(Arel.sql("payload ->> 'patch'"))
    render json: { patch: version }
  end
end
