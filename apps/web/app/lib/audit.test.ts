import "./test-setup";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { adjustPoints, currentBalance, softDeleteMember } from "./audit";
import { db } from "./db";

const MEMBER_ID = "m_test";
const ADMIN_ID = "admin_admin_01";

const REASON_REQUIRED = /Reason is required/;
const NON_ZERO = /non-zero/;
const NOT_FOUND = /not found/;

async function seedMember() {
  await db.members.put({
    email: "test@example.com",
    id: MEMBER_ID,
    joined: "Joined Jan 2026",
    name: "Test Member",
  });
  await db.growthRules.bulkPut([
    { jp: "種", level: 1, name: "Seed", threshold: 0 },
    { jp: "芽", level: 2, name: "Sprout", threshold: 50 },
    { jp: "花", level: 3, name: "Bloom", threshold: 150 },
  ]);
}

describe("currentBalance()", () => {
  beforeEach(async () => {
    await db.open();
    await seedMember();
  });

  afterEach(async () => {
    await db.delete();
  });

  test("returns 0 for a fresh member", async () => {
    expect(await currentBalance(MEMBER_ID)).toBe(0);
  });

  test("returns the latest balanceAfter from the ledger", async () => {
    await db.pointLedger.add({
      amount: 10,
      balanceAfter: 10,
      createdAt: "2026-05-01T00:00:00Z",
      memberId: MEMBER_ID,
      reason: "read",
    });
    await db.pointLedger.add({
      amount: 5,
      balanceAfter: 15,
      createdAt: "2026-05-02T00:00:00Z",
      memberId: MEMBER_ID,
      reason: "check_in",
    });
    expect(await currentBalance(MEMBER_ID)).toBe(15);
  });
});

describe("adjustPoints()", () => {
  beforeEach(async () => {
    await db.open();
    await seedMember();
  });

  afterEach(async () => {
    await db.delete();
  });

  test("adds points and writes paired ledger + audit rows", async () => {
    const result = await adjustPoints({
      adminId: ADMIN_ID,
      amount: 25,
      memberId: MEMBER_ID,
      reason: "CS goodwill",
    });

    expect(result.balanceBefore).toBe(0);
    expect(result.balanceAfter).toBe(25);
    expect(result.level).toBe(1);

    const ledger = await db.pointLedger.toArray();
    expect(ledger).toHaveLength(1);
    expect(ledger[0]).toMatchObject({
      amount: 25,
      balanceAfter: 25,
      memberId: MEMBER_ID,
      reason: "CS goodwill",
    });

    const audit = await db.auditLog.toArray();
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({
      action: "point_adjust",
      adminId: ADMIN_ID,
      amount: 25,
      balanceAfter: 25,
      balanceBefore: 0,
      memberId: MEMBER_ID,
      reason: "CS goodwill",
    });
  });

  test("supports negative amounts (deduction) without shrinking growth", async () => {
    await adjustPoints({
      adminId: ADMIN_ID,
      amount: 60,
      memberId: MEMBER_ID,
      reason: "Initial credit",
    });

    const result = await adjustPoints({
      adminId: ADMIN_ID,
      amount: -20,
      memberId: MEMBER_ID,
      reason: "Reversal",
    });

    expect(result.balanceBefore).toBe(60);
    expect(result.balanceAfter).toBe(40);
    expect(result.level).toBe(1);

    const audit = await db.auditLog.toArray();
    expect(audit).toHaveLength(2);
    expect(audit[1]).toMatchObject({
      amount: -20,
      balanceAfter: 40,
      balanceBefore: 60,
      reason: "Reversal",
    });

    // Per the issue #67 product decision, negative admin adjustments are
    // ledger/audit only and never shrink the growth-item collection.
    const growth = await db.growthItems
      .where("memberId")
      .equals(MEMBER_ID)
      .first();
    expect(growth?.nutrients).toBe(60);
    expect(growth?.level).toBe(2);
  });

  test("crossing a threshold updates the active growth item level", async () => {
    const result = await adjustPoints({
      adminId: ADMIN_ID,
      amount: 75,
      memberId: MEMBER_ID,
      reason: "Goodwill bonus",
    });
    expect(result.level).toBe(2);
    const growth = await db.growthItems
      .where("memberId")
      .equals(MEMBER_ID)
      .first();
    expect(growth?.level).toBe(2);
    expect(growth?.nutrients).toBe(75);
    expect(growth?.sequence).toBe(1);
  });

  test("zero-amount adjustments are rejected (growth untouched)", async () => {
    await expect(
      adjustPoints({
        adminId: ADMIN_ID,
        amount: 0,
        memberId: MEMBER_ID,
        reason: "noop",
      })
    ).rejects.toThrow(NON_ZERO);
    expect(await db.growthItems.count()).toBe(0);
  });

  test("rejects empty reason", async () => {
    await expect(
      adjustPoints({
        adminId: ADMIN_ID,
        amount: 10,
        memberId: MEMBER_ID,
        reason: "   ",
      })
    ).rejects.toThrow(REASON_REQUIRED);

    expect(await db.pointLedger.count()).toBe(0);
    expect(await db.auditLog.count()).toBe(0);
  });

  test("rejects zero or non-finite amount", async () => {
    await expect(
      adjustPoints({
        adminId: ADMIN_ID,
        amount: 0,
        memberId: MEMBER_ID,
        reason: "noop",
      })
    ).rejects.toThrow(NON_ZERO);

    await expect(
      adjustPoints({
        adminId: ADMIN_ID,
        amount: Number.NaN,
        memberId: MEMBER_ID,
        reason: "bad",
      })
    ).rejects.toThrow(NON_ZERO);
  });
});

describe("softDeleteMember()", () => {
  beforeEach(async () => {
    await db.open();
    await seedMember();
  });

  afterEach(async () => {
    await db.delete();
  });

  test("stamps deletedAt and writes an audit entry", async () => {
    const before = await db.members.get(MEMBER_ID);
    expect(before?.deletedAt).toBeUndefined();

    const { deletedAt } = await softDeleteMember({
      adminId: ADMIN_ID,
      memberId: MEMBER_ID,
      reason: "GDPR request #145",
    });

    expect(typeof deletedAt).toBe("string");
    const after = await db.members.get(MEMBER_ID);
    expect(after?.deletedAt).toBe(deletedAt);

    const audit = await db.auditLog
      .where("memberId")
      .equals(MEMBER_ID)
      .toArray();
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({
      action: "member_delete",
      adminId: ADMIN_ID,
      reason: "GDPR request #145",
    });
    expect(audit[0]?.amount).toBeUndefined();
  });

  test("rejects empty reason", async () => {
    await expect(
      softDeleteMember({
        adminId: ADMIN_ID,
        memberId: MEMBER_ID,
        reason: "",
      })
    ).rejects.toThrow(REASON_REQUIRED);
  });

  test("rejects unknown member", async () => {
    await expect(
      softDeleteMember({
        adminId: ADMIN_ID,
        memberId: "m_does_not_exist",
        reason: "ghost",
      })
    ).rejects.toThrow(NOT_FOUND);
  });
});
