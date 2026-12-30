
import { renderPositionAnalysis, renderTeamAnalysis } from "../components/DraftAnalysis";
import { getHeroImg } from "../utils/draftDisplay";
import { useEffect, useMemo, useRef, useState } from "react";
import { getHeroes } from "../api/heroes";
import { chooseBotHero, evaluateTeam, rankDraftCandidates } from "../utils/draftAI";

const METRIC_LABELS = { meta: "Мета", synergy: "Синергия", counters: "Контрпики", roles: "Роли", positionScore: "Позиции", defense: "Защита" };

const DRAFT_STAGES = [
    { type: "ban", team: "player" },
    { type: "ban", team: "bot" },
    { type: "ban", team: "player" },
    { type: "ban", team: "bot" },
    { type: "ban", team: "player" },
    { type: "ban", team: "bot" },
    { type: "ban", team: "player" },
    { type: "ban", team: "bot" },

    { type: "pick", team: "player" },
    { type: "pick", team: "bot" },
    { type: "pick", team: "bot" },
    { type: "pick", team: "player" },

    { type: "ban", team: "player" },
    { type: "ban", team: "bot" },
    { type: "ban", team: "player" },
    { type: "ban", team: "bot" },
    { type: "ban", team: "player" },
    { type: "ban", team: "bot" },

    { type: "pick", team: "bot" },
    { type: "pick", team: "player" },
    { type: "pick", team: "player" },
    { type: "pick", team: "bot" },

    { type: "ban", team: "player" },
    { type: "ban", team: "bot" },

    { type: "pick", team: "player" },
    { type: "pick", team: "bot" }
];

const EMPTY_STATS = {
    synergies: [],
    counters: [],
    matches_analyzed: 0
};

