import "./test-setup";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { db } from "./db";
import { awardPoints, balanceFromLedger, levelFor } from "./rewards";

describe("levelFor()", () => {
  const rules = [
    { jp: "種", level: 1, name: "Seed", threshold: 0 },
    { jp: "芽", level: 2, name: "Sprout", threshold: 50 },
    { jp: "花", level: 3, name: "Bloom", threshold: 150 },
    { jp: "結実", level: 4, name: "Fully grown", threshold: 300 },
  ];

  test("returns level 1 for 0 nutrients", () => {
    expect(levelFor(0, rules)).toBe(1);
  });

  test("returns level 2 for 50 nutrients", () => {
    expect(levelFor(50, rules)).toBe(2);
  });

  test("returns level 2 for 87 nutrients", () => {
    expect(levelFor(87, rules)).toBe(2);
  });

  test("returns level 3 for 150 nutrients", () => {
    expect(levelFor(150, rules)).toBe(3);
  });

  test("returns level 4 for 300+ nutrients", () => {
    expect(levelFor(350, rules)).toBe(4);
  });

  test("returns level 1 for negative nutrients", () => {
    expect(levelFor(-5, rules)).toBe(1);
  });
});

describe("balanceFromLedger()", () => {
  test("returns 0 for empty ledger", () => {
    expect(balanceFromLedger([])).toBe(0);
  });

  test("returns balanceAfter of the latest entry", () => {
    const entries = [
      {
        amount: 10,
        balanceAfter: 10,
        createdAt: "2026-05-01T00:00:00Z",
        memberId: "m1",
        reason: "read",
      },
      {
        amount: 5,
        balanceAfter: 15,
        createdAt: "2026-05-02T00:00:00Z",
        memberId: "m1",
        reason: "check-in",
      },
    ];
    expect(balanceFromLedger(entries)).toBe(15);
  });

  test("handles out-of-order entries", () => {
    const entries = [
      {
        amount: 5,
        balanceAfter: 25,
        createdAt: "2026-05-03T00:00:00Z",
        memberId: "m1",
        reason: "check-in",
      },
      {
        amount: 10,
        balanceAfter: 20,
        createdAt: "2026-05-02T00:00:00Z",
        memberId: "m1",
        reason: "read",
      },
    ];
    expect(balanceFromLedger(entries)).toBe(25);
  });
});

describe("awardPoints() — reads rewardRules live", () => {
  beforeEach(async () => {
    await db.open();
    await db.growthRules.bulkPut([
      { jp: "種", level: 1, name: "Seed", threshold: 0 },
      { jp: "芽", level: 2, name: "Sprout", threshold: 50 },
    ]);
  });

  afterEach(async () => {
    await db.delete();
  });

  test("disabled rule awards 0 points and writes no ledger entry", async () => {
    await db.rewardRules.put({
      action: "collect",
      enabled: false,
      id: "rr_collect",
      limitType: "per-article",
      points: 2,
    });
    const result = await awardPoints("m_1", "collect", "s01");
    expect(result.points).toBe(0);
    expect(result.balance).toBe(0);
    const ledger = await db.pointLedger
      .where("memberId")
      .equals("m_1")
      .toArray();
    expect(ledger.length).toBe(0);
  });

  test("re-enabling a previously-disabled rule lets the next call award", async () => {
    await db.rewardRules.put({
      action: "collect",
      enabled: false,
      id: "rr_collect",
      limitType: "per-article",
      points: 2,
    });
    await awardPoints("m_1", "collect", "s01");

    await db.rewardRules.put({
      action: "collect",
      enabled: true,
      id: "rr_collect",
      limitType: "per-article",
      points: 2,
    });
    const result = await awardPoints("m_1", "collect", "s02");
    expect(result.points).toBe(2);
    expect(result.balance).toBe(2);
  });

  test("changing rule.points reflects on next award", async () => {
    await db.rewardRules.put({
      action: "read_complete",
      enabled: true,
      id: "rr_read",
      limitType: "per-article",
      points: 10,
    });
    const first = await awardPoints("m_1", "read_complete", "s01");
    expect(first.points).toBe(10);

    await db.rewardRules.put({
      action: "read_complete",
      enabled: true,
      id: "rr_read",
      limitType: "per-article",
      points: 25,
    });
    const second = await awardPoints("m_1", "read_complete", "s02");
    expect(second.points).toBe(25);
    expect(second.balance).toBe(35);
  });

  test("missing rule (action not configured) awards 0 points", async () => {
    const result = await awardPoints("m_1", "ghost_action");
    expect(result.points).toBe(0);
    expect(result.balance).toBe(0);
  });
});

