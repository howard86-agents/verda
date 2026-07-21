import { describe, expect, test } from "bun:test";
import type {
  Article,
  GrowthItem,
  GrowthRule,
  Member,
  MemberBadge,
} from "./db";
import {
  composePublicReaderProfile,
  pickActiveGrowthItem,
  READER_KINDS,
} from "./reader-profile";

const RULES: GrowthRule[] = [
  { jp: "種", level: 1, name: "Seed", threshold: 0 },
  { jp: "芽", level: 2, name: "Sprout", threshold: 50 },
  { jp: "花", level: 3, name: "Bloom", threshold: 150 },
  { jp: "結実", level: 4, name: "Fully grown", threshold: 300 },
];

function memberFixture(overrides: Partial<Member> = {}): Member {
  return {
    email: "hana.w@example.com",
    id: "m_5102",
    joined: "Joined April 2024",
    name: "Hana Watanabe",
    ...overrides,
  };
}

function growthFixture(overrides: Partial<GrowthItem> = {}): GrowthItem {
  return {
    createdAt: "2025-05-01T00:00:00.000Z",
    level: 2,
    memberId: "m_5102",
    nutrients: 60,
    sequence: 1,
    ...overrides,
  };
}

function articleFixture(overrides: Partial<Article> = {}): Article {
  return {
    author: "",
    cat: "",
    date: "6d",
    id: "r04",
    imagePrompt: "",
    imageSeed: 504,
    img: "linear-gradient(135deg, #f1dec0, #a07a3a)",
    jp: "",
    kind: "submission",
    read: 0,
    slug: "small-bento-long-train",
    status: "published",
    submittedBy: "m_5102",
    sum: "",
    tag: "reader",
    title: "A small bento on a long train",
    ...overrides,
  };
}

describe("READER_KINDS", () => {
  test("matches the SOCIAL kinds shipped from @verda/data", () => {
    expect(READER_KINDS.has("submission")).toBe(true);
    expect(READER_KINDS.has("repost")).toBe(true);
    expect(READER_KINDS.has("remix")).toBe(true);
    expect(READER_KINDS.has("brand")).toBe(false);
  });
});

describe("pickActiveGrowthItem()", () => {
  test("returns undefined when the member has no growth items", () => {
    expect(pickActiveGrowthItem([])).toBeUndefined();
  });

  test("returns the only item when the member has one plant", () => {
    const item = growthFixture();
    expect(pickActiveGrowthItem([item])).toEqual(item);
  });

  test("returns the newest non-completed item by sequence", () => {
    const oldDone = growthFixture({
      completedAt: "2025-04-01T00:00:00.000Z",
      sequence: 1,
    });
    const newActive = growthFixture({ sequence: 2 });
    expect(pickActiveGrowthItem([oldDone, newActive])).toBe(newActive);
  });

  test("falls back to the newest item when every plant is completed", () => {
    const first = growthFixture({
      completedAt: "2025-04-01T00:00:00.000Z",
      sequence: 1,
    });
    const second = growthFixture({
      completedAt: "2025-04-15T00:00:00.000Z",
      sequence: 2,
    });
    expect(pickActiveGrowthItem([first, second])).toBe(second);
  });
});

