import { useEffect, useState } from "react";

const POSITIONS = ["Carry", "Mid", "Offlane", "Soft Support", "Hard Support"];
const timeLabel = (seconds) => {
    if (seconds == null) return "—";
    const sign = seconds < 0 ? "−" : "";
    const value = Math.abs(seconds);
    return `${sign}${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
};

function HeroDetailContent({ heroId, role, onBack }) {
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
        <h2>Сборки по позиции</h2>
        <div className="meta-roles" aria-label="Позиция сборки">{POSITIONS.map((name, index) =>
            <button key={name} className={`meta-role-btn ${(position || data?.position) === index + 1 ? "meta-role-btn--active" : ""}`}
                aria-pressed={(position || data?.position) === index + 1} onClick={() => choosePosition(index + 1)}>{index + 1} — {name}</button>)}</div>
        {loading && <p role="status">Загрузка сборки…</p>}
        {error && <p role="alert">{error} <button onClick={() => { setLoading(true); setError(""); setRetry(retry + 1); }}>Повторить</button></p>}
        {!loading && !error && !build && <p>Для этой позиции пока нет данных из про-матчей.</p>}
        {!loading && !error && build && <>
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
