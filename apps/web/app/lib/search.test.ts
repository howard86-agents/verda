import { describe, expect, test } from "bun:test";
import type { Article } from "./db";
import { flattenBodyJson, searchArticles } from "./search";

function fixture(id: string, partial: Partial<Article> = {}): Article {
  return {
    author: "Lin K.",
    cat: "",
    date: "May 18",
    id,
    imagePrompt: "",
    imageSeed: 0,
    img: "",
    jp: "",
    kind: "brand",
    read: 5,
    slug: id,
    sum: "",
    tag: "",
    title: `Story ${id}`,
    ...partial,
  };
}

const POOL: Article[] = [
  fixture("s01", {
    bodyJson: JSON.stringify({
      content: [
        {
          content: [
            {
              text: "I keep a single ceramic cup by the window.",
              type: "text",
            },
          ],
          type: "paragraph",
        },
      ],
      type: "doc",
    }),
    date: "May 18",
    section: "mindful-living",
    sum: "On choosing one small thing — and letting it stay small.",
    tag: "morning",
    title: "The quiet rituals that shape a slower morning",
  }),
  fixture("s02", {
    date: "May 16",
    section: "nutrition",
    sum: "How a handful of soaked grains became a habit.",
    tag: "recipe",
    title: "A spring bowl, in five colors",
  }),
  fixture("s03", {
    date: "May 14",
    section: "earth-garden",
    sum: "Curling, yellow tips, and the patience of clay.",
    tag: "season",
    title: "Reading the soil",
  }),
];

describe("flattenBodyJson()", () => {
  test("returns empty for missing or malformed input", () => {
    expect(flattenBodyJson(undefined)).toBe("");
    expect(flattenBodyJson("")).toBe("");
    expect(flattenBodyJson("{not json")).toBe("");
  });

  test("walks nested content and joins text leaves", () => {
    const json = JSON.stringify({
      content: [
        {
          content: [
            { text: "first", type: "text" },
            { text: " ", type: "text" },
            { text: "second", type: "text" },
          ],
          type: "paragraph",
        },
        {
          content: [{ text: "third", type: "text" }],
          type: "paragraph",
        },
      ],
      type: "doc",
    });
    expect(flattenBodyJson(json)).toBe("first   second third");
  });
});

describe("searchArticles() — issue #99", () => {
  test("empty query returns []", () => {
    expect(searchArticles("", POOL)).toEqual([]);
    expect(searchArticles("   ", POOL)).toEqual([]);
  });

  test("matches title", () => {
    const hits = searchArticles("rituals", POOL);
    expect(hits.map((h) => h.article.id)).toEqual(["s01"]);
    expect(hits[0]?.matchedFields).toContain("title");
  });

  test("matches summary", () => {
    const hits = searchArticles("habit", POOL);
    expect(hits.map((h) => h.article.id)).toEqual(["s02"]);
    expect(hits[0]?.matchedFields).toContain("summary");
  });

  test("matches tag", () => {
    const hits = searchArticles("recipe", POOL);
    expect(hits.map((h) => h.article.id)).toEqual(["s02"]);
    expect(hits[0]?.matchedFields).toContain("tag");
  });

  test("matches section name (resolved from id)", () => {
    const hits = searchArticles("Mindful", POOL);
    expect(hits.map((h) => h.article.id)).toEqual(["s01"]);
    expect(hits[0]?.matchedFields).toContain("section");
  });

  test("matches body text from flattened bodyJson", () => {
    const hits = searchArticles("ceramic", POOL);
    expect(hits.map((h) => h.article.id)).toEqual(["s01"]);
    expect(hits[0]?.matchedFields).toContain("body");
  });

  test("title matches outrank body matches", () => {
    const titlePool = [
      fixture("body-only", {
        bodyJson: JSON.stringify({
          content: [
            { content: [{ text: "windows", type: "text" }], type: "paragraph" },
          ],
          type: "doc",
        }),
        title: "Untitled",
      }),
      fixture("title-match", {
        title: "Windows on a slower year",
      }),
    ];
    const hits = searchArticles("windows", titlePool);
    expect(hits[0]?.article.id).toBe("title-match");
  });

  test("title prefix gets a bonus", () => {
    const pool = [
      fixture("a", { title: "Quiet rituals shape mornings" }),
      fixture("b", { title: "Notes on quiet rituals" }),
    ];
    const hits = searchArticles("quiet", pool);
    expect(hits[0]?.article.id).toBe("a");
  });

  test("returns no-results signal when nothing matches", () => {
    expect(searchArticles("nonexistent-token", POOL)).toEqual([]);
  });

  test("respects limit", () => {
    const big = Array.from({ length: 10 }, (_, i) =>
      fixture(`m${i}`, { tag: "morning", title: `morning ${i}` })
    );
    expect(searchArticles("morning", big, 3)).toHaveLength(3);
  });

  test("breaks ties by date desc", () => {
    const pool = [
      fixture("old", { date: "May 10", title: "Quiet morning" }),
      fixture("new", { date: "May 22", title: "Quiet morning" }),
    ];
    const hits = searchArticles("quiet morning", pool);
    expect(hits[0]?.article.id).toBe("new");
  });

  test("counts multiple occurrences per field", () => {
    const pool = [
      fixture("once", { title: "morning" }),
      fixture("twice", { title: "morning morning" }),
    ];
    const hits = searchArticles("morning", pool);
    expect(hits[0]?.article.id).toBe("twice");
  });
});