function Draft() {
    const [heroes, setHeroes] = useState([]);
    const [loading, setLoading] = useState(true);

    const [stageIndex, setStageIndex] = useState(0);
    const [playerPicks, setPlayerPicks] = useState([]);
    const [playerBans, setPlayerBans] = useState([]);
    const [botPicks, setBotPicks] = useState([]);
    const [botBans, setBotBans] = useState([]);

    const [draftEnded, setDraftEnded] = useState(false);
    const [botThinking, setBotThinking] = useState(false);
    const [showAdvice, setShowAdvice] = useState(false);
    const botTimer = useRef(null);

    const [searchQuery, setSearchQuery] = useState("");
    const [selectedAttr, setSelectedAttr] = useState("all");

    const [draftStats, setDraftStats] = useState(EMPTY_STATS);
    const [statsLoading, setStatsLoading] = useState(true);
    const [statsError, setStatsError] = useState(false);

    useEffect(() => () => clearTimeout(botTimer.current), []);

    useEffect(() => {
        let cancelled = false;

        async function loadHeroes() {
            try {
                const data = await getHeroes();
                const heroesList = data.heroes || (Array.isArray(data) ? data : []);

                if (!cancelled) {
                    setHeroes(heroesList);
                }
            } catch (error) {
                console.error("Ошибка загрузки героев:", error);
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        async function loadDraftStats() {
            try {
                const response = await fetch(
                    "/api/draft/pro-stats"
                );

                if (!response.ok) {
                    throw new Error("Не удалось загрузить статистику драфта");
                }

                const data = await response.json();

                if (!cancelled) {
                    setDraftStats({
                        synergies: Array.isArray(data.synergies)
                            ? data.synergies
                            : [],
                        counters: Array.isArray(data.counters)
                            ? data.counters
                            : [],
                        matches_analyzed: Number(data.matches_analyzed) || 0
                    });
                }
            } catch (error) {
                console.error("Ошибка загрузки статистики драфта:", error);

                if (!cancelled) {
                    setStatsError(true);
                }
            } finally {
                if (!cancelled) {
                    setStatsLoading(false);
                }
            }
        }

        loadHeroes();
        loadDraftStats();

        return () => {
            cancelled = true;
        };
    }, []);

    const currentStage = DRAFT_STAGES[stageIndex];
    const advice = useMemo(() => {
        if (!showAdvice || currentStage?.team !== "player" || !heroes.length) return [];
        return rankDraftCandidates({ heroes, playerPicks: botPicks, playerBans: botBans,
            botPicks: playerPicks, botBans: playerBans, action: currentStage.type, stats: draftStats });
    }, [showAdvice, currentStage, heroes, playerPicks, playerBans, botPicks, botBans, draftStats]);



    const advanceDraft = (
        nextIndex,
        pPicks,
        pBans,
        bPicks,
        bBans
    ) => {
        if (nextIndex >= DRAFT_STAGES.length) {
            setStageIndex(nextIndex);
            setDraftEnded(true);
            setBotThinking(false);
            return;
        }

        setStageIndex(nextIndex);

        const nextStage = DRAFT_STAGES[nextIndex];

        if (nextStage.team === "bot") {
            setBotThinking(true);

            clearTimeout(botTimer.current);
            botTimer.current = setTimeout(() => {
                makeBotMove(
                    nextIndex,
                    pPicks,
                    pBans,
                    bPicks,
                    bBans
                );
            }, 800);
        } else {
            setBotThinking(false);
        }
    };

    const handleSelectHero = (hero) => {
        if (
            draftEnded ||
            botThinking ||
            !currentStage ||
            currentStage.team !== "player"
        ) {
            return;
        }

        const isUsed = [
            ...playerPicks,
            ...playerBans,
            ...botPicks,
            ...botBans
        ].some(h => Number(h.id) === Number(hero.id));

        if (isUsed) return;

        const nextPlayerPicks = [...playerPicks];
        const nextPlayerBans = [...playerBans];

        if (currentStage.type === "pick") {
            nextPlayerPicks.push(hero);
            setPlayerPicks(nextPlayerPicks);
        } else {
            nextPlayerBans.push(hero);
            setPlayerBans(nextPlayerBans);
        }

        advanceDraft(
            stageIndex + 1,
            nextPlayerPicks,
            nextPlayerBans,
            botPicks,
            botBans
        );
    };

    const makeBotMove = (
        currentIndex,
        pPicks,
        pBans,
        bPicks,
        bBans
    ) => {
        const stage = DRAFT_STAGES[currentIndex];

        if (!stage || stage.team !== "bot") {
            setBotThinking(false);
            return;
        }

        const choice = chooseBotHero({
            heroes,
            playerPicks: pPicks,
            playerBans: pBans,
            botPicks: bPicks,
            botBans: bBans,
            action: stage.type,
            stats: draftStats
        });

        if (!choice) {
            setBotThinking(false);
            return;
        }

        const nextBotPicks = [...bPicks];
        const nextBotBans = [...bBans];

        if (stage.type === "pick") {
            nextBotPicks.push(choice);
            setBotPicks(nextBotPicks);
        } else {
            nextBotBans.push(choice);
            setBotBans(nextBotBans);
        }

        advanceDraft(
            currentIndex + 1,
            pPicks,
            pBans,
            nextBotPicks,
            nextBotBans
        );
    };

    const resetDraft = () => {
        clearTimeout(botTimer.current);
        setStageIndex(0);
        setPlayerPicks([]);
        setPlayerBans([]);
        setBotPicks([]);
        setBotBans([]);
        setDraftEnded(false);
        setBotThinking(false);
        setSearchQuery("");
        setSelectedAttr("all");
    };

    const playerStats = evaluateTeam(
        playerPicks,
        botPicks,
        draftStats
    );

    const botStats = evaluateTeam(
        botPicks,
        playerPicks,
        draftStats
    );

    const filteredHeroes = heroes.filter(hero => {
        const nameMatch = (hero.localized_name || hero.name || "")
            .toLowerCase()
            .includes(searchQuery.toLowerCase());

        if (!nameMatch) return false;

        if (selectedAttr === "all") return true;
        if (selectedAttr === "str") {
            return hero.primary_attr === "str" || hero.primary_attr === 0;
        }
        if (selectedAttr === "agi") {
            return hero.primary_attr === "agi" || hero.primary_attr === 1;
        }
        if (selectedAttr === "int") {
            return hero.primary_attr === "int" || hero.primary_attr === 2;
        }
        if (selectedAttr === "universal") {
            return hero.primary_attr === "all" || hero.primary_attr === 3;
        }

        return true;
    });

    if (loading) {
        return (
            <div style={{ padding: "32px", color: "var(--text-secondary)" }}>
                Загрузка героев...
            </div>
        );
    }

    if (heroes.length === 0) {
        return (
            <div style={{ padding: "32px", color: "var(--text-secondary)" }}>
                Не удалось загрузить список героев. Проверь работу Rails API.
            </div>
        );
    }

    return (
        <section className="heroes-page">
            <div className="heroes-page__header" style={{ marginBottom: "20px" }}>
                <span className="hero__eyebrow">DOTA 2 TOURNAMENT DRAFT</span>
                <h1>Captains Mode Драфт</h1>
            </div>

            <div
                style={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    padding: "16px 20px",
                    borderRadius: "12px",
                    marginBottom: "24px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    flexWrap: "wrap"
                }}
            >
                <div>
                    <span style={{ fontSize: "14px", color: "var(--text-secondary)" }}>
                        Текущая стадия:
                    </span>

                    <strong
                        style={{
                            color: "var(--text)",
                            fontSize: "16px",
                            marginLeft: "6px"
                        }}
                    >
                        {draftEnded
                            ? "Драфт завершён"
                            : `Стадия ${stageIndex + 1} из ${DRAFT_STAGES.length}: ${currentStage.type === "ban" ? "🚫 БАН" : "⚔️ ПИК"} (${currentStage.team === "player" ? "ВАШ ХОД" : "ХОД БОТА"})`}
                    </strong>

                    {botThinking && (
                        <div
                            style={{
                                color: "var(--text-secondary)",
                                fontSize: "13px",
                                marginTop: "6px"
                            }}
                        >
                            Бот анализирует мету, синергию, контрпики и позиции...
                        </div>
                    )}

                    <div
                        style={{
                            color: statsError ? "#f87171" : "var(--text-secondary)",
                            fontSize: "12px",
                            marginTop: "6px"
                        }}
                    >
                        {statsLoading
                            ? "Загрузка профессиональной статистики..."
                            : statsError
                                ? "Статистика недоступна: используются нейтральные значения"
                                : `Профессиональных матчей в выборке: ${draftStats.matches_analyzed}`}
                    </div>
                </div>

                {draftEnded && (
                    <button
                        onClick={resetDraft}
                        style={{
                            padding: "8px 16px",
                            background: "var(--purple-light)",
                            color: "#fff",
                            border: "none",
                            borderRadius: "6px",
                            fontWeight: "600",
                            cursor: "pointer"
                        }}
                    >
                        Сбросить драфт
                    </button>
                )}
            </div>

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                    gap: "20px",
                    marginBottom: "30px"
                }}
            >
                <div
                    style={{
                        background: "var(--surface)",
                        border: "1px solid var(--border)",
                        padding: "16px",
                        borderRadius: "12px"
                    }}
                >
                    <h3 style={{ color: "#4ade80", marginTop: 0, marginBottom: "12px" }}>
                        Ваша команда
                    </h3>

                    <div
                        style={{
                            fontSize: "12px",
                            color: "var(--text-secondary)",
                            marginBottom: "8px"
                        }}
                    >
                        ПИКИ (5)
                    </div>

                    <div
                        style={{
                            display: "flex",
                            gap: "8px",
                            minHeight: "50px",
                            marginBottom: "16px",
                            flexWrap: "wrap"
                        }}
                    >
                        {playerPicks.map(hero => (
                            <img
                                key={hero.id}
                                src={getHeroImg(hero)}
                                alt={hero.localized_name}
                                title={hero.localized_name}
                                style={{
                                    width: "52px",
                                    height: "30px",
                                    borderRadius: "4px",
                                    objectFit: "cover",
                                    border: "1px solid #4ade80"
                                }}
                            />
                        ))}
                    </div>

                    <div
                        style={{
                            fontSize: "12px",
                            color: "var(--text-secondary)",
                            marginBottom: "8px"
                        }}
                    >
                        БАНЫ (7)
                    </div>

                    <div
                        style={{
                            display: "flex",
                            gap: "6px",
                            minHeight: "35px",
                            flexWrap: "wrap"
                        }}
                    >
                        {playerBans.map(hero => (
                            <img
                                key={hero.id}
                                src={getHeroImg(hero)}
                                alt={hero.localized_name}
                                title={hero.localized_name}
                                style={{
                                    width: "36px",
                                    height: "20px",
                                    borderRadius: "3px",
                                    objectFit: "cover",
                                    opacity: 0.5,
                                    border: "1px solid #f87171"
                                }}
                            />
                        ))}
                    </div>
                </div>

                <div
                    style={{
                        background: "var(--surface)",
                        border: "1px solid var(--border)",
                        padding: "16px",
                        borderRadius: "12px"
                    }}
                >
                    <h3 style={{ color: "#f87171", marginTop: 0, marginBottom: "12px" }}>
                        Команда соперника
                    </h3>

                    <div
                        style={{
                            fontSize: "12px",
                            color: "var(--text-secondary)",
                            marginBottom: "8px"
                        }}
                    >
                        ПИКИ (5)
                    </div>

                    <div
                        style={{
                            display: "flex",
                            gap: "8px",
                            minHeight: "50px",
                            marginBottom: "16px",
                            flexWrap: "wrap"
                        }}
                    >
                        {botPicks.map(hero => (
                            <img
                                key={hero.id}
                                src={getHeroImg(hero)}
                                alt={hero.localized_name}
                                title={hero.localized_name}
                                style={{
                                    width: "52px",
                                    height: "30px",
                                    borderRadius: "4px",
                                    objectFit: "cover",
                                    border: "1px solid #f87171"
                                }}
                            />
                        ))}
                    </div>

                    <div
                        style={{
                            fontSize: "12px",
                            color: "var(--text-secondary)",
                            marginBottom: "8px"
                        }}
                    >
                        БАНЫ (7)
                    </div>

                    <div
                        style={{
                            display: "flex",
                            gap: "6px",
                            minHeight: "35px",
                            flexWrap: "wrap"
                        }}
                    >
                        {botBans.map(hero => (
                            <img
                                key={hero.id}
                                src={getHeroImg(hero)}
                                alt={hero.localized_name}
                                title={hero.localized_name}
                                style={{
                                    width: "36px",
                                    height: "20px",
                                    borderRadius: "3px",
                                    objectFit: "cover",
                                    opacity: 0.5,
                                    border: "1px solid #f87171"
                                }}
                            />
                        ))}
                    </div>
                </div>
            </div>

            {draftEnded && (
                <div
                    style={{
                        background: "var(--surface)",
                        border: "1px solid var(--purple-light)",
                        padding: "24px",
                        borderRadius: "12px",
                        marginBottom: "30px"
                    }}
                >
                    <h2
                        style={{
                            marginTop: 0,
                            textAlign: "center",
                            color: "var(--purple-light)"
                        }}
                    >
                        📊 Аналитика и сравнение драфтов
                    </h2>

                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                            gap: "24px",
                            marginTop: "16px"
                        }}
                    >
                        {renderTeamAnalysis(playerStats, "#4ade80")}
                        {renderTeamAnalysis(botStats, "#f87171")}
                    </div>

                    {renderPositionAnalysis(
                        playerStats,
                        playerPicks,
                        "#4ade80"
                    )}

                    {renderPositionAnalysis(
                        botStats,
                        botPicks,
                        "#f87171"
                    )}

                    <div
                        style={{
                            marginTop: "20px",
                            textAlign: "center",
                            fontSize: "13px",
                            color: "var(--text-secondary)"
                        }}
                    >
                        <p>
                            Оценка учитывает мету, синергию, контрпики, роли, позиции и защиту состава.
                        </p>

                        <p>
                            Обработано профессиональных матчей: {draftStats.matches_analyzed}
                        </p>

                        <p>
                            Веса модели: мета 20%, синергия 20%, контрпики 20%, роли 10%, позиции 15%, защита 15%. Оценка эвристическая.
                        </p>
                    </div>

                    <div
                        style={{
                            marginTop: "20px",
                            textAlign: "center",
                            fontWeight: "700",
                            fontSize: "18px"
                        }}
                    >
                        {playerStats.score > botStats.score ? (
                            <span style={{ color: "#4ade80" }}>
                                🏆 По оценке модели ваш драфт сильнее!
                            </span>
                        ) : playerStats.score < botStats.score ? (
                            <span style={{ color: "#f87171" }}>
                                ⚠️ По оценке модели драфт бота сильнее.
                            </span>
                        ) : (
                            <span style={{ color: "var(--purple-light)" }}>
                                ⚖️ По оценке модели драфты равны.
                            </span>
                        )}
                    </div>
                </div>
            )}

            {!draftEnded && (
                <div>
                    {currentStage?.team === "player" && <div className="draft-lab__panel" style={{ marginBottom: 16 }}>
                        <button className="ui-button ui-button--secondary" aria-expanded={showAdvice} onClick={() => setShowAdvice(!showAdvice)}>
                            {showAdvice ? "Скрыть рекомендации" : "Показать рекомендации"}
                        </button>
                        {showAdvice && <>
                            <p>{currentStage.type === "ban" ? "Кого стоит забанить" : "Варианты для пика"}</p>
                            {advice.map(({ hero, changes }) => <button key={hero.id} className="draft-lab__chip" onClick={() => handleSelectHero(hero)}>
                                {hero.localized_name} {changes.length ? `· ${changes.map((c) => METRIC_LABELS[c.key]).join(", ")}` : ""}
                            </button>)}
                            <p>Рекомендации основаны на составе и доступной выборке. Оценки приблизительные.</p>
                        </>}
                    </div>}
                    <div
                        style={{
                            display: "flex",
                            gap: "16px",
                            marginBottom: "20px",
                            flexWrap: "wrap",
                            alignItems: "center"
                        }}
                    >
                        <input
                            type="text"
                            placeholder="Поиск героя..."
                            value={searchQuery}
                            onChange={event => setSearchQuery(event.target.value)}
                            style={{
                                padding: "8px 12px",
                                borderRadius: "6px",
                                border: "1px solid var(--border)",
                                background: "var(--surface)",
                                color: "var(--text)",
                                width: "220px"
                            }}
                        />

                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            {["all", "str", "agi", "int", "universal"].map(attr => (
                                <button
                                    key={attr}
                                    onClick={() => setSelectedAttr(attr)}
                                    style={{
                                        padding: "6px 12px",
                                        borderRadius: "6px",
                                        border: "1px solid var(--border)",
                                        background: selectedAttr === attr
                                            ? "var(--purple-light)"
                                            : "var(--surface)",
                                        color: selectedAttr === attr
                                            ? "#fff"
                                            : "var(--text-secondary)",
                                        cursor: "pointer",
                                        fontSize: "12px",
                                        fontWeight: "600",
                                        textTransform: "uppercase"
                                    }}
                                >
                                    {attr}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fill, minmax(80px, 1fr))",
                            gap: "10px"
                        }}
                    >
                        {filteredHeroes.map(hero => {
                            const isPicked = [
                                ...playerPicks,
                                ...playerBans,
                                ...botPicks,
                                ...botBans
                            ].some(h => Number(h.id) === Number(hero.id));

                            const isPlayerTurn =
                                currentStage &&
                                currentStage.team === "player";

                            const imgUrl = getHeroImg(hero);

                            return (
                                <div
                                    key={hero.id}
                                    onClick={() => {
                                        if (!isPicked && isPlayerTurn) {
                                            handleSelectHero(hero);
                                        }
                                    }}
                                    style={{
                                        background: "var(--surface)",
                                        border: "1px solid var(--border)",
                                        borderRadius: "6px",
                                        padding: "4px",
                                        textAlign: "center",
                                        cursor: isPicked || !isPlayerTurn || botThinking
                                            ? "not-allowed"
                                            : "pointer",
                                        opacity: isPicked ? 0.25 : 1,
                                        filter: isPicked ? "grayscale(100%)" : "none",
                                        transition: "0.2s"
                                    }}
                                >
                                    {imgUrl ? (
                                        <img
                                            src={imgUrl}
                                            alt={hero.localized_name}
                                            style={{
                                                width: "100%",
                                                height: "42px",
                                                objectFit: "cover",
                                                borderRadius: "4px",
                                                display: "block"
                                            }}
                                        />
                                    ) : (
                                        <div
                                            style={{
                                                height: "42px",
                                                fontSize: "10px",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center"
                                            }}
                                        >
                                            {hero.localized_name}
                                        </div>
                                    )}

                                    <div
                                        style={{
                                            fontSize: "10px",
                                            marginTop: "4px",
                                            textOverflow: "ellipsis",
                                            overflow: "hidden",
                                            whiteSpace: "nowrap",
                                            color: "var(--text)"
                                        }}
                                    >
                                        {hero.localized_name}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </section>
    );
}

export default Draft;
