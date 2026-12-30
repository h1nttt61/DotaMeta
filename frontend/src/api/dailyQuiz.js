import { apiRequest } from "./auth";

async function get(path) {
    const response = await fetch(path, { credentials: "include", cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Не удалось загрузить игру");
    return data;
}

export const getDailyQuiz = () => get("/api/daily-quiz");
export const getQuizLeaderboard = () => get("/api/daily-quiz/leaderboard");
export const sendQuizHint = (puzzle_date, hint_index) =>
    apiRequest("/api/daily-quiz/hint", { method: "POST", body: JSON.stringify({ puzzle_date, hint_index }) });
export const sendQuizGuess = (puzzle_date, hero_id) =>
    apiRequest("/api/daily-quiz/guess", { method: "POST", body: JSON.stringify({ puzzle_date, hero_id }) });