describe("composePublicReaderProfile() — privacy contract (issue #103)", () => {
  test("returns null when the member does not exist", () => {
    const profile = composePublicReaderProfile({
      articles: [],
      growthItems: [],
      growthRules: RULES,
      member: undefined,
    });
    expect(profile).toBeNull();
  });

  test("returns null when the member is soft-deleted", () => {
    const profile = composePublicReaderProfile({
      articles: [articleFixture()],
      growthItems: [growthFixture()],
      growthRules: RULES,
      member: memberFixture({ deletedAt: "2025-05-10T00:00:00.000Z" }),
    });
    expect(profile).toBeNull();
  });

  test("never exposes email through the public payload type", () => {
    const profile = composePublicReaderProfile({
      articles: [articleFixture()],
      growthItems: [growthFixture()],
      growthRules: RULES,
      member: memberFixture({ email: "secret@example.com" }),
    });
    expect(profile).not.toBeNull();
    if (!profile) {
      return;
    }
    // The runtime check: the email value is not embedded anywhere in
    // the JSON-serialisable payload, even via accidental dumb spreads.
    expect(JSON.stringify(profile)).not.toContain("secret@example.com");
    // And the type-level surface keeps email out of `member`.
    expect(Object.keys(profile.member).sort()).toEqual(
      ["id", "joined", "name"].sort()
    );
  });

  test("never exposes nutrient counts through the public payload type", () => {
    const profile = composePublicReaderProfile({
      articles: [articleFixture()],
      growthItems: [growthFixture({ nutrients: 87 })],
      growthRules: RULES,
      member: memberFixture(),
    });
    expect(profile).not.toBeNull();
    if (!profile) {
      return;
    }
    expect(JSON.stringify(profile)).not.toContain('"nutrients"');
    expect(profile.growth?.level).toBe(2);
    // Plant name + JP label render but the raw nutrient count never does.
    expect(profile.growth?.name).toBe("Sprout");
  });
});

describe("composePublicReaderProfile() — composition", () => {
  test("includes display name and join date from the member row", () => {
    const profile = composePublicReaderProfile({
      articles: [],
      growthItems: [],
      growthRules: RULES,
      member: memberFixture({
        joined: "Joined May 2024",
        name: "Renji Park",
      }),
    });
    expect(profile?.member.name).toBe("Renji Park");
    expect(profile?.member.joined).toBe("Joined May 2024");
  });

  test("returns growth=null when the member has no growth item yet", () => {
    const profile = composePublicReaderProfile({
      articles: [],
      growthItems: [],
      growthRules: RULES,
      member: memberFixture(),
    });
    expect(profile?.growth).toBeNull();
  });

  test("returns the active growth item summary when present", () => {
    const profile = composePublicReaderProfile({
      articles: [],
      growthItems: [
        growthFixture({ level: 1, nutrients: 25, sequence: 1 }),
        growthFixture({ level: 3, nutrients: 5, sequence: 2 }),
      ],
      growthRules: RULES,
      member: memberFixture(),
    });
    expect(profile?.growth?.level).toBe(3);
    expect(profile?.growth?.name).toBe("Bloom");
    expect(profile?.growth?.jp).toBe("花");
  });

  test("falls back to the Seed plant when no rule matches the level", () => {
    const profile = composePublicReaderProfile({
      articles: [],
      growthItems: [growthFixture({ level: 99 })],
      growthRules: RULES,
      member: memberFixture(),
    });
    expect(profile?.growth?.name).toBe("Seed");
    expect(profile?.growth?.jp).toBe("種");
  });

  test("only shows reader-kind submissions submitted by this member", () => {
    const profile = composePublicReaderProfile({
      articles: [
        articleFixture({
          id: "r04",
          kind: "submission",
          submittedBy: "m_5102",
        }),
        articleFixture({
          id: "r02",
          kind: "repost",
          submittedBy: "m_5102",
        }),
        // Brand stories never appear on a reader profile, even if
        // `submittedBy` somehow points at the member.
        articleFixture({ id: "s01", kind: "brand", submittedBy: "m_5102" }),
        // Items submitted by *other* members must never leak through.
        articleFixture({
          id: "r99",
          kind: "submission",
          submittedBy: "m_8201",
        }),
      ],
      growthItems: [],
      growthRules: RULES,
      member: memberFixture(),
    });
    expect(profile?.submissions.map((s) => s.id).sort()).toEqual(
      ["r02", "r04"].sort()
    );
  });

  test("filters out unpublished or pending submissions", () => {
    const profile = composePublicReaderProfile({
      articles: [
        articleFixture({ id: "r04", status: "published" }),
        articleFixture({ id: "r05", status: "pending" }),
        articleFixture({ id: "r06", status: undefined }),
      ],
      growthItems: [],
      growthRules: RULES,
      member: memberFixture(),
    });
    expect(profile?.submissions.map((s) => s.id)).toEqual(["r04"]);
  });

  test("orders submissions newest-first by date string", () => {
    // Reader items use short relative-day strings (`2d`, `5d`, `9d`)
    // and the listing handler sorts them by `b.date.localeCompare(a.date)`,
    // i.e. descending lex compare. The composer matches that ordering
    // so the profile and the public listing stay consistent.
    const profile = composePublicReaderProfile({
      articles: [
        articleFixture({ date: "2d", id: "r04" }),
        articleFixture({ date: "9d", id: "r05" }),
        articleFixture({ date: "5d", id: "r06" }),
      ],
      growthItems: [],
      growthRules: RULES,
      member: memberFixture(),
    });
    expect(profile?.submissions.map((s) => s.id)).toEqual([
      "r05",
      "r06",
      "r04",
    ]);
  });

  test("submission entries carry slug for /readers/[slug] linking", () => {
    const profile = composePublicReaderProfile({
      articles: [articleFixture({ id: "r04", slug: "small-bento-long-train" })],
      growthItems: [],
      growthRules: RULES,
      member: memberFixture(),
    });
    expect(profile?.submissions[0]?.slug).toBe("small-bento-long-train");
  });
});

