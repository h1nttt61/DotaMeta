import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getDailyQuiz, getQuizLeaderboard, sendQuizGuess, sendQuizHint } from "../api/dailyQuiz";
import "./DailyQuiz.css";

const CLUE_LABELS = { phrase: "Фраза", description: "Описание", skill: "Способность" };

function QuizLeaderboard({ entries }) {
    return (
        <section className="daily-quiz__panel">
            <h2>Топ 100</h2>
            {entries.length ? (
                <div className="daily-quiz__table-wrap">
                    <table>
                        <thead><tr><th>Место</th><th>Игрок</th><th>Баллы</th><th>Решено</th></tr></thead>
                        <tbody>{entries.map(entry => (
                            <tr key={entry.rank}>
                                <td>{entry.rank}</td><td>{entry.username}</td>
                                <td>{entry.points}</td><td>{entry.solved} / {entry.played}</td>
                            </tr>
                        ))}</tbody>
                    </table>
                </div>
            ) : <p>Пока нет завершённых игр. Стань первым!</p>}
        </section>
    );
}

function DailyQuiz() {
    const { user, loading } = useAuth();
    const [round, setRound] = useState(null);
    const [heroes, setHeroes] = useState([]);
    const [entries, setEntries] = useState([]);
    const [error, setError] = useState("");
    const [boardError, setBoardError] = useState("");
    const [busy, setBusy] = useState(false);
    const [search, setSearch] = useState("");
    const [selected, setSelected] = useState("");
    const requestVersion = useRef(0);
    const acting = useRef(false);

    const load = useCallback(async () => {
        if (acting.current) return;
        const version = ++requestVersion.current;
        try {
            const data = await getDailyQuiz();
            if (version !== requestVersion.current) return;
            setRound(data.round);
            setHeroes(data.heroes);
            setError("");
        } catch (err) {
            if (version === requestVersion.current) setError(err.message);
        }
    }, []);

    const loadBoard = useCallback(async () => {
        try {
            const data = await getQuizLeaderboard();
            setEntries(data.leaderboard);
            setBoardError("");
        } catch (err) {
            setBoardError(err.message);
        }
    }, []);

    useEffect(() => {
        if (!user?.steam_connected) return;
        const version = requestVersion;
        const initial = window.setTimeout(() => { load(); loadBoard(); }, 0);
        // Refresh when the UTC day changes or the player returns to the tab.
        const timer = window.setInterval(load, 60000);
        window.addEventListener("focus", load);
        return () => {
            version.current++;
            window.clearTimeout(initial);
            window.clearInterval(timer);
            window.removeEventListener("focus", load);
        };
    }, [user?.steam_connected, load, loadBoard]);

    const options = useMemo(() => {
        const query = search.trim().toLocaleLowerCase();
        return heroes.filter(hero => !round?.guesses.includes(hero.id) &&
            (!query || `${hero.name} ${hero.aliases}`.toLocaleLowerCase().includes(query)));
    }, [heroes, search, round]);

    async function act(action) {
        if (acting.current || !round) return;
        acting.current = true;
        requestVersion.current++;
        setBusy(true);
        setError("");
        try {
            const data = action === "hint"
                ? await sendQuizHint(round.puzzle_date, round.hints_used)
                : await sendQuizGuess(round.puzzle_date, Number(selected));
            setRound(data.round);
            setSelected("");
            setSearch("");
            if (data.round.status !== "playing") loadBoard();
        } catch (err) {
            acting.current = false;
            await load();
            setError(err.message);
        } finally {
            acting.current = false;
            setBusy(false);
        }
    }

    return (
        <main className="page daily-quiz">
            <header><h1>Угадай героя</h1><p>Одна загадка каждый день. Открывай подсказки и собирай баллы в общем рейтинге.</p></header>
            {loading ? <p>Загрузка профиля...</p> : !user ? (
                <section className="daily-quiz__panel"><p>Войди в аккаунт и привяжи Steam, чтобы играть.</p><Link className="ui-button" to="/login">Войти</Link></section>
            ) : !user.steam_connected ? (
                <section className="daily-quiz__panel"><p>Для участия нужна привязка Steam.</p><Link className="ui-button" to="/profile">Открыть профиль</Link></section>
            ) : <>
                {error && <p role="alert">{error} {!round && <button onClick={load}>Повторить</button>}</p>}
                {round ? <section className="daily-quiz__panel">
                    <div className="daily-quiz__heading"><h2>Загадка {round.puzzle_date}</h2><span>Сброс в 00:00 UTC</span></div>
                    <p>До 100 баллов. Каждая подсказка стоит 20 баллов, ошибка — 10. Всего 4 попытки.</p>
                    <ol className="daily-quiz__clues">{round.clues.map((clue, index) => (
                        <li key={index}><strong>{CLUE_LABELS[clue.kind]}</strong><span>{clue.text}</span></li>
                    ))}</ol>
                    {round.status === "playing" ? <>
                        <form className="daily-quiz__form" onSubmit={event => { event.preventDefault(); if (selected) act("guess"); }}>
                            <label>Поиск героя<input value={search} onChange={event => { setSearch(event.target.value); setSelected(""); }} placeholder="Имя или прозвище" /></label>
                            <label>Герой<select value={selected} onChange={event => setSelected(event.target.value)} required>
                                <option value="">Выбери героя</option>
                                {options.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
                            </select></label>
                            <button className="ui-button" disabled={busy || !selected} type="submit">Ответить</button>
                        </form>
                        <div className="daily-quiz__actions">
                            <button className="ui-button" disabled={busy || round.hints_used >= 3} onClick={() => act("hint")}>Открыть подсказку −20</button>
                            <span>Осталось попыток: {4 - round.guesses.length}</span>
                        </div>
                        {!!round.guesses.length && <p>Уже выбраны {round.guesses.map(id => heroes.find(hero => hero.id === id)?.name || id).join(", ")}</p>}
                    </> : <div role="status"><h3>{round.status === "won" ? "Верно!" : "Попытки закончились"}</h3>
                        <p>Герой — {round.answer?.name}. Баллы за сегодня — {round.points}.</p></div>}
                </section> : !error && <p>Загрузка загадки...</p>}
                {boardError ? <p role="alert">{boardError} <button onClick={loadBoard}>Повторить</button></p> : <QuizLeaderboard entries={entries} />}
            </>}
        </main>
    );
}

export default DailyQuiz;
