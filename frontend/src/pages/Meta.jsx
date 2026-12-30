import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../api/auth";
import { getHeroes } from "../api/heroes";
import HeroDetail from "../components/HeroDetail";
import { buildMetaRows, buildPositionRows, buildProRows, META_SCOPES } from "../utils/metaStats";
import "./Meta.css";

const ROLES = ["Все роли", "1 — Carry", "2 — Mid", "3 — Offlane", "4 — Soft Support", "5 — Hard Support"];
const format = (n) => n == null ? "—" : n.toLocaleString("ru-RU");
const pct = (n) => n == null ? "—" : `${n.toFixed(1)}%`;
const TIERS = ["S", "A", "B", "C", "D", "—"];

function Trend({ days, change }) {
    if (!days.length || change == null) return <span className="meta-muted">—</span>;
    const max = Math.max(...days.map((day) => day.games), 1);
    return <span className="meta-trend" title="Число выборов по дням. Последний день ещё не завершён.">
        <span className="meta-spark" aria-hidden="true">{days.map((day, i) =>
            <i key={i} style={{ height: `${Math.max(4, day.games / max * 100)}%`, opacity: i === 6 ? 0.45 : 1 }} />
        )}</span>
        <span className={change >= 0 ? "meta-positive" : "meta-negative"}>
            {change >= 0 ? "+" : ""}{change.toFixed(1)} п.п.
        </span>
    </span>;
}

