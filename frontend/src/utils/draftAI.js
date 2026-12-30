
import { evaluateDefense } from "./draftDefense.js";

const ROLE_PRIORITIES = {
    Carry: 2.8,
    Support: 2.5,
    Initiator: 2.4,
    Disabler: 2.3,
    Durable: 2.0,
    Nuker: 1.7,
    Pusher: 1.3
};

const POSITION_NAMES = {
    1: "Carry",
    2: "Mid",
    3: "Offlane",
    4: "Soft Support",
    5: "Hard Support"
};

const HARD_CARRY_HEROES = new Set([
    "phantom_lancer",
    "spectre",
    "antimage",
    "luna",
    "medusa",
    "terrorblade",
    "drow_ranger",
    "naga_siren",
    "phantom_assassin",
    "juggernaut",
    "lifestealer",
    "troll_warlord",
    "ursa",
    "faceless_void",
    "chaos_knight",
    "skeleton_king",
    "arc_warden"
]);

const MID_LANE_CARRIES = new Set([
    "slark",
    "bloodseeker",
    "sniper",
    "windrunner",
    "weaver"
]);

const HERO_POSITION_PREFERENCES = {
    morphling: { 1: 10, 2: 6 },
    slark: { 1: 8, 2: 10 },
    doom: { 2: 4, 3: 10 },
    rattletrap: { 3: 6, 4: 10 },
    clockwerk: { 3: 6, 4: 10 },
    dark_willow: { 2: 5, 4: 9, 5: 8 },
    shadow_shaman: { 4: 9, 5: 10 },
    spectre: { 1: 10 },
    phantom_assassin: { 1: 10 },
    phantom_lancer: { 1: 10 },
    bloodseeker: { 1: 7, 2: 9, 3: 5 },
    bane: { 4: 8, 5: 10 },
    luna: { 1: 10 },
    antimage: { 1: 10 },
    medusa: { 1: 10 },
    terrorblade: { 1: 10 },
    drow_ranger: { 1: 10 },
    naga_siren: { 1: 10 },
    juggernaut: { 1: 10 },
    lifestealer: { 1: 10 },
    troll_warlord: { 1: 10 },
    ursa: { 1: 10 },
    faceless_void: { 1: 10 },
    weaver: { 1: 10, 2: 4 },
    windrunner: { 1: 7, 2: 8, 4: 5 },
    invoker: { 2: 10 },
    storm_spirit: { 2: 10 },
    queenofpain: { 2: 10 },
    puck: { 2: 10 },
    templar_assassin: { 2: 10 },
    shadow_fiend: { 2: 10 },
    sniper: { 1: 7, 2: 9 },
    dragon_knight: { 2: 8, 3: 9 },
    kunkka: { 2: 9, 3: 7 },
    tidehunter: { 3: 10 },
    mars: { 3: 10 },
    centaur: { 3: 10 },
    axe: { 3: 10 },
    underlord: { 3: 10 },
    bristleback: { 3: 10 },
    enigma: { 3: 9, 4: 7 },
    rubick: { 4: 10, 5: 8 },
    grimstroke: { 4: 9, 5: 10 },
    lion: { 4: 9, 5: 10 },
    crystal_maiden: { 4: 8, 5: 10 },
    lich: { 5: 10, 4: 8 },
    oracle: { 5: 10, 4: 8 },
    shadow_demon: { 4: 9, 5: 10 },
    disruptor: { 4: 9, 5: 10 },
    jakiro: { 4: 8, 5: 10 },
    witch_doctor: { 4: 8, 5: 10 },
    dazzle: { 5: 10, 4: 8 },
    warlock: { 5: 10, 4: 7 },
    treant: { 5: 10, 4: 7 }
};

const PAIR_PRIOR_GAMES = 20;
const PAIR_CONFIDENCE_GAMES = 25;

function clamp(value, min = 0, max = 100) {
    return Math.max(min, Math.min(max, value));
}

function getRoles(hero) {
    return Array.isArray(hero.roles) ? hero.roles : [];
}

function getHeroKey(hero) {
    const name = String(
        hero.name || hero.localized_name || ""
    ).toLowerCase();

    return name
        .replace(/^npc_dota_hero_/, "")
        .replace(/[^a-z0-9_]/g, "_");
}

