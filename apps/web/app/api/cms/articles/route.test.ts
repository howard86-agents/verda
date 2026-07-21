/**
 * Server tests for CMS article lifecycle routes (issue #129).
 *
 * Same skip pattern as the stories tests — skips cleanly when
 * DATABASE_URL is missing or points at the placeholder.
 */
import { describe, expect, test } from "bun:test";
import { prisma } from "@verda/database";

const dbUrl = process.env.DATABASE_URL ?? "";
const dbAvailable = dbUrl.length > 0 && !dbUrl.includes("placeholder");

async function probeDatabase(): Promise<boolean> {
  if (!dbAvailable) {
    return false;
  }
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

const ready = await probeDatabase();
const skip = !ready;

// In mock API mode, guardRole trusts x-cms-role header
function cmsHeaders(role: string): Headers {
  return new Headers({
    "content-type": "application/json",
    "x-cms-role": role,
  });
}

describe.skipIf(skip)("CMS article lifecycle (issue #129)", () => {
  let testArticleId: string;

  test("POST /api/cms/articles — editor can create a draft", async () => {
    const { POST } = await import("./route");
    const res = await POST(
      new Request("http://localhost/api/cms/articles", {
        body: JSON.stringify({ tag: "test", title: "Test Draft" }),
        headers: cmsHeaders("editor"),
        method: "POST",
      })
    );
    expect(res.status).toBe(201);
    const body = (await res.json()) as {
      id: string;
      status: string;
      title: string;
    };
    expect(body.title).toBe("Test Draft");
    expect(body.status).toBe("draft");
    testArticleId = body.id;
  });

  test("POST /api/cms/articles — reader role is rejected (401)", async () => {
    const { POST } = await import("./route");
    const res = await POST(
      new Request("http://localhost/api/cms/articles", {
        body: JSON.stringify({ title: "Nope" }),
        headers: new Headers({
          "content-type": "application/json",
          "x-cms-role": "reader" as string,
        }),
        method: "POST",
      })
    );
    // reader is not a valid CmsRole, so guardRole returns 401
    expect(res.status).toBe(401);
  });

  test("PUT /api/cms/articles/:id — editor can edit", async () => {
    const { PUT } = await import("./[id]/route");
    const res = await PUT(
      new Request(`http://localhost/api/cms/articles/${testArticleId}`, {
        body: JSON.stringify({ title: "Updated Title" }),
        headers: cmsHeaders("editor"),
        method: "PUT",
      }),
      { params: Promise.resolve({ id: testArticleId }) }
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { title: string };
    expect(body.title).toBe("Updated Title");
  });

  test("POST publish — editor is forbidden (403)", async () => {
    const { POST } = await import("./[id]/publish/route");
    const res = await POST(
      new Request(
        `http://localhost/api/cms/articles/${testArticleId}/publish`,
        {
          headers: cmsHeaders("editor"),
          method: "POST",
        }
      ),
      { params: Promise.resolve({ id: testArticleId }) }
    );
    expect(res.status).toBe(403);
  });

  test("POST publish — publisher succeeds", async () => {
    const { POST } = await import("./[id]/publish/route");
    const res = await POST(
      new Request(
        `http://localhost/api/cms/articles/${testArticleId}/publish`,
        {
          headers: cmsHeaders("publisher"),
          method: "POST",
        }
      ),
      { params: Promise.resolve({ id: testArticleId }) }
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; status: string };
    expect(body.ok).toBe(true);
    expect(body.status).toBe("published");
  });

  test("POST unpublish — publisher succeeds", async () => {
    const { POST } = await import("./[id]/unpublish/route");
    const res = await POST(
      new Request(
        `http://localhost/api/cms/articles/${testArticleId}/unpublish`,
        { headers: cmsHeaders("publisher"), method: "POST" }
      ),
      { params: Promise.resolve({ id: testArticleId }) }
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; status: string };
    expect(body.status).toBe("unpublished");
  });

  test("POST and GET versions — editor snapshots current article fields", async () => {
    const { POST, GET } = await import("./[id]/versions/route");
    await prisma.article.update({
      data: { tag: "snapshot", title: "Versioned Title" },
      where: { id: testArticleId },
    });

    const saveRes = await POST(
      new Request(
        `http://localhost/api/cms/articles/${testArticleId}/versions`,
        {
          headers: cmsHeaders("editor"),
          method: "POST",
        }
      ),
      { params: Promise.resolve({ id: testArticleId }) }
    );
    expect(saveRes.status).toBe(201);
    const saved = (await saveRes.json()) as {
      articleId: string;
      snapshot: { title: string; tag: string };
      timestamp: string;
    };
    expect(saved.articleId).toBe(testArticleId);
    expect(saved.snapshot.title).toBe("Versioned Title");
    expect(saved.snapshot.tag).toBe("snapshot");
    expect(Date.parse(saved.timestamp)).not.toBeNaN();

    const listRes = await GET(
      new Request(
        `http://localhost/api/cms/articles/${testArticleId}/versions`,
        {
          headers: cmsHeaders("editor"),
          method: "GET",
        }
      ),
      { params: Promise.resolve({ id: testArticleId }) }
    );
    expect(listRes.status).toBe(200);
    const list = (await listRes.json()) as Array<{
      articleId: string;
      snapshot: { title: string };
    }>;
    expect(list).toHaveLength(1);
    expect(list[0]?.articleId).toBe(testArticleId);
    expect(list[0]?.snapshot.title).toBe("Versioned Title");
  });

  test("POST batch — mixed permissions apply allowed ops and report denied ops", async () => {
    const { POST } = await import("./batch/route");
    const batchArticle = await prisma.article.create({
      data: {
        slug: `batch-${Date.now().toString(36)}`,
        status: "draft",
        title: "Batch Article",
      },
    });

    try {
      const res = await POST(
        new Request("http://localhost/api/cms/articles/batch", {
          body: JSON.stringify({
            operations: [
              {
                action: "set_tags",
                articleIds: [batchArticle.id],
                tags: "allowed-tag",
              },
              { action: "publish", articleIds: [batchArticle.id] },
            ],
          }),
          headers: cmsHeaders("editor"),
          method: "POST",
        })
      );
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        ok: boolean;
        results: Array<{ action: string; status: number; count?: number }>;
      };
      expect(body.ok).toBe(false);
      expect(body.results).toEqual([
        { action: "set_tags", count: 1, status: 200 },
        { action: "publish", status: 403 },
      ]);

      const updated = await prisma.article.findUniqueOrThrow({
        where: { id: batchArticle.id },
      });
      expect(updated.tag).toBe("allowed-tag");
      expect(updated.status).toBe("draft");
    } finally {
      await prisma.article.delete({ where: { id: batchArticle.id } });
    }
  });

  test("POST schedule — admin succeeds", async () => {
    const { POST } = await import("./[id]/schedule/route");
    const future = new Date(Date.now() + 86_400_000).toISOString();
    const res = await POST(
      new Request(
        `http://localhost/api/cms/articles/${testArticleId}/schedule`,
        {
          body: JSON.stringify({ scheduledAt: future }),
          headers: cmsHeaders("admin"),
          method: "POST",
        }
      ),
      { params: Promise.resolve({ id: testArticleId }) }
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; status: string };
    expect(body.status).toBe("scheduled");
  });

  test("scheduled article with past scheduledAt is publicly visible", async () => {
    // Set scheduledAt to the past
    const past = new Date(Date.now() - 60_000).toISOString();
    await prisma.article.update({
      data: { scheduledAt: new Date(past), status: "scheduled" },
      where: { id: testArticleId },
    });

    const { GET } = await import("../../stories/route");
    const res = await GET(
      new Request("http://localhost/api/stories?kind=brand&limit=50")
    );
    const body = (await res.json()) as {
      items: Array<{ id: string }>;
    };
    const found = body.items.some((item) => item.id === testArticleId);
    expect(found).toBe(true);

    // Clean up test article
    await prisma.article.delete({ where: { id: testArticleId } });
  });
});

describe.skipIf(!skip)(
  "CMS article lifecycle — server tests (skipped, no DATABASE_URL)",
  () => {
    test("documented skip path: set DATABASE_URL to a real Postgres", () => {
      expect(skip).toBe(true);
    });
  }
);