describe("composePublicReaderProfile() — badges (issue #105)", () => {
  function badgeFixture(badgeId: string, earnedAt: string): MemberBadge {
    return { badgeId, earnedAt, memberId: "m_5102" };
  }

  test("returns an empty badges array when none are passed", () => {
    const profile = composePublicReaderProfile({
      articles: [],
      growthItems: [],
      growthRules: RULES,
      member: memberFixture(),
    });
    expect(profile?.badges).toEqual([]);
  });

  test("surfaces only the catalog-stable id and earned-at timestamp", () => {
    const profile = composePublicReaderProfile({
      articles: [],
      badges: [
        badgeFixture("first_read", "2025-04-10T00:00:00.000Z"),
        badgeFixture("commenter", "2025-05-01T00:00:00.000Z"),
      ],
      growthItems: [],
      growthRules: RULES,
      member: memberFixture(),
    });
    expect(profile?.badges).toEqual([
      { badgeId: "first_read", earnedAt: "2025-04-10T00:00:00.000Z" },
      { badgeId: "commenter", earnedAt: "2025-05-01T00:00:00.000Z" },
    ]);
  });

  test("orders earned badges oldest-first by earnedAt", () => {
    const profile = composePublicReaderProfile({
      articles: [],
      badges: [
        badgeFixture("commenter", "2025-05-01T00:00:00.000Z"),
        badgeFixture("first_read", "2025-04-10T00:00:00.000Z"),
        badgeFixture("first_submission", "2025-04-25T00:00:00.000Z"),
      ],
      growthItems: [],
      growthRules: RULES,
      member: memberFixture(),
    });
    expect(profile?.badges.map((b) => b.badgeId)).toEqual([
      "first_read",
      "first_submission",
      "commenter",
    ]);
  });

  test("never includes locked badges in the public payload", () => {
    const profile = composePublicReaderProfile({
      articles: [],
      badges: [badgeFixture("commenter", "2025-05-01T00:00:00.000Z")],
      growthItems: [],
      growthRules: RULES,
      member: memberFixture(),
    });
    // Only the one earned badge surfaces; nothing about locked
    // criteria leaks through (the public profile is "earned only").
    expect(profile?.badges).toHaveLength(1);
    expect(JSON.stringify(profile?.badges)).not.toContain("locked");
    expect(JSON.stringify(profile?.badges)).not.toContain("criteria");
  });
});