function getHeroMetaScore(hero) {
    const pubPicks = Number(hero.pub_pick) || 0;
    const pubWins = Number(hero.pub_win) || 0;
    const proPicks = Number(hero.pro_pick) || 0;
    const proWins = Number(hero.pro_win) || 0;

    const pubRate = (pubWins + 50) / (pubPicks + 100);
    const proRate = (proWins + 15) / (proPicks + 30);

    const proWeight = Math.min(
        0.75,
        proPicks / (proPicks + 150)
    );

    const winRate = pubPicks > 0 || proPicks > 0
        ? pubRate * (1 - proWeight) + proRate * proWeight
        : 0.5;

    return clamp(50 + (winRate - 0.5) * 100);
}

function getPairKey(heroId, otherHeroId, unordered = false) {
    const first = Number(heroId);
    const second = Number(otherHeroId);

    if (unordered) {
        return first < second
            ? `${first}:${second}`
            : `${second}:${first}`;
    }

    return `${first}:${second}`;
}

function buildStatsMap(stats = [], unordered = false) {
    const map = new Map();

    for (const stat of Array.isArray(stats) ? stats : []) {
        if (!stat || !Number.isInteger(Number(stat.hero_id)) || !Number.isInteger(Number(stat.other_hero_id))) continue;
        const key = getPairKey(
            stat.hero_id,
            stat.other_hero_id,
            unordered
        );

        const games = Number(stat.games);
        const wins = Number(stat.wins);

        if (!Number.isFinite(games) || !Number.isFinite(wins) || games <= 0 || wins < 0 || wins > games) continue;

        map.set(key, {
            games,
            wins: Math.min(wins, games)
        });
    }

    return map;
}

function getPairImpact(stat, expected = 0.5) {
    if (!stat || stat.games <= 0) return 0;

    return clamp((stat.wins - stat.games * expected) / (stat.games + PAIR_PRIOR_GAMES + PAIR_CONFIDENCE_GAMES) * 100, -12, 12);
}

function getPairImpactScore(heroA, heroB, statsMap, unordered = false) {
    const key = getPairKey(
        heroA.id,
        heroB.id,
        unordered
    );

    const direct = statsMap.get(key);
    const a = getHeroMetaScore(heroA) / 100;
    const b = getHeroMetaScore(heroB) / 100;
    const expected = unordered ? (a + b) / 2 : 0.5 + (a - b) / 2;
    if (direct || unordered) return getPairImpact(direct, expected);
    const reverse = statsMap.get(getPairKey(heroB.id, heroA.id));
    return reverse ? -getPairImpact(reverse, 1 - expected) : 0;
}

function calculateMetaScore(picks) {
    if (!picks.length) return 50;

    const total = picks.reduce(
        (sum, hero) => sum + getHeroMetaScore(hero),
        0
    );

    return clamp(total / picks.length);
}

function calculateSynergyScore(picks, synergyStats) {
    if (picks.length < 2) return 50;

    let totalImpact = 0;
    let pairCount = 0;

    for (let i = 0; i < picks.length; i++) {
        for (let j = i + 1; j < picks.length; j++) {
            totalImpact += getPairImpactScore(
                picks[i],
                picks[j],
                synergyStats,
                true
            );

            pairCount++;
        }
    }

    return pairCount
        ? clamp(50 + totalImpact / pairCount)
        : 50;
}

function calculateCounterScore(picks, opponents, counterStats) {
    if (!picks.length || !opponents.length) return 50;

    let totalImpact = 0;
    let pairCount = 0;

    for (const hero of picks) {
        for (const opponent of opponents) {
            totalImpact += getPairImpactScore(
                hero,
                opponent,
                counterStats
            );

            pairCount++;
        }
    }

    return pairCount
        ? clamp(50 + totalImpact / pairCount)
        : 50;
}

