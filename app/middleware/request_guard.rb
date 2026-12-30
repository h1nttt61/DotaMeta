require "json"
require "thread"

class RequestGuard
  MAX_BODY = 64 * 1024
  MAX_KEYS = 10_000
  LIMITS = { auth: [ 20, 60 ], quiz: [ 90, 60 ], public_api: [ 180, 60 ] }.freeze

  def initialize(app)
    @app = app
    @buckets = {}
    @lock = Mutex.new
  end

  def call(env)
    return response(413, "Request too large") if env["CONTENT_LENGTH"].to_i > MAX_BODY

    path = env["PATH_INFO"].to_s
    group = if path.start_with?("/api/auth/", "/auth/", "/users/")
      :auth
    elsif path == "/api/daily-quiz" || path.start_with?("/api/daily-quiz/")
      :quiz
    elsif path.start_with?("/api/")
      :public_api
    end
    return @app.call(env) unless group

    limit, period = LIMITS.fetch(group)
    now = Process.clock_gettime(Process::CLOCK_MONOTONIC).to_i
    client_ip = env["action_dispatch.remote_ip"]&.to_s || env["REMOTE_ADDR"].to_s
    key = [ client_ip, group ]
    allowed = @lock.synchronize do
      @buckets.delete_if { |_k, v| v[0] <= now } if @buckets.size >= MAX_KEYS
      if !@buckets.key?(key) && @buckets.size >= MAX_KEYS
        false
      else
        bucket = @buckets[key]
        bucket = @buckets[key] = [ now + period, 0 ] if !bucket || bucket[0] <= now
        bucket[1] += 1
        bucket[1] <= limit
      end
    end
    return response(429, "Too many requests", "retry-after" => period.to_s) unless allowed

    @app.call(env)
  end

  private

  def response(status, message, headers = {})
    [ status, { "content-type" => "application/json", "cache-control" => "no-store" }.merge(headers), [ JSON.generate(error: message) ] ]
  end
end
