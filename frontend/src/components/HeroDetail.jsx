import { useEffect, useState } from "react";
import { heroMatchups } from "../utils/metaStats";

const POSITIONS = ["Carry", "Mid", "Offlane", "Soft Support", "Hard Support"];
const timeLabel = (seconds) => {
    if (seconds == null) return "—";
    const sign = seconds < 0 ? "−" : "";
    const value = Math.abs(seconds);
    return `${sign}${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
};

function HeroDetailContent({ heroId, role, onBack, metaRow, metaHeroes = [], snapshot, onSelectHero }) {
    const [hero, setHero] = useState(null);
    const [heroError, setHeroError] = useState("");
    const [position, setPosition] = useState(Number(role) >= 1 && Number(role) <= 5 ? Number(role) : "");
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        fetch("/api/heroes", { signal: controller.signal }).then((r) => {
            if (!r.ok) throw new Error("Не удалось загрузить героя");
            return r.json();
        }).then((json) => setHero(json.heroes?.find((h) => h.id === Number(heroId)) || null))
            .catch((e) => { if (e.name !== "AbortError") setHeroError(e.message); });
        return () => controller.abort();
    }, [heroId]);

    useEffect(() => {
        const controller = new AbortController();
        const query = position ? `?position=${position}` : "";
        fetch(`/api/heroes/${heroId}/builds${query}`, { signal: controller.signal }).then((r) => {
            if (!r.ok) throw new Error("Не удалось загрузить сборки");
            return r.json();
        }).then((json) => setData(json))
            .catch((e) => { if (e.name !== "AbortError") setError(e.message); })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [heroId, position, retry]);

    const build = data?.build;
    const matchups = heroMatchups(Number(heroId), snapshot?.counters || []);
    function choosePosition(next) {
        if (next === position) return;
        setLoading(true);
        setError("");
        setPosition(next);
    }
    return <section className="heroes-page">
        <button className="ui-button ui-button--secondary" onClick={onBack}>← Назад</button>
        <div className="heroes-page__header">
            {hero?.img && <img className="meta-hero-img" src={`https://cdn.cloudflare.steamstatic.com${hero.img}`} alt="" />}
            <h1>{hero?.localized_name || `Герой #${heroId}`}</h1>
            {heroError && <p role="alert">{heroError}</p>}
        </div>
        {metaRow && <section>
            <h2>Показатели выбранной выборки</h2>
            <p>Пики {metaRow.games.toLocaleString("ru-RU")} · WR {metaRow.winRate == null ? "—" : `${metaRow.winRate.toFixed(1)}%`}
                {" · Пик "}{metaRow.pickRate == null ? "—" : `${metaRow.pickRate.toFixed(1)}%`}</p>
            {snapshot?.counters?.length > 0 && <div className="heroes-grid">{[
                ["Удачные матчапы", matchups.favorable], ["Сложные матчапы", matchups.difficult]
            ].map(([label, rows]) => <div className="hero-card" key={label}>
                <h3>{label}</h3>
                <small>Про-матчи всех позиций, от 5 игр</small>
                {rows.length ? rows.map(row => {
                    const opponent = metaHeroes.find(h => h.id === row.other_hero_id);
                    return <p key={row.other_hero_id}><button className="meta-name" onClick={() => onSelectHero?.(row.other_hero_id)}>
                        {opponent?.localized_name || `Герой #${row.other_hero_id}`} · {row.rate.toFixed(1)}% ({row.games})
                    </button></p>;
                }) : <p>Недостаточно данных.</p>}
            </div>)}</div>}
        </section>}
        <h2>Сборки по позиции</h2>
        <div className="meta-roles" aria-label="Позиция сборки">{POSITIONS.map((name, index) =>
            <button key={name} className={`meta-role-btn ${(position || data?.position) === index + 1 ? "meta-role-btn--active" : ""}`}
                aria-pressed={(position || data?.position) === index + 1} onClick={() => choosePosition(index + 1)}>{index + 1} — {name}</button>)}</div>
        {loading && <p role="status">Загрузка сборки…</p>}
        {error && <p role="alert">{error} <button onClick={() => { setLoading(true); setError(""); setRetry(retry + 1); }}>Повторить</button></p>}
        {!loading && !error && (!build || !build.items?.length) && <p>Для этой позиции пока нет достаточных данных из про-матчей.</p>}
        {!loading && !error && data?.fallback && <section>
            <h3>Популярные предметы по этапам</h3>
            <p>Общая выборка OpenDota по всем позициям. Частота покупок не определяет тайминг выбранной позиции.</p>
            {Object.entries(data.fallback).map(([phase, items]) => <div key={phase}>
                <h4>{{ early_game_items: "Ранняя игра", mid_game_items: "Середина", late_game_items: "Поздняя игра" }[phase]}</h4>
                <div className="heroes-grid">{items.map(item => <article className="hero-card" key={item.key} style={{ padding: 14 }}>
                    {item.image && <img width="64" alt="" src={`https://cdn.cloudflare.steamstatic.com${item.image}`} />}
                    <h3>{item.name}</h3><p>Покупок в выборке: {item.count}</p>
                </article>)}</div>
            </div>)}
        </section>}
        {!loading && !error && build && !!build.items?.length && <>
            <p>Матчей на позиции: {build.games}. Патч: {data.patch}. Данные обновлены {new Date(data.collected_at).toLocaleDateString("ru-RU")}.</p>
            <p>Часто завершённые предметы по времени покупки. Компоненты и расходники исключены. Частота считается по матчам выбранной позиции.</p>
            {build.games < 10 && <p role="status">Мало матчей для устойчивых рекомендаций.</p>}
            <div className="heroes-grid">{[...build.items].sort((a, b) => a.median_time - b.median_time).map((item) =>
                <article key={item.key} className="hero-card" style={{ padding: 14 }}>
                    {item.img && <img width="64" alt="" src={`https://cdn.cloudflare.steamstatic.com${item.img}`} />}
                    <h3>{item.name}</h3>
                    <p>Медиана покупки {timeLabel(item.median_time)}</p>
                    <p>Куплен в {(100 * item.games / build.games).toFixed(1)}% матчей ({item.games}/{build.games})</p>
                </article>)}</div>
        </>}
    </section>;
}

export default function HeroDetail(props) {
    return <HeroDetailContent key={`${props.heroId}-${props.role || 0}`} {...props} />;
}
