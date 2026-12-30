import test from "node:test";
import assert from "node:assert/strict";
import { steamAccountId, formatGameTime } from "../api/matchProfiles.js";

test("converts Steam64 IDs without losing precision", () => {
    assert.equal(steamAccountId("76561197960265729"), "1");
    assert.equal(steamAccountId("76561198000000000"), "39734272");
    assert.equal(steamAccountId("invalid"), null);
    assert.equal(steamAccountId("76561197960265728"), null);
});

test("formats game and pre-game purchase times", () => {
    assert.equal(formatGameTime(-30), "−0:30");
    assert.equal(formatGameTime(605), "10:05");
    assert.equal(formatGameTime(null), "—");
});
