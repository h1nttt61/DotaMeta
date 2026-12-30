import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchProfileData } from "../api/matchProfiles";

export default function RegionalProfileCandidates({ playerKey }) {
    const [candidates, setCandidates] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        fetchProfileData(`/api/regional-players/${playerKey}/profiles`, controller.signal)
            .then(data => setCandidates(data.candidates))
            .catch(err => { if (err.name !== "AbortError") setError(err.message); })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [playerKey, attempt]);

    return <section className="match-detail-panel">
        <h2>Профили и матчи</h2>
        <p className="match-muted">Региональный рейтинг не передаёт Account ID. Выбери подходящий профиль OpenDota, сверив ник и команду.</p>
        {error && <p role="alert">{error}</p>}
        {loading ? <p>Поиск профилей...</p> : error ? <button className="ui-button" onClick={() => {
            setError(""); setLoading(true); setAttempt(value => value + 1);
        }}>Повторить поиск</button> : candidates?.length ? <ul>
            {candidates.map(player => <li key={player.id}>
                <Link className="match-player-link" to={`/leaderboard/${player.id}`}>{player.nickname || `Игрок #${player.id}`}</Link>
                {" · "}ID {player.id}{player.team_match && " · совпадают ник и команда"}
            </li>)}
        </ul> : <p>Подходящих профилей не найдено.</p>}
    </section>;
}
