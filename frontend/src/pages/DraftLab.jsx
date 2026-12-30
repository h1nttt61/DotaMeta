import { useEffect, useMemo, useState } from "react";
import { getHeroes } from "../api/heroes";
import { getDraftStats } from "../api/draft";
import { evaluateTeam } from "../utils/draftAI";
import "./DraftLab.css";

function DraftLab() {
    const [heroes, setHeroes] = useState([]);
    const [stats, setStats] = useState({});
    const [picks, setPicks] = useState([]);
    const [enemies, setEnemies] = useState([]);
    const [candidate, setCandidate] = useState("");
    const [side, setSide] = useState("allies");
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        Promise.all([getHeroes(), getDraftStats()]).then(([data, draft]) => {
            if (active) { setHeroes(data.heroes || []); setStats(draft); }
        }).catch(err => { if (active) setError(err.message); });
        return () => { active = false; };
    }, []);

    const selected = [...picks, ...enemies];
    const available = heroes.filter(h => !selected.some(s => s.id === h.id));
    const baseline = useMemo(() => evaluateTeam(picks, enemies, stats), [picks, enemies, stats]);
    const preview = heroes.find(h => String(h.id) === candidate);
    const after = preview && picks.length < 5 ? evaluateTeam([...picks, preview], enemies, stats) : null;

    function add() {
        const hero = available.find(h => String(h.id) === candidate);
        if (!hero) return;
        if (side === "allies" && picks.length < 5) setPicks([...picks, hero]);
        if (side === "enemies" && enemies.length < 5) setEnemies([...enemies, hero]);
        setCandidate("");
    }

    return <section className="heroes-page">
        <div className="heroes-page__header">
            <span className="hero__eyebrow">DOTA 2 · DRAFT LAB</span>
            <h1>Лаборатория драфта</h1>
            <p>Собери обе команды и проверь, как следующий пик изменит оценку состава.</p>
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="draft-lab">
            {[["Наши герои", picks, setPicks], ["Противники", enemies, setEnemies]].map(([label, list, setter]) =>
                <div className="draft-lab__panel" key={label}>
                    <h2>{label} · {list.length}/5</h2>
                    {list.length === 0 && <p>Пока пусто</p>}
                    {list.map(h => <button key={h.id} className="draft-lab__chip" onClick={() => setter(list.filter(x => x.id !== h.id))} title="Убрать героя">{h.localized_name} ×</button>)}
                </div>
            )}
            <div className="draft-lab__panel">
                <h2>Проверить выбор</h2>
                <select value={side} onChange={e => { setSide(e.target.value); setCandidate(""); }}>
                    <option value="allies">Наша команда</option><option value="enemies">Противники</option>
                </select>
                <select value={candidate} onChange={e => setCandidate(e.target.value)}>
                    <option value="">Выбери героя</option>
                    {available.map(h => <option key={h.id} value={h.id}>{h.localized_name}</option>)}
                </select>
                <button className="ui-button" onClick={add} disabled={!candidate || (side === "allies" ? picks : enemies).length >= 5}>Добавить</button>
                {after && side === "allies" && <p>Изменение общей оценки при добавлении: {after.score - baseline.score > 0 ? "+" : ""}{after.score - baseline.score}</p>}
            </div>
            <div className="draft-lab__panel">
                <h2>Оценка состава · {baseline.score}/100</h2>
                <p>Мета {baseline.meta} · Синергия {baseline.synergy} · Контрпики {baseline.counters} · Защита {baseline.defense}</p>
                {!!baseline.defenseDetails.threats.length && <p>Угрозы врага {baseline.defenseDetails.threats
                    .map((t) => `${t.label} ${t.covered ? "✓" : "○"}`).join(" · ")}</p>}
                <p>Матчей в выборке: {stats.matches_analyzed || 0}. При отсутствии данных пары получают нейтральную оценку.</p>
                <button className="ui-button ui-button--secondary" onClick={() => { setPicks([]); setEnemies([]); setCandidate(""); }}>Сбросить</button>
            </div>
        </div>
    </section>;
}

export default DraftLab;