function getPositionPreference(hero, position) {
    const key = getHeroKey(hero);
    const roles = getRoles(hero);

    if (hero.position_source === "curated" && Array.isArray(hero.positions) && hero.positions.length) {
        const custom = HERO_POSITION_PREFERENCES[key];
        return hero.positions.includes(position) ? (custom?.[position] ?? 9) : -4;
    }

    if (HARD_CARRY_HEROES.has(key) && position !== 1) {
        if (!(position === 2 && MID_LANE_CARRIES.has(key))) {
            return -8;
        }
    }

    if (
        position === 2 &&
        roles.includes("Carry") &&
        !MID_LANE_CARRIES.has(key)
    ) {
        return -8;
    }

    const custom = HERO_POSITION_PREFERENCES[key];

    if (custom) {
        return custom[position] ?? -8;
    }

    let score = 2;

    if (position === 1) {
        if (roles.includes("Carry")) score += 6;
        if (roles.includes("Escape")) score += 2;
        if (roles.includes("Support")) score -= 5;
    }

    if (position === 2) {
        if (roles.includes("Nuker")) score += 5;
        if (roles.includes("Escape")) score += 2;
        if (roles.includes("Support")) score -= 4;
        if (roles.includes("Carry")) score -= 5;
    }

    if (position === 3) {
        if (roles.includes("Durable")) score += 5;
        if (roles.includes("Initiator")) score += 5;
        if (roles.includes("Disabler")) score += 2;
        if (roles.includes("Carry")) score -= 2;
    }

    if (position === 4) {
        if (roles.includes("Support")) score += 5;
        if (roles.includes("Disabler")) score += 4;
        if (roles.includes("Initiator")) score += 2;
        if (roles.includes("Nuker")) score += 2;
        if (roles.includes("Carry")) score -= 5;
    }

    if (position === 5) {
        if (roles.includes("Support")) score += 6;
        if (roles.includes("Disabler")) score += 3;
        if (roles.includes("Nuker")) score += 1;
        if (roles.includes("Carry")) score -= 7;
    }

    return score;
}

function findBestAssignment(picks) {
    if (picks.length > 5) return { positions: [], score: 0 };
    if (!picks.length) {
        return {
            positions: [],
            score: 50
        };
    }

    const positions = [1, 2, 3, 4, 5];
    let bestAssignment = null;
    let bestScore = -Infinity;

    function search(index, usedPositions, current) {
        if (index >= picks.length) {
            let total = 0;

            for (const item of current) {
                const preference = getPositionPreference(
                    item.hero,
                    item.position
                );

                total += preference;

            }

            if (total > bestScore) {
                bestScore = total;
                bestAssignment = current.slice();
            }

            return;
        }

        const hero = picks[index];

        for (const position of positions) {
            if (usedPositions.has(position)) continue;

            usedPositions.add(position);

            current.push({
                hero,
                position,
                role: POSITION_NAMES[position]
            });

            search(index + 1, usedPositions, current);

            current.pop();
            usedPositions.delete(position);
        }
    }

    search(0, new Set(), []);

    const maximumPossible = picks.length * 12;

    return {
        positions: bestAssignment || [],
        score: clamp(
            maximumPossible > 0
                ? (bestScore / maximumPossible) * 100
                : 50
        )
    };
}

export function assignPositions(picks = []) {
    const assignment = findBestAssignment(picks);
    return formatPositions(assignment);
}

function formatPositions(assignment) {
    return assignment.positions.map(item => ({
        hero_id: item.hero.id,
        hero_name: item.hero.localized_name || item.hero.name,
        position: item.position,
        role: item.role,
        lane_bonus: 0
    })).sort((a, b) => a.position - b.position);
}

function calculateRoleBalance(picks) {
    if (!picks.length) return 50;

    const roleCounts = new Map();

    for (const hero of picks) {
        for (const role of new Set(getRoles(hero))) {
            if (!ROLE_PRIORITIES[role]) continue;

            roleCounts.set(
                role,
                (roleCounts.get(role) || 0) + 1
            );
        }
    }

    const importantRoles = Object.keys(ROLE_PRIORITIES);

    const totalWeight = importantRoles.reduce(
        (sum, role) => sum + ROLE_PRIORITIES[role],
        0
    );

    const coveredWeight = importantRoles.reduce(
        (sum, role) => {
            return sum + (
                roleCounts.has(role)
                    ? ROLE_PRIORITIES[role]
                    : 0
            );
        },
        0
    );

    const coverage = totalWeight > 0
        ? coveredWeight / totalWeight
        : 0;

    const duplicatePenalty = [...roleCounts.values()]
        .reduce((sum, count) => {
            return sum + Math.max(0, count - 2) * 3;
        }, 0);

    return clamp(coverage * 100 - duplicatePenalty);
}