describe("awardPoints() — per-article limit type", () => {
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

describe("awardPoints() — per-day limit type", () => {
  beforeEach(async () => {
    await db.open();
    await db.rewardRules.put({
      action: "daily_check_in",
      enabled: true,
      id: "rr_checkin",
      limitType: "per-day",
      points: 5,
    });
    await db.growthRules.bulkPut([
      { jp: "種", level: 1, name: "Seed", threshold: 0 },
    ]);
  });

  afterEach(async () => {
    await db.delete();
  });

  test("first check-in today awards points", async () => {
    const result = await awardPoints("m_1", "daily_check_in");
    expect(result.points).toBe(5);
    expect(result.balance).toBe(5);
  });

  test("second check-in today awards 0 points", async () => {
    await awardPoints("m_1", "daily_check_in");
    const result = await awardPoints("m_1", "daily_check_in");
    expect(result.points).toBe(0);
    expect(result.balance).toBe(5);
  });

  test("check-in dated yesterday does not block today", async () => {
    const yesterday = new Date(Date.now() - 86_400_000).toISOString();
    await db.behaviorLogs.add({
      action: "daily_check_in",
      createdAt: yesterday,
      memberId: "m_1",
    });
    const result = await awardPoints("m_1", "daily_check_in");
    expect(result.points).toBe(5);
    expect(result.balance).toBe(5);
  });

  test("per-day guard is scoped to action — other actions are unaffected", async () => {
    await db.rewardRules.put({
      action: "other_daily",
      enabled: true,
      id: "rr_other",
      limitType: "per-day",
      points: 1,
    });
    await awardPoints("m_1", "daily_check_in");
    const result = await awardPoints("m_1", "other_daily");
    expect(result.points).toBe(1);
    expect(result.balance).toBe(6);
  });
});

describe("awardPoints() — total limit type", () => {
  beforeEach(async () => {
    await db.open();
    await db.rewardRules.put({
      action: "signup_bonus",
      enabled: true,
      id: "rr_signup_bonus",
      limitType: "total",
      points: 50,
    });
    await db.growthRules.bulkPut([
      { jp: "種", level: 1, name: "Seed", threshold: 0 },
      { jp: "芽", level: 2, name: "Sprout", threshold: 50 },
    ]);
  });

  afterEach(async () => {
    await db.delete();
  });

  test("first call awards points", async () => {
    const result = await awardPoints("m_1", "signup_bonus");
    expect(result.points).toBe(50);
    expect(result.balance).toBe(50);
  });

  test("any subsequent call awards 0 points", async () => {
    await awardPoints("m_1", "signup_bonus");
    const result = await awardPoints("m_1", "signup_bonus");
    expect(result.points).toBe(0);
    expect(result.balance).toBe(50);
  });

  test("total guard is scoped per member", async () => {
    await awardPoints("m_1", "signup_bonus");
    const result = await awardPoints("m_2", "signup_bonus");
    expect(result.points).toBe(50);
    expect(result.balance).toBe(50);
  });
});

describe("awardPoints() — multi-collectible growth (issue #67)", () => {
  beforeEach(async () => {
    await db.open();
    await db.rewardRules.put({
      action: "read_complete",
      enabled: true,
      id: "rr_read",
      limitType: "per-article",
      points: 10,
    });
    await db.growthRules.bulkPut([
      { jp: "種", level: 1, name: "Seed", threshold: 0 },
      { jp: "芽", level: 2, name: "Sprout", threshold: 50 },
      { jp: "花", level: 3, name: "Bloom", threshold: 150 },
      { jp: "結実", level: 4, name: "Fully grown", threshold: 300 },
    ]);
    await db.growthConfig.put({ id: "default", maxItemsPerMember: 3 });
  });

  afterEach(async () => {
    await db.delete();
  });

  test("first reward spawns Plant 01 with sequence 1", async () => {
    await awardPoints("m_1", "read_complete", "s01");
    const items = await db.growthItems
      .where("memberId")
      .equals("m_1")
      .toArray();
    expect(items).toHaveLength(1);
    expect(items[0].sequence).toBe(1);
    expect(items[0].nutrients).toBe(10);
    expect(items[0].completedAt).toBeUndefined();
    expect(items[0].createdAt).toBeTruthy();
  });

  test("subsequent rewards top up the active item until it completes", async () => {
    // Big award rule: 200 per call, max threshold = 300.
    await db.rewardRules.put({
      action: "big_action",
      enabled: true,
      id: "rr_big",
      limitType: "per-article",
      points: 200,
    });
    await awardPoints("m_1", "big_action", "a1");
    const after1 = await db.growthItems
      .where("memberId")
      .equals("m_1")
      .toArray();
    expect(after1).toHaveLength(1);
    expect(after1[0].nutrients).toBe(200);
    expect(after1[0].completedAt).toBeUndefined();

    await awardPoints("m_1", "big_action", "a2");
    const items = await db.growthItems
      .where("memberId")
      .equals("m_1")
      .toArray();
    items.sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));
    expect(items).toHaveLength(2);
    expect(items[0].nutrients).toBe(300);
    expect(items[0].completedAt).toBeTruthy();
    expect(items[0].level).toBe(4);
    expect(items[1].sequence).toBe(2);
    expect(items[1].nutrients).toBe(100);
    expect(items[1].completedAt).toBeUndefined();
  });

  test("respects the configured cap and stops creating items at the limit", async () => {
    await db.growthConfig.put({ id: "default", maxItemsPerMember: 2 });
    await db.rewardRules.put({
      action: "huge_action",
      enabled: true,
      id: "rr_huge",
      limitType: "per-article",
      points: 350,
    });
    await awardPoints("m_1", "huge_action", "a1");
    await awardPoints("m_1", "huge_action", "a2");

    let items = await db.growthItems.where("memberId").equals("m_1").toArray();
    items.sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));
    expect(items).toHaveLength(2);
    expect(items[0].nutrients).toBe(300);
    expect(items[0].completedAt).toBeTruthy();
    expect(items[1].nutrients).toBe(300);
    expect(items[1].completedAt).toBeTruthy();

    // A third award attempt at the cap must not spawn a Plant 03.
    await awardPoints("m_1", "huge_action", "a3");
    items = await db.growthItems.where("memberId").equals("m_1").toArray();
    expect(items).toHaveLength(2);
    // Ledger still records each award even when growth is capped.
    const ledger = await db.pointLedger
      .where("memberId")
      .equals("m_1")
      .toArray();
    expect(ledger.length).toBe(3);
  });

  test("disabled rule awards 0 points and does not create a growth item", async () => {
    await db.rewardRules.put({
      action: "off_action",
      enabled: false,
      id: "rr_off",
      limitType: "per-article",
      points: 5,
    });
    await awardPoints("m_1", "off_action", "s01");
    const items = await db.growthItems
      .where("memberId")
      .equals("m_1")
      .toArray();
    expect(items).toHaveLength(0);
  });

  test("re-awarding the same article (per-article guard) does not double-allocate", async () => {
    await awardPoints("m_1", "read_complete", "s01");
    await awardPoints("m_1", "read_complete", "s01");
    const items = await db.growthItems
      .where("memberId")
      .equals("m_1")
      .toArray();
    expect(items).toHaveLength(1);
    expect(items[0].nutrients).toBe(10);
  });
});
