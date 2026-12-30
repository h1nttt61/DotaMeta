import test from "node:test";
import assert from "node:assert/strict";
import { evaluateTeam, chooseBotHero, assignPositions, rankDraftCandidates } from "./draftAI.js";
import { evaluateDefense } from "./draftDefense.js";

const carry = { id: 1, name: "npc_dota_hero_antimage", roles: ["Carry"], pub_pick: 100, pub_win: 55 };
const support = { id: 2, name: "npc_dota_hero_lion", roles: ["Support", "Disabler"], pub_pick: 100, pub_win: 50 };

test("assigns distinct positions and evaluates finite scores", () => {
    const positions = assignPositions([carry, support]);
    assert.equal(new Set(positions.map(p => p.position)).size, 2);
    assert.ok(Number.isFinite(evaluateTeam([carry, support]).score));
});

test("bot never picks a banned or selected hero", () => {
    assert.equal(chooseBotHero({ heroes: [carry, support], playerBans: [carry], action: "pick" }).id, 2);
    assert.equal(chooseBotHero({ heroes: [carry], botPicks: [carry], action: "pick" }), null);
});

test("uses directional counter data", () => {
    const stats = { counters: [{ hero_id: 1, other_hero_id: 2, games: 40, wins: 35 }] };
    assert.ok(evaluateTeam([carry], [support], stats).counters > 50);
    assert.ok(evaluateTeam([support], [carry], stats).counters < 50);
});

test("defensive coverage responds to enemy mobility and disables", () => {
    const oracle = { id: 3, name: "npc_dota_hero_oracle", roles: ["Support"] };
    const puck = { id: 4, name: "npc_dota_hero_puck", roles: ["Escape"] };
    const empty = evaluateDefense([carry], [support, puck]);
    const covered = evaluateDefense([support, oracle], [support, puck]);
    assert.ok(covered.score > empty.score);
    assert.ok(covered.threats.every((t) => t.covered));
});

test("small and malformed samples cannot dominate a matchup", () => {
    const small = { counters: [{ hero_id: 1, other_hero_id: 2, games: 1, wins: 1 }] };
    const invalid = { counters: [{ hero_id: 1, other_hero_id: 2, games: 2, wins: 99 }] };
    assert.ok(evaluateTeam([carry], [support], small).counters <= 52);
    assert.equal(evaluateTeam([carry], [support], invalid).counters, 50);
});

test("ban rankings target the opposing lineup and exclude unavailable heroes", () => {
    const ranked = rankDraftCandidates({ heroes: [carry, support], playerBans: [support], action: "ban" });
    assert.equal(ranked.length, 1);
    assert.equal(ranked[0].hero.id, carry.id);
    assert.equal(chooseBotHero({ heroes: [carry], botPicks: [carry], action: "pick" }), null);
});

test("lookahead respects bans and handles a full team", () => {
    const oracle = { id: 3, name: "npc_dota_hero_oracle", roles: ["Support"] };
    const choice = chooseBotHero({ heroes: [carry, support, oracle], botBans: [oracle], action: "pick" });
    assert.ok([carry.id, support.id].includes(choice.id));
    assert.equal(chooseBotHero({ heroes: [oracle], botPicks: [1, 2, 3, 4, 5].map(id => ({ id })), action: "pick" }), null);
    assert.equal(chooseBotHero(), null);
});

test("unknown matchup data remains neutral", () => {
    assert.equal(evaluateTeam([carry], [support], null).counters, 50);
    assert.equal(evaluateTeam([carry], [support], { counters: [null, { hero_id: 1, other_hero_id: 2, games: Infinity, wins: 1 }] }).counters, 50);
});
