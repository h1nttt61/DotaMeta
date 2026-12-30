import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { steamAccountId } from "../api/matchProfiles";
import MatchHistory from "../components/MatchHistory";
import "./PlayerProfile.css";

export default function Matches() {
    const { user, loading } = useAuth();
    const accountId = steamAccountId(user?.steam_id);
    return <main className="player-profile">
        <div className="heroes-page__header"><span className="hero__eyebrow">DOTA 2 MATCHES</span><h1>Мои матчи</h1></div>
        {loading ? <p>Загрузка профиля...</p> : accountId ? <MatchHistory key={accountId} accountId={accountId} /> :
            <section className="match-detail-panel"><p>Войди и привяжи Steam для просмотра истории.</p><Link to={user ? "/profile" : "/login"}>Открыть {user ? "профиль" : "вход"}</Link></section>}
    </main>;
}
