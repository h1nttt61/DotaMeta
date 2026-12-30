export const META_SCOPES = [
    { id: "pub", label: "Все публичные" },
    { id: "pro", label: "Профессиональные" },
    { id: "turbo", label: "Turbo" },
    ...["Herald", "Guardian", "Crusader", "Archon", "Legend", "Ancient", "Divine", "Immortal"]
        .map((label, index) => ({ id: String(index + 1), label })),
];

const count = (value) => Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : 0;
const percent = (wins, games) => games > 0 && wins <= games ? 100 * wins / games : null;

export function tierFor(games, wins) {
    if (games < 30 || wins > games) return { tier: "—", adjusted: null };
    // A 50-game prior at 50% reduces the effect of small samples.
    const adjusted = 100 * (wins + 25) / (games + 50);
    const tier = adjusted >= 53 ? "S" : adjusted >= 51 ? "A" : adjusted >= 49 ? "B" : adjusted >= 47 ? "C" : "D";
    return { tier, adjusted };
}

export function buildMetaRows(heroes, scope) {
    const prefix = scope === "turbo" ? "turbo" : scope;
    const pickKey = scope === "turbo" ? "turbo_picks" : `${prefix}_pick`;
    const winKey = scope === "turbo" ? "turbo_wins" : `${prefix}_win`;
    const totalPicks = heroes.reduce((sum, hero) => sum + count(hero[pickKey]), 0);
    return heroes.map((hero) => {
        const games = count(hero[pickKey]);
        const wins = count(hero[winKey]);
        const valid = hero[winKey] != null && wins <= games;
        const trend = ["pub", "turbo"].includes(scope) && Array.isArray(hero[`${pickKey}_trend`]) && Array.isArray(hero[`${winKey}_trend`])
            ? (hero[`${pickKey}_trend`] || []).map((picks, index) => {
                const n = count(picks);
                const rawWins = hero[`${winKey}_trend`][index];
                const w = count(rawWins);
                return { games: n, wins: rawWins == null || w > n ? null : w, winRate: rawWins == null ? null : percent(w, n) };
            }) : [];
        // Compare complete days only. OpenDota's final bucket is today.
        const completed = trend.length === 7 && trend.every((day) => day.wins != null) ? trend.slice(0, 6) : [];
        const rateOf = (days) => percent(days.reduce((n, d) => n + d.wins, 0), days.reduce((n, d) => n + d.games, 0));
        const previous = rateOf(completed.slice(0, 3));
        const recent = rateOf(completed.slice(3, 6));
        return {
            ...hero, games, wins: valid ? wins : null, winRate: valid ? percent(wins, games) : null,
            pickRate: totalPicks ? 1000 * games / totalPicks : null,
            bans: scope === "pro" && hero.pro_ban != null ? count(hero.pro_ban) : null,
            trend, change: previous !== null && recent !== null ? recent - previous : null,
            ...tierFor(games, valid ? wins : games + 1),
        };
    });
}

export function buildPositionRows(heroes, snapshot, position) {
    const stats = new Map((snapshot?.position_stats || []).filter((row) => row.position === position)
        .map((row) => [row.hero_id, row]));
    const source = heroes.map((hero) => ({ ...hero, pro_pick: stats.get(hero.id)?.games || 0,
        pro_win: stats.get(hero.id)?.wins || 0 }));
    return buildMetaRows(source, "pro").map((row) => ({ ...row, pickRate: row.pickRate == null ? null : row.pickRate / 10, bans: null }));
}

export function buildProRows(heroes, snapshot) {
    const stats = new Map((snapshot?.hero_stats || []).map(row => [row.hero_id, row]));
    // Older snapshots record each match once per opposing hero (five times).
    if (!snapshot?.hero_stats) {
        for (const row of snapshot?.counters || []) {
            const current = stats.get(row.hero_id) || { games: 0, wins: 0 };
            current.games += row.games;
            current.wins += row.wins;
            stats.set(row.hero_id, current);
        }
        for (const row of stats.values()) { row.games /= 5; row.wins /= 5; }
    }
    const source = heroes.map(hero => {
        const row = stats.get(hero.id);
        return { ...hero, pro_pick: row?.games || 0, pro_win: row?.wins || 0,
            pro_ban: snapshot?.ban_matches ? (row?.bans || 0) : null };
    });
    return buildMetaRows(source, "pro");
}

export function heroMatchups(heroId, counters = []) {
    const rows = counters.filter(row => row.hero_id === heroId && row.games >= 5 && row.wins <= row.games)
        .map(row => ({ ...row, rate: 100 * row.wins / row.games, adjusted: (row.wins + 10) / (row.games + 20) }));
    return {
        favorable: [...rows].sort((a, b) => b.adjusted - a.adjusted || b.games - a.games).slice(0, 5),
        difficult: [...rows].sort((a, b) => a.adjusted - b.adjusted || b.games - a.games).slice(0, 5)
    };
}
