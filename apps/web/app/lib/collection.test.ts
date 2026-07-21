import "./test-setup";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { db } from "./db";
import { awardPoints } from "./rewards";

describe("awardPoints() — collect once-per-article guard", () => {
  beforeEach(async () => {
    await db.open();
    await db.rewardRules.bulkPut([
      {
        action: "collect",
        enabled: true,
        id: "rr_collect",
        limitType: "per-article",
        points: 2,
      },
    ]);
    await db.growthRules.bulkPut([
      { jp: "種", level: 1, name: "Seed", threshold: 0 },
      { jp: "芽", level: 2, name: "Sprout", threshold: 50 },
    ]);
  });

  afterEach(async () => {
    await db.delete();
  });

  test("first collect awards points", async () => {
    const result = await awardPoints("m_1", "collect", "s01");
    expect(result.points).toBe(2);
    expect(result.balance).toBe(2);
  });

  test("second collect for same article awards 0 points", async () => {
    await awardPoints("m_1", "collect", "s01");
    const result = await awardPoints("m_1", "collect", "s01");
    expect(result.points).toBe(0);
    expect(result.balance).toBe(2);
  });

  test("collect on different article awards points again", async () => {
    await awardPoints("m_1", "collect", "s01");
    const result = await awardPoints("m_1", "collect", "s02");
    expect(result.points).toBe(2);
    expect(result.balance).toBe(4);
  });
});
