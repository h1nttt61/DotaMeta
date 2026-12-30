const TRAITS = {
    save: "oracle dazzle abaddon omniknight shadow_demon winter_wyvern",
    dispel: "oracle abaddon legion_commander omniknight",
    frontline: "centaur axe tidehunter bristleback mars underlord primal_beast dragon_knight chaos_knight sven",
    catch: "lion shadow_shaman bane doom batrider beastmaster legion_commander axe centaur clockwerk",
    waveclear: "leshrac death_prophet sven tidehunter underlord jakiro sand_king ember_spirit",
    physical: "antimage phantom_assassin drow_ranger luna terrorblade slark sven juggernaut",
    magic: "leshrac lina zeus storm_spirit lion skywrath_mage death_prophet",
    healing: "dazzle oracle omniknight abaddon necrolyte huskar alchemist",
    antiheal: "ancient_apparition",
    mobility: "puck storm_spirit ember_spirit queenofpain antimage weaver slark",
    illusions: "phantom_lancer naga_siren terrorblade chaos_knight medusa",
    disable: "lion shadow_shaman bane doom batrider beastmaster legion_commander axe centaur clockwerk"
};
const lists = Object.fromEntries(Object.entries(TRAITS).map(([key, names]) => [key, new Set(names.split(" "))]));
const cache = new WeakMap();

export function heroTraits(hero) {
    if (!hero || typeof hero !== "object") return new Set();
    if (cache.has(hero)) return cache.get(hero);
    const key = String(hero.name || "").toLowerCase().replace(/^npc_dota_hero_/, "");
    const roles = new Set(Array.isArray(hero.roles) ? hero.roles : []);
    const traits = new Set(Object.entries(lists).filter(([, names]) => names.has(key)).map(([trait]) => trait));
    if (roles.has("Durable")) traits.add("frontline");
    if (roles.has("Disabler")) traits.add("catch");
    if (roles.has("Carry")) traits.add("physical");
    if (roles.has("Nuker")) traits.add("magic");
    cache.set(hero, traits);
    return traits;
}

const NEEDS = [
    ["frontline", 1, "Фронтлайн"], ["catch", 2, "Контроль"], ["save", 1, "Спасение союзника"],
    ["waveclear", 2, "Зачистка волн"], ["physical", 1, "Физический урон"], ["magic", 1, "Магический урон"]
];
const RESPONSES = [
    ["mobility", ["catch"], "Подвижные враги"], ["healing", ["antiheal"], "Лечение врага"],
    ["illusions", ["waveclear"], "Иллюзии врага"], ["disable", ["dispel", "save"], "Контроль врага"]
];

export function evaluateDefense(picks = [], opponents = []) {
    const count = (trait, heroes) => heroes.filter((hero) => heroTraits(hero).has(trait)).length;
    const coverage = NEEDS.map(([trait, target, label]) => ({ trait, label, count: count(trait, picks), target }));
    const threats = RESPONSES.filter(([trait]) => count(trait, opponents) > 0).map(([trait, answers, label]) => ({
        trait, label, covered: answers.some((answer) => count(answer, picks) > 0)
    }));
    const ratio = coverage.reduce((sum, item) => sum + Math.min(item.count / item.target, 1), 0) / coverage.length;
    const response = threats.length ? (threats.filter((t) => t.covered).length / threats.length - 0.5) * 16 : 0;
    const score = picks.length ? Math.max(0, Math.min(100, 50 + (ratio - 0.5) * 50 + response)) : 50;
    return { score, coverage, threats, missing: coverage.filter((c) => c.count < c.target).map((c) => c.label) };
}
