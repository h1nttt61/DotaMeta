import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { fetchProfileData, formatGameTime, formatMatchDate } from "../api/matchProfiles";
import { ItemList } from "../components/MatchHistory";
import { useDotaHeroes } from "../hooks/useDotaHeroes";
import "./PlayerProfile.css";

function MatchDetails() {
    const { matchId } = useParams();
    const [search] = useSearchParams();
    const rawPlayer = search.get("player");
    const requestedPlayer = /^\d{1,10}$/.test(rawPlayer || "") ? rawPlayer : null;
    const heroes = useDotaHeroes();
    const [match, setMatch] = useState(null);
    const [slot, setSlot] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        fetchProfileData(`/api/matches/${matchId}`, controller.signal).then(data => {
            setMatch(data);
            const player = data.players.find(p => requestedPlayer && String(p.account_id) === requestedPlayer);
            setSlot(player?.player_slot ?? data.players[0]?.player_slot ?? null);
            setError("");
        }).catch(err => { if (err.name !== "AbortError") setError(err.message); });
        return () => controller.abort();
    }, [matchId, requestedPlayer]);

    if (error) return <main className="player-profile-message"><p role="alert">{error}</p><Link to="/matches">К матчам</Link></main>;
    if (!match) return <main className="player-profile-message">Загрузка матча...</main>;
    const selected = match.players.find(player => player.player_slot === slot);
    const heroName = player => heroes[player.hero_id]?.localized_name || `Герой #${player.hero_id}`;

    return <main className="player-profile">
        <Link className="profile-back" to={requestedPlayer ? `/leaderboard/${requestedPlayer}` : "/matches"}>← Назад к истории</Link>
        <section className="profile-card">
            <span className="profile-eyebrow">DOTA 2 MATCH</span>
            <h1>Матч #{match.match_id}</h1>
            <p>{formatMatchDate(match.start_time)} · {formatGameTime(match.duration)}</p>
            <h2>{match.radiant_score ?? "—"} : {match.dire_score ?? "—"} · {match.radiant_win ? "Победа Radiant" : "Победа Dire"}</h2>
        </section>
        <section className="match-detail-panel">
            <h2>Игроки</h2>
            <div className="match-detail-grid">{[true, false].map(radiant => (
                <div key={String(radiant)}>
                    <h3>{radiant ? "Radiant" : "Dire"}</h3>
                    {match.players.filter(p => p.radiant === radiant).map(p => (
                        <p key={p.player_slot}>
                            {p.account_id ? <Link className="match-player-link" to={`/leaderboard/${p.account_id}`}>{p.nickname || `Игрок #${p.account_id}`} · {heroName(p)}</Link> : heroName(p)}
                            {" · "}{p.kills}/{p.deaths}/{p.assists}
                            {" "}<button className="ui-button ui-button--ghost" onClick={() => setSlot(p.player_slot)}>Сборка</button>
                        </p>
                    ))}
                </div>
            ))}</div>
        </section>
        {selected && <section className="match-detail-panel">
            <h2>Предметы · {heroName(selected)}</h2>
            <p>GPM {selected.gold_per_min ?? "—"} · XPM {selected.xp_per_min ?? "—"} · Добивания {selected.last_hits ?? "—"}</p>
            <h3>Инвентарь в конце матча</h3><ItemList items={selected.items} />
            {!!selected.backpack.length && <><h3>Рюкзак</h3><ItemList items={selected.backpack} /></>}
            {selected.neutral && <><h3>Нейтральный предмет</h3><ItemList items={[selected.neutral]} /></>}
            <h3>Тайминги покупок</h3>
            {!selected.purchases_available ? <p className="match-muted">Матч ещё не разобран OpenDota. Тайминги пока недоступны.</p> :
                selected.purchases.length ? <ol className="match-timeline">{selected.purchases.map((purchase, index) => (
                    <li key={index}><time>{formatGameTime(purchase.time)}</time><ItemList items={[purchase.item]} /></li>
                ))}</ol> : <p className="match-muted">В журнале нет покупок.</p>}
        </section>}
    </main>;
}

export default MatchDetails;
