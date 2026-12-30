import { getHeroImg, POSITION_LABELS } from "../utils/draftDisplay";

export function renderPositionAnalysis(stats, picks, color) {
        const positions = Array.isArray(stats.positions)
            ? stats.positions
            : [];

        return (
            <div
                style={{
                    background: "var(--surface)",
                    border: `1px solid ${color}55`,
                    padding: "16px",
                    borderRadius: "10px",
                    marginTop: "16px"
                }}
            >
                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "12px",
                        flexWrap: "wrap",
                        marginBottom: "14px"
                    }}
                >
                    <h3 style={{ margin: 0, color }}>
                        Распределение по позициям
                    </h3>

                    <strong style={{ color: "var(--text)" }}>
                        Оценка: {stats.positionScore ?? 50} / 100
                    </strong>
                </div>

                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
                        gap: "10px"
                    }}
                >
                    {[1, 2, 3, 4, 5].map(position => {
                        const assigned = positions.find(
                            item => Number(item.position) === position
                        );

                        const hero = assigned
                            ? picks.find(
                                item => Number(item.id) === Number(assigned.hero_id)
                            )
                            : null;

                        return (
                            <div
                                key={position}
                                style={{
                                    background: "var(--background)",
                                    border: "1px solid var(--border)",
                                    borderRadius: "8px",
                                    padding: "10px",
                                    minHeight: "90px"
                                }}
                            >
                                <div
                                    style={{
                                        fontSize: "12px",
                                        color: "var(--text-secondary)",
                                        marginBottom: "8px"
                                    }}
                                >
                                    ПОЗИЦИЯ {position}
                                </div>

                                <div
                                    style={{
                                        fontSize: "13px",
                                        fontWeight: "700",
                                        color: "var(--text)",
                                        marginBottom: "8px"
                                    }}
                                >
                                    {POSITION_LABELS[position]}
                                </div>

                                {hero ? (
                                    <div
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "8px"
                                        }}
                                    >
                                        <img
                                            src={getHeroImg(hero)}
                                            alt={hero.localized_name}
                                            style={{
                                                width: "54px",
                                                height: "32px",
                                                objectFit: "cover",
                                                borderRadius: "4px"
                                            }}
                                        />

                                        <div style={{ minWidth: 0 }}>
                                            <div
                                                style={{
                                                    color,
                                                    fontSize: "12px",
                                                    fontWeight: "600",
                                                    overflow: "hidden",
                                                    textOverflow: "ellipsis"
                                                }}
                                            >
                                                {hero.localized_name}
                                            </div>

                                            {assigned.lane_bonus !== 0 && (
                                                <div
                                                    style={{
                                                        fontSize: "10px",
                                                        color: assigned.lane_bonus > 0
                                                            ? "#4ade80"
                                                            : "#f87171"
                                                    }}
                                                >
                                                    {assigned.lane_bonus > 0
                                                        ? `Бонус мида +${assigned.lane_bonus}`
                                                        : `Штраф мида ${assigned.lane_bonus}`}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <span
                                        style={{
                                            color: "var(--text-secondary)",
                                            fontSize: "12px"
                                        }}
                                    >
                                        Не назначен
                                    </span>
                                )}
                            </div>
                        );
                    })}
                </div>

                <p
                    style={{
                        color: "var(--text-secondary)",
                        fontSize: "12px",
                        margin: "12px 0 0"
                    }}
                >
                    Распределение рассчитано моделью по предпочтениям героев и их ролям.
                    Это рекомендация, а не подтверждённые позиции из матчей.
                </p>
            </div>
        );
}

export function renderTeamAnalysis(stats, color) {
        const metrics = [
            { label: "Сила меты", value: stats.meta },
            { label: "Синергия", value: stats.synergy },
            { label: "Контрпики", value: stats.counters },
            { label: "Баланс ролей", value: stats.roles },
            { label: "Защита состава", value: stats.defense ?? 50 },
            { label: "Распределение позиций", value: stats.positionScore ?? 50 }
        ];

        return (
            <div
                style={{
                    background: "var(--surface)",
                    border: `1px solid ${color}55`,
                    padding: "16px",
                    borderRadius: "8px"
                }}
            >
                <h3 style={{ color, margin: "0 0 16px 0" }}>
                    Итоговая оценка: {stats.score} / 100
                </h3>

                {metrics.map(metric => (
                    <div key={metric.label} style={{ marginBottom: "14px" }}>
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                gap: "12px",
                                fontSize: "14px",
                                marginBottom: "6px",
                                color: "var(--text)"
                            }}
                        >
                            <span>{metric.label}</span>
                            <strong>{metric.value} / 100</strong>
                        </div>

                        <div
                            style={{
                                height: "8px",
                                background: "var(--border)",
                                borderRadius: "10px",
                                overflow: "hidden"
                            }}
                        >
                            <div
                                style={{
                                    width: `${metric.value}%`,
                                    height: "100%",
                                    background: color,
                                    borderRadius: "10px",
                                    transition: "width 0.3s"
                                }}
                            />
                        </div>
                    </div>
                ))}
                {!!stats.defenseDetails?.threats.length && <p>Угрозы врага: {stats.defenseDetails.threats
                    .map((t) => `${t.label} ${t.covered ? "✓" : "○"}`).join(" · ")}</p>}
            </div>
        );
}
