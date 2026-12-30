import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { fetchProfileData, steamAccountId } from "../api/matchProfiles";
import { useDotaHeroes } from "../hooks/useDotaHeroes";
import "../components/MatchHistory.css";
import "./PlayerCompare.css";

function accountId(value) {
    const text = value.trim();
    if (/^\d{17}$/.test(text)) return steamAccountId(text);
    if (!/^\d{1,10}$/.test(text)) return null;
    const id = Number(text);
    return id > 0 && id < 4294967295 ? String(id) : null;
}

function FormCard({ id, heroes }) {
    const [form, setForm] = useState(null);
    const [error, setError] = useState("");
    useEffect(() => {
        const controller = new AbortController();
        fetchProfileData(`/api/players/${id}/form`, controller.signal).then(setForm)
            .catch(err => { if (err.name !== "AbortError") setError(err.message); });
        return () => controller.abort();
    }, [id]);
    return <section className="match-detail-panel compare-card">
        <h2><Link to={`/leaderboard/${id}`}>Игрок # {id}</Link></h2>
        {error ? <p role="alert">{error}</p> : !form ? <p>Загрузка формы...</p> : !form.games ? <p>Публичных матчей нет.</p> : <>
            <div className="compare-metrics">
                <div><span>Победы</span><strong>{form.wins} / {form.games}</strong></div>
                <div><span>Винрейт</span><strong>{Math.round(100 * form.wins / form.games)}%</strong></div>
                <div><span>KDA</span><strong>{form.kda.toFixed(2)}</strong></div>
                <div><span>Серия</span><strong>{form.streak.result === "win" ? "П" : "Пор"} × {form.streak.count}</strong></div>
            </div>
            <h3>Последние 10 игр</h3>
            <div className="compare-results">{form.recent.map(game => (
                <Link key={game.match_id} className={game.result} title={heroes[game.hero_id]?.localized_name || `Герой #${game.hero_id}`}
                    to={`/matches/${game.match_id}?player=${id}`}>{game.result === "win" ? "П" : "Пор"}</Link>
            ))}</div>
            <h3>Частые герои</h3>
            <ul>{form.heroes.map(hero => <li key={hero.hero_id}>
                {heroes[hero.hero_id]?.localized_name || `Герой #${hero.hero_id}`} · {hero.wins}/{hero.games}
            </li>)}</ul>
        </>}
    </section>;
}

export default function PlayerCompare() {
    const [params, setParams] = useSearchParams();
    const first = accountId(params.get("a") || "");
    const second = accountId(params.get("b") || "");
    const [a, setA] = useState(first || "");
    const [b, setB] = useState(second || "");
    const [error, setError] = useState("");
    const heroes = useDotaHeroes();
    function compare(event) {
        event.preventDefault();
        const left = accountId(a);
        const right = accountId(b);
        if (!left || !right || left === right) {
            setError("Укажи два разных Account ID или Steam64 ID.");
            return;
        }
        setError("");
        setParams({ a: left, b: right });
    }
    return <section className="player-profile">
        <span className="profile-eyebrow">DOTA 2 ANALYTICS</span>
        <h1>Сравнение игроков</h1>
        <p>Сравни форму по последним 20 публичным матчам каждого игрока.</p>
        <form className="compare-form" onSubmit={compare}>
            <label>Первый игрок<input value={a} onChange={e => setA(e.target.value)} placeholder="Account ID или Steam64" /></label>
            <label>Второй игрок<input value={b} onChange={e => setB(e.target.value)} placeholder="Account ID или Steam64" /></label>
            <button className="ui-button">Сравнить</button>
        </form>
        {error && <p role="alert">{error}</p>}
        {first && second && first !== second && <div className="compare-grid">
            <FormCard key={first} id={first} heroes={heroes} />
            <FormCard key={second} id={second} heroes={heroes} />
        </div>}
    </section>;
}
