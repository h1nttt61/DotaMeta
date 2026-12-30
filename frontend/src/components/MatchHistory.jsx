import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { fetchProfileData, formatGameTime, formatMatchDate } from "../api/matchProfiles";
import { useDotaHeroes } from "../hooks/useDotaHeroes";
import "./MatchHistory.css";

export function ItemList({ items = [] }) {
    if (!items.length) return <span className="match-muted">Нет данных</span>;
    return <div className="match-items">{items.map((item, index) => {
        const image = typeof item.image === "string" && item.image.startsWith("/apps/dota2/") ? item.image : null;
        return <span className="match-item" key={`${item.key}-${index}`} title={item.name}>
            {image && <img src={`https://cdn.cloudflare.steamstatic.com${image}`} alt="" loading="lazy" />}
            <span>{item.name}</span>
        </span>;
    })}</div>;
}

export default function MatchHistory({ accountId, title = "История матчей" }) {
    const heroes = useDotaHeroes();
    const [matches, setMatches] = useState([]);
    const [nextOffset, setNextOffset] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const version = useRef(0);

    useEffect(() => {
        const controller = new AbortController();
        const sequence = version;
        const current = ++version.current;
        fetchProfileData(`/api/players/${accountId}/matches`, controller.signal)
            .then(data => {
                if (version.current !== current) return;
                setMatches(data.matches);
                setNextOffset(data.next_offset);
                setError("");
            }).catch(err => {
                if (err.name !== "AbortError" && version.current === current) setError(err.message);
            }).finally(() => {
                if (version.current === current) setLoading(false);
            });
        return () => { sequence.current++; controller.abort(); };
    }, [accountId]);

    async function more() {
        if (nextOffset == null || loading) return;
        const current = version.current;
        setLoading(true);
        setError("");
        try {
            const data = await fetchProfileData(`/api/players/${accountId}/matches?offset=${nextOffset}`);
            if (version.current !== current) return;
            setMatches(previous => [...previous, ...data.matches]);
            setNextOffset(data.next_offset);
        } catch (err) {
            if (version.current === current) setError(err.message);
        } finally {
            if (version.current === current) setLoading(false);
        }
    }

    return <section className="matches-section match-history">
        <h2>{title}</h2>
        {error && <p role="alert">{error}</p>}
        {!loading && !error && !matches.length && <p className="match-muted">Матчи не найдены. История Dota 2 может быть закрыта.</p>}
        <div className="matches-list">{matches.map(match => (
            <article className="match-card" key={match.match_id}>
                <div className="match-result"><span className={match.result}>{match.result === "win" ? "ПОБЕДА" : "ПОРАЖЕНИЕ"}</span>
                    <small>{formatMatchDate(match.start_time)}</small></div>
                <div className="match-hero"><strong>{heroes[match.hero_id]?.localized_name || `Герой #${match.hero_id}`}</strong>
                    <small>Матч #{match.match_id}</small></div>
                <div className="match-kda"><strong>{match.kills} / {match.deaths} / {match.assists}</strong><small>K / D / A</small></div>
                <div className="match-duration"><strong>{formatGameTime(match.duration)}</strong><small>Длительность</small></div>
                <Link className="match-details-link" to={`/matches/${match.match_id}?player=${accountId}`}>Детали →</Link>
            </article>
        ))}</div>
        {loading && <p className="match-muted">Загрузка матчей...</p>}
        {nextOffset != null && <button className="ui-button ui-button--secondary" disabled={loading} onClick={more}>Ещё матчи</button>}
        {error && !matches.length && <button className="ui-button" onClick={() => window.location.reload()}>Повторить</button>}
    </section>;
}
