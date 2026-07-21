import "dotenv/config";
import {
  CATEGORIES,
  GROWTH_LEVELS,
  MEMBER,
  SECTIONS,
  STORIES,
} from "@verda/data";
import type { $Enums, Prisma } from "../generated/client";
import { prisma } from "./client";

/**
 * Seed sections, brand stories, and identity rows for the verda
 * backend.
 *
 * Issue #126 introduced the section + article seed for the walking
 * skeleton. Issue #127 layers in the Auth.js identity rows so reader
 * + staff users land in Postgres as real `User` rows with stable ids,
 * and the JWT `sub` claim round-trips into the legacy reader UI
 * (which expects `m_4421` / `m_5102` style ids) without rewriting
 * every component.
 *
 * Each entity is upserted on a stable key so reseeding is idempotent.
 */

interface SeedReader {
  email: string;
  id: string;
  initial: string;
  joined: string;
  name: string;
}

// Mirrors `MEMBER` from `@verda/data` plus the three reader members
// that the in-browser Dexie store ships with from `reader-seed-data`.
// Keeping the list small here avoids importing app-level code from a
// platform package; later slices (#133, #134) flesh out the staff
// roster and submission queue.
const SEEDED_READER_USERS: SeedReader[] = [
  {
    email: MEMBER.email,
    id: MEMBER.memberId,
    initial: MEMBER.initial,
    joined: MEMBER.joined,
    name: MEMBER.name,
  },
  {
    email: "hana.w@example.com",
    id: "m_5102",
    initial: "H",
    joined: "Joined April 2024",
    name: "Hana Watanabe",
  },
  {
    email: "renji.p@example.com",
    id: "m_6033",
    initial: "R",
    joined: "Joined May 2024",
    name: "Renji Park",
  },
  {
    email: "aiko.s@example.com",
    id: "m_7188",
    initial: "A",
    joined: "Joined July 2024",
    name: "Aiko Sato",
  },
];

interface SeedStaff {
  email: string;
  id: string;
  name: string;
  role: $Enums.Role;
}

const SEEDED_STAFF_USERS: SeedStaff[] = [
  {
    email: "editor@verda.local",
    id: "admin_editor_01",
    name: "Editor Eve",
    role: "editor",
  },
  {
    email: "publisher@verda.local",
    id: "admin_publisher_01",
    name: "Publisher Pat",
    role: "publisher",
  },
  {
    email: "admin@verda.local",
    id: "admin_admin_01",
    name: "Admin Ada",
    role: "admin",
  },
  {
    email: "cs@verda.local",
    id: "admin_cs_01",
    name: "Customer Service Cat",
    role: "customer_service",
  },
];

async function seedSections(): Promise<number> {
  await Promise.all(
    SECTIONS.map((section) =>
      prisma.section.upsert({
        create: section,
        update: { name: section.name },
        where: { id: section.id },
      })
    )
  );
  return prisma.section.count();
}

async function seedArticles(): Promise<number> {
  const now = new Date();
  for (const story of STORIES.filter((s) => s.kind === "brand")) {
    const bodyJson = JSON.stringify({
      content: [
        {
          content: [{ text: story.sum, type: "text" }],
          type: "paragraph",
        },
      ],
      type: "doc",
    });
    const data: Prisma.ArticleUncheckedCreateInput = {
      author: story.author,
      bodyJson,
      cat: story.cat,
      date: story.date,
      imagePrompt: story.imagePrompt,
      imageSeed: story.imageSeed,
      img: story.img,
      jp: story.jp,
      kind: story.kind,
      publishedAt: now,
      read: story.read,
      section: story.section,
      slug: story.slug,
      status: "published",
      sum: story.sum,
      tag: story.tag,
      title: story.title,
    };
    if (story.series) {
      data.series = { ...story.series } as Prisma.InputJsonObject;
    }
    if (story.submittedBy) {
      data.submittedBy = story.submittedBy;
    }
    await prisma.article.upsert({
      create: { id: story.id, ...data },
      update: data,
      where: { slug: story.slug },
    });
  }
  return prisma.article.count();
}