const statsCache = new WeakMap();
const EMPTY_STATS = {};
function getStatsMaps(stats = {}) {
    if (!stats || typeof stats !== "object") stats = EMPTY_STATS;
    if (statsCache.has(stats)) return statsCache.get(stats);
    const maps = {
        synergies: buildStatsMap(stats.synergies, true),
        counters: buildStatsMap(stats.counters)
    };
    statsCache.set(stats, maps);
    return maps;
}

export function evaluateTeam(picks = [], opponents = [], stats = {}) {
    const maps = getStatsMaps(stats);

    const meta = calculateMetaScore(picks);

    const synergy = calculateSynergyScore(
        picks,
        maps.synergies
    );

    const counters = calculateCounterScore(
        picks,
        opponents,
        maps.counters
    );

    const roles = calculateRoleBalance(picks);
    const defense = evaluateDefense(picks, opponents);

    const assignment = findBestAssignment(picks);

    const positionScore = assignment.score;

    const score = clamp(
        meta * 0.20 +
        synergy * 0.20 +
        counters * 0.20 +
        roles * 0.10 +
        positionScore * 0.15 +
        defense.score * 0.15
    );

    return {
        score: Math.round(score),
        rawScore: score,
        meta: Math.round(meta),
        synergy: Math.round(synergy),
        counters: Math.round(counters),
        roles: Math.round(roles),
        defense: Math.round(defense.score),
        defenseDetails: defense,
        positionScore: Math.round(positionScore),
        positions: formatPositions(assignment)
    };
}

export function rankDraftCandidates({ heroes = [], playerPicks = [], playerBans = [], botPicks = [],
    botBans = [], action = "pick", stats = {}, limit = 3 } = {}) {
    if (!["pick", "ban"].includes(action)) return [];
    const target = action === "ban" ? playerPicks : botPicks;
    const opponents = action === "ban" ? botPicks : playerPicks;
    if (target.length >= 5) return [];
    const used = new Set([...playerPicks, ...playerBans, ...botPicks, ...botBans].map((h) => Number(h.id)));
    const baseline = evaluateTeam(target, opponents, stats);
    const metrics = ["meta", "synergy", "counters", "roles", "positionScore", "defense"];
    return heroes.filter((hero) => hero && Number.isInteger(Number(hero.id)) && !used.has(Number(hero.id)))
        .map((hero) => {
            const result = evaluateTeam([...target, hero], opponents, stats);
            const changes = metrics.map((key) => ({ key, delta: result[key] - baseline[key] }))
                .filter((item) => item.delta > 0).sort((a, b) => b.delta - a.delta).slice(0, 3);
            return { hero, score: result.rawScore, changes };
        })
        .sort((a, b) => b.score - a.score || Number(a.hero.id) - Number(b.hero.id))
        .slice(0, Math.max(0, limit));
}

export function chooseBotHero(options = {}) {
    const candidates = rankDraftCandidates({ ...options, limit: 12 });
    if (!candidates.length || options.action !== "pick" || (options.botPicks || []).length >= 4) {
        return candidates[0]?.hero || null;
    }
    // Compare a small shortlist of possible next picks to avoid filling a position too early.
    const picks = options.botPicks || [];
    const opponents = options.playerPicks || [];
    const planned = candidates.slice(0, 6).map((candidate) => {
        const nextScores = candidates.filter((next) => next.hero.id !== candidate.hero.id)
            .map((next) => evaluateTeam([...picks, candidate.hero, next.hero], opponents, options.stats).rawScore);
        const future = nextScores.length ? Math.max(...nextScores) : candidate.score;
        return { hero: candidate.hero, score: candidate.score * 0.75 + future * 0.25 };
    });
    planned.sort((a, b) => b.score - a.score || Number(a.hero.id) - Number(b.hero.id));
    return planned[0].hero;
}