export default function Meta() {
    const [heroes, setHeroes] = useState([]);
    const [patch, setPatch] = useState(null);
    const [collectedAt, setCollectedAt] = useState(null);
    const [snapshot, setSnapshot] = useState(null);
    const [favorites, setFavorites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [scope, setScope] = useState("pub");
    const [role, setRole] = useState(0);
    const [tier, setTier] = useState("all");
    const [query, setQuery] = useState("");
    const [sort, setSort] = useState("tier");
    const [descending, setDescending] = useState(true);
    const [selected, setSelected] = useState(null);
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let active = true;
        async function load() {
            setLoading(true);
            setError("");
            try {
                const data = await getHeroes();
                if (!active) return;
                setHeroes(data.heroes || []);
                setPatch(data.patch);
                setCollectedAt(data.collected_at);
            } catch (e) {
                if (active) setError(e.message || "Не удалось загрузить мету");
            } finally {
                if (active) setLoading(false);
            }
        }
        load();
        fetch("/api/favorites", { credentials: "include" }).then((r) => r.ok ? r.json() : null)
            .then((data) => { if (active && data) setFavorites(data.favorite_hero_ids || []); }).catch(() => {});
        fetch("/api/draft/pro-stats").then((r) => r.ok ? r.json() : null)
            .then((data) => { if (active) setSnapshot(data); }).catch(() => {});
        return () => { active = false; };
    }, [retry]);

    const byPosition = scope === "pro" && role > 0;
    const allRows = useMemo(() => byPosition ? buildPositionRows(heroes, snapshot, role) :
        scope === "pro" ? buildProRows(heroes, snapshot) : buildMetaRows(heroes, scope),
        [heroes, scope, byPosition, snapshot, role]);
    const rows = useMemo(() => {
        const search = query.trim().toLowerCase();
        const result = allRows.filter((h) => (byPosition ? h.games > 0 : !role || h.positions?.includes(role)) &&
            (tier === "all" || h.tier === tier) && (!search || `${h.localized_name} ${h.name}`.toLowerCase().includes(search)));
        const value = (h) => sort === "tier" ? h.adjusted : h[sort];
        return result.sort((a, b) => {
            const x = value(a), y = value(b);
            if (x == null) return y == null ? a.id - b.id : 1;
            if (y == null) return -1;
            return (descending ? y - x : x - y) || b.games - a.games || a.id - b.id;
        });
    }, [allRows, byPosition, role, tier, query, sort, descending]);
    const hasData = allRows.some((h) => h.games > 0);

    function changeSort(key) {
        if (sort === key) setDescending(!descending);
        else { setSort(key); setDescending(true); }
    }
    async function favorite(id) {
        const exists = favorites.includes(id);
        setNotice("");
        try {
            await apiRequest(exists ? `/api/favorites/${id}` : "/api/favorites", {
                method: exists ? "DELETE" : "POST", ...(exists ? {} : { body: JSON.stringify({ hero_id: id }) })
            });
            setFavorites((old) => exists ? old.filter((n) => n !== id) : [...old, id]);
        } catch { setNotice("Не удалось изменить избранное. Проверьте вход в аккаунт."); }
    }
    if (selected) return <HeroDetail heroId={selected} role={role} onBack={() => setSelected(null)}
        metaRow={allRows.find(hero => hero.id === selected)} metaHeroes={heroes} snapshot={snapshot} onSelectHero={setSelected} />;
    const header = (label, key) => <th scope="col" aria-sort={sort === key ? (descending ? "descending" : "ascending") : "none"}>
        <button className="meta-sort" onClick={() => changeSort(key)}>{label} {sort === key ? (descending ? "↓" : "↑") : "↕"}</button>
    </th>;

    return <section className="heroes-page meta-dashboard">
        <div className="heroes-page__header">
            <span className="hero__eyebrow">DOTA 2 · META</span>
            <h1>Мета героев {patch && <span className="meta-patch">Патч {patch}</span>}</h1>
            <p>Пики, победы и динамика по данным OpenDota.
                {collectedAt && ` Публичная статистика обновлена ${new Date(collectedAt).toLocaleString("ru-RU")}.`}</p>
        </div>
        <div className="meta-controls">
            <label>Выборка<select value={scope} onChange={(e) => setScope(e.target.value)}>
                {META_SCOPES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select></label>
            <label>Герой<input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск героя" /></label>
            <label>Тир<select value={tier} onChange={(e) => setTier(e.target.value)}>
                <option value="all">Все тиры</option>{TIERS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select></label>
        </div>
        <div className="meta-roles" aria-label="Подходящие роли">{ROLES.map((name, i) =>
            <button key={name} aria-pressed={role === i} className={`meta-role-btn ${role === i ? "meta-role-btn--active" : ""}`}
                onClick={() => setRole(i)}>{name}</button>)}</div>
        <p className="meta-note">{byPosition
            ? `Позиции оценены по линиям и добитым крипам на 10-й минуте. Про-матчей с оценкой позиций: ${format(snapshot?.position_matches ?? 0)}.`
            : scope === "pro" ? `Выборка последних про-матчей одного патча: ${format(snapshot?.matches_analyzed ?? 0)}. Баны доступны для ${format(snapshot?.ban_matches ?? 0)} матчей.`
                : "Роль фильтрует подходящих героев. Общие показатели OpenDota учитывают все позиции и последние 7 дней."}</p>
        {notice && <p role="alert" className="auth-error">{notice}</p>}
        {loading && <p role="status">Загрузка меты…</p>}
        {error && <div role="alert"><p>{error}</p><button className="ui-button" onClick={() => setRetry(retry + 1)}>Повторить</button></div>}
        {!loading && !error && !hasData && <p role="status">{byPosition
            ? "Нет снимка про-матчей с позициями. Выполните rails draft:refresh для сбора данных."
            : "Для этой выборки OpenDota не предоставила данных. Выберите другую выборку."}</p>}
        {!loading && !error && hasData && <>
            <p className="meta-muted">Героев в таблице: {rows.length}</p>
            <div className="meta-table-wrapper"><table className="meta-table">
                <thead><tr><th scope="col">★</th><th scope="col">Герой</th>{header("Тир", "tier")}
                    {header("Пики", "games")}{header("Пик %", "pickRate")}{header("WR", "winRate")}
                    {scope === "pro" && !byPosition && header("Баны", "bans")}{header("Δ WR", "change")}</tr></thead>
                <tbody>{rows.map((h) => <tr key={h.id}>
                    <td><button className="meta-star" aria-label={favorites.includes(h.id) ? "Удалить из избранного" : "Добавить в избранное"}
                        onClick={() => favorite(h.id)}>{favorites.includes(h.id) ? "★" : "☆"}</button></td>
                    <td><button className="meta-name" onClick={() => setSelected(h.id)}>
                        {h.img && <img className="meta-hero-img" src={`https://cdn.cloudflare.steamstatic.com${h.img}`} alt="" loading="lazy" />}
                        {h.localized_name}</button></td>
                    <td><span className={`meta-tier meta-tier--${h.tier}`}>{h.tier}</span></td>
                    <td>{format(h.games)}</td><td>{pct(h.pickRate)}</td>
                    <td className={h.winRate >= 50 ? "meta-positive" : "meta-negative"}>{pct(h.winRate)}</td>
                    {scope === "pro" && !byPosition && <td>{format(h.bans)}</td>}
                    <td><Trend days={h.trend} change={h.change} /></td>
                </tr>)}</tbody>
            </table></div>
            {rows.length === 0 && <p>По выбранным фильтрам героев нет.</p>}
        </>}
        <details className="meta-method"><summary>Как считаются показатели</summary>
            <p>Пик % оценивает долю матчей с героем по числу выборов, предполагая 10 героев в матче. WR — доля побед среди выборов.</p>
            <p>Для профессиональных матчей с выбранной ролью используются последние собранные матчи одного патча. Позиции определяются приблизительно по линиям и добиваниям. Пик % считается среди выборов этой позиции.</p>
            <p>Тир основан на WR с добавлением 50 условных игр с WR 50%. При менее 30 пиках тир не назначается. Границы S, A, B, C — 53%, 51%, 49%, 47% соответственно.</p>
            <p>Δ WR сравнивает три последних полных дня с тремя предыдущими. График показывает пики по дням, последний день неполный. Тренды доступны для публичных матчей и турбо.</p>
            <p>Для Immortal OpenDota может не публиковать счётчики. Данные не гарантированно ограничены текущим патчем.</p>
        </details>
    </section>;
}