async function seedReaders(): Promise<number> {
  for (const reader of SEEDED_READER_USERS) {
    await prisma.user.upsert({
      create: {
        email: reader.email,
        id: reader.id,
        memberProfile: {
          create: {
            displayName: reader.name,
            initial: reader.initial,
            joined: reader.joined,
          },
        },
        name: reader.name,
        role: "reader",
      },
      update: {
        memberProfile: {
          upsert: {
            create: {
              displayName: reader.name,
              initial: reader.initial,
              joined: reader.joined,
            },
            update: {
              displayName: reader.name,
              initial: reader.initial,
              joined: reader.joined,
            },
          },
        },
        name: reader.name,
        role: "reader",
      },
      where: { email: reader.email },
    });
  }
  return prisma.user.count({ where: { role: "reader" } });
}

async function seedStaff(): Promise<number> {
  for (const staff of SEEDED_STAFF_USERS) {
    await prisma.user.upsert({
      create: {
        email: staff.email,
        id: staff.id,
        name: staff.name,
        role: staff.role,
      },
      update: {
        name: staff.name,
        role: staff.role,
      },
      where: { email: staff.email },
    });
  }
  return prisma.user.count({ where: { role: { not: "reader" } } });
}

async function seedGamificationRules(): Promise<void> {
  // Growth rules (4 levels)
  for (const g of GROWTH_LEVELS) {
    await prisma.growthRule.upsert({
      create: { jp: g.jp, level: g.n, name: g.name, threshold: g.threshold },
      update: { jp: g.jp, name: g.name, threshold: g.threshold },
      where: { level: g.n },
    });
  }

  // Growth config (cap = 3)
  await prisma.growthConfig.upsert({
    create: { id: "default", maxItemsPerMember: 3 },
    update: { maxItemsPerMember: 3 },
    where: { id: "default" },
  });

  // Reward rules (7 total: 4 core + 3 community)
  const rules = [
    {
      action: "read_complete",
      id: "rr_read",
      limitType: "per-article",
      points: 10,
    },
    {
      action: "daily_check_in",
      id: "rr_checkin",
      limitType: "per-day",
      points: 5,
    },
    {
      action: "collect",
      id: "rr_collect",
      limitType: "per-article",
      points: 2,
    },
    {
      action: "streak_bonus",
      id: "rr_streak_bonus",
      limitType: "per-day",
      points: 5,
    },
    {
      action: "submission_approved",
      id: "rr_submission_approved",
      limitType: "per-article",
      points: 20,
    },
    {
      action: "comment_post",
      id: "rr_comment_post",
      limitType: "per-article",
      points: 3,
    },
    {
      action: "reaction_react",
      id: "rr_reaction_react",
      limitType: "per-article",
      points: 1,
    },
  ];
  for (const r of rules) {
    await prisma.rewardRule.upsert({
      create: { ...r, enabled: true },
      update: { enabled: true, limitType: r.limitType, points: r.points },
      where: { id: r.id },
    });
  }
}

async function seedTaxonomy(): Promise<{ categories: number; tags: number }> {
  // Seed CMS-managed categories from the public taxonomy. The "All"
  // pseudo-category is the listing-page filter sentinel, not a real
  // row.
  for (const name of CATEGORIES.filter((category) => category !== "All")) {
    const id = slugify(name);
    await prisma.category.upsert({
      create: { id, name },
      update: { name },
      where: { id },
    });
  }

  // Tags are derived from the seeded stories so the CMS dropdown
  // mirrors the live content surface from day one.
  const tagNames = [
    ...new Set(STORIES.map((story) => story.tag).filter(Boolean)),
  ];
  for (const name of tagNames) {
    const id = slugify(name);
    await prisma.tag.upsert({
      create: { id, name },
      update: { name },
      where: { id },
    });
  }

  const [categories, tags] = await Promise.all([
    prisma.category.count(),
    prisma.tag.count(),
  ]);
  return { categories, tags };
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function main(): Promise<void> {
  const sectionCount = await seedSections();
  const articleCount = await seedArticles();
  const readerCount = await seedReaders();
  const staffCount = await seedStaff();
  await seedGamificationRules();
  const taxonomyCount = await seedTaxonomy();
  console.log(
    `[seed] sections=${sectionCount} articles=${articleCount} readers=${readerCount} staff=${staffCount} gamification=seeded categories=${taxonomyCount.categories} tags=${taxonomyCount.tags}`
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
