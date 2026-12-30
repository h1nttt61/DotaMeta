import test from "node:test";
import assert from "node:assert/strict";
import { buildMetaRows, buildPositionRows, buildProRows, heroMatchups, tierFor } from "./metaStats.js";

test("calculates rates within the selected bracket using all heroes", () => {
    const rows = buildMetaRows([{ id: 1, "2_pick": 60, "2_win": 36 }, { id: 2, "2_pick": 140, "2_win": 70 }], "2");
    assert.equal(rows[0].winRate, 60);
    assert.equal(rows[0].pickRate, 300);
    assert.equal(rows[0].tier, "S");
});

test("does not rank small or missing samples", () => {
    assert.equal(tierFor(29, 20).tier, "—");
    assert.equal(buildMetaRows([{ pub_pick: 40 }], "pub")[0].winRate, null);
    assert.equal(buildMetaRows([{ "8_pick": 0, "8_win": 0 }], "8")[0].pickRate, null);
});

test("compares complete days and excludes the current partial day", () => {
    const [row] = buildMetaRows([{ pub_pick: 700, pub_win: 350,
        pub_pick_trend: [100, 100, 100, 100, 100, 100, 100],
        pub_win_trend: [40, 40, 40, 55, 55, 55, 99] }], "pub");
    assert.equal(row.change, 15);
});

test("uses OpenDota turbo field names and pro bans", () => {
    assert.equal(buildMetaRows([{ turbo_picks: 50, turbo_wins: 25 }], "turbo")[0].winRate, 50);
    assert.equal(buildMetaRows([{ pro_pick: 50, pro_win: 25, pro_ban: 12 }], "pro")[0].bans, 12);
});

test("uses only the selected pro position sample", () => {
    const rows = buildPositionRows([{ id: 1 }, { id: 2 }], { position_stats: [
        { hero_id: 1, position: 2, games: 8, wins: 5 }, { hero_id: 2, position: 2, games: 2, wins: 1 },
        { hero_id: 1, position: 1, games: 12, wins: 6 }
    ] }, 2);
    assert.equal(rows[0].pickRate, 80);
    assert.equal(rows[0].winRate, 62.5);
});

test("uses the collected pro sample instead of empty upstream counters", () => {
    const [row] = buildProRows([{ id: 1, pro_pick: 0 }], {
        hero_stats: [{ hero_id: 1, games: 40, wins: 24, bans: 3 }], ban_matches: 10
    });
    assert.equal(row.games, 40);
    assert.equal(row.winRate, 60);
    assert.equal(row.bans, 3);
});

test("reads older pro snapshots without inventing bans", () => {
    const [row] = buildProRows([{ id: 1 }], { counters: Array.from({ length: 5 }, (_, i) =>
        ({ hero_id: 1, other_hero_id: i + 2, games: 40, wins: 20 })) });
    assert.equal(row.games, 40);
    assert.equal(row.winRate, 50);
    assert.equal(row.bans, null);
});

test("ranks directional matchups and ignores small samples", () => {
    const result = heroMatchups(1, [
        { hero_id: 1, other_hero_id: 2, games: 20, wins: 14 },
        { hero_id: 1, other_hero_id: 3, games: 20, wins: 6 },
        { hero_id: 1, other_hero_id: 4, games: 2, wins: 2 },
        { hero_id: 2, other_hero_id: 1, games: 20, wins: 6 }
    ]);
    assert.equal(result.favorable[0].other_hero_id, 2);
    assert.equal(result.difficult[0].other_hero_id, 3);
    assert.equal(result.favorable.length, 2);
});
