import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchProfileData } from "../api/matchProfiles";
import MatchHistory from "../components/MatchHistory";
import { useDotaHeroes } from "../hooks/useDotaHeroes";
import "./PlayerProfile.css";

function PlayerContent({ accountId }) {
    const [player, setPlayer] = useState(null);
    const [error, setError] = useState("");
    const [insights, setInsights] = useState(null);
    const [insightsError, setInsightsError] = useState("");
    const heroes = useDotaHeroes();

    useEffect(() => {
        const controller = new AbortController();
        fetchProfileData(`/api/players/${accountId}`, controller.signal)
            .then(setPlayer).catch(err => { if (err.name !== "AbortError") setError(err.message); });
        fetchProfileData(`/api/players/${accountId}/insights`, controller.signal)
            .then(setInsights).catch(err => { if (err.name !== "AbortError") setInsightsError(err.message); });
        return () => controller.abort();
    }, [accountId]);

    if (error) return <main className="player-profile-message"><p role="alert">{error}</p><Link to="/leaderboard">К рейтингу</Link></main>;
    if (!player) return <main className="player-profile-message">Загрузка профиля...</main>;
    return <main className="player-profile">
        <Link to="/leaderboard" className="profile-back">← Назад к рейтингу</Link>
        <Link to={`/compare?a=${accountId}`} className="profile-back">Сравнить игрока →</Link>
        <section className="profile-card">
            <div className="profile-main">
                {player.avatar && <img className="profile-avatar" src={player.avatar} alt="" />}
                <div><span className="profile-eyebrow">DOTA 2 PLAYER</span><h1>{player.nickname}</h1>
                    <p>Account ID {player.id}</p></div>
            </div>
            <div className="profile-stats">
                <div className="profile-stat"><span>Ранг</span><strong>{player.rank_tier ?? "—"}</strong></div>
                <div className="profile-stat"><span>Место в рейтинге</span><strong>{player.leaderboard_rank ? `#${player.leaderboard_rank}` : "—"}</strong></div>
                <div className="profile-stat"><span>Расчётный MMR</span><strong>{player.estimated_mmr ?? "—"}</strong></div>
            </div>
            {player.steam_url && /^https:\/\/steamcommunity\.com\//.test(player.steam_url) &&
                <a className="steam-profile-link" href={player.steam_url} target="_blank" rel="noreferrer">Steam профиль ↗</a>}
        </section>
        <section className="match-detail-panel">
            <h2>Статистика игрока</h2>
            {insightsError ? <p className="match-muted">{insightsError}</p> : !insights ? <p>Загрузка статистики...</p> : <>
                <p>Победы {insights.wins ?? "—"} · Поражения {insights.losses ?? "—"}
                    {insights.wins + insights.losses > 0 && ` · ${(100 * insights.wins / (insights.wins + insights.losses)).toFixed(1)}% побед`}</p>
                <h3>Часто используемые герои</h3>
                {insights.heroes.length ? <ul>{insights.heroes.map(hero => <li key={hero.hero_id}>
                    {heroes[hero.hero_id]?.localized_name || `Герой #${hero.hero_id}`} · {hero.games} игр · {hero.wins} побед
                </li>)}</ul> : <p className="match-muted">Нет данных о героях.</p>}
            </>}
        </section>
        <MatchHistory accountId={accountId} />
    </main>;
}

export default function PlayerProfile() {
    const { accountId } = useParams();
    return <PlayerContent key={accountId} accountId={accountId} />;
}
