import test from "node:test";
import assert from "node:assert/strict";
import { evaluateTeam, chooseBotHero, assignPositions } from "./draftAI.js";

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
    assert.equal(evaluateTeam([support], [carry], stats).counters, 50);
});
