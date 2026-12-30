module DailyQuiz
  class Catalog
    HEROES = YAML.safe_load_file(Rails.root.join("config/daily_quiz_heroes.yml")).freeze

    def self.heroes
      HEROES.map { |hero| hero.slice("id", "name", "aliases") }
    end

    def self.find(id)
      HEROES.find { |hero| hero.fetch("id") == id }
    end
  end
end
