import { type Prisma, prisma } from "@verda/database";
import { NextResponse } from "next/server";
import { guardRole } from "../../../_lib/guard-role";
import { serializeArticle } from "../../../stories/serialize";
import { currentBalance, levelForBalance } from "../route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: Request,
  context: RouteContext
): Promise<Response> {
  const { id } = await context.params;
  const profile = await prisma.memberProfile.findUnique({
    include: { user: true },
    where: { userId: id },
  });

  if (!profile) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const [
    balance,
    ledger,
    behaviorLogs,
    growthItems,
    growthRules,
    collections,
    auditLog,
  ] = await Promise.all([
    currentBalance(id),
    prisma.pointLedgerEntry.findMany({
      orderBy: { createdAt: "desc" },
      where: { userId: id },
    }),
    prisma.behaviorLog.findMany({
      orderBy: { createdAt: "desc" },
      where: { userId: id },
    }),
    prisma.growthItem.findMany({
      orderBy: { sequence: "desc" },
      where: { userId: id },
    }),
    prisma.growthRule.findMany({ orderBy: { level: "asc" } }),
    readCollections(id),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      where: { memberId: id },
    }),
  ]);

  const activeGrowth =
    growthItems.find((item) => !item.completedAt) ?? growthItems[0];
  const level = activeGrowth?.level ?? (await levelForBalance(balance));
  const currentRule = growthRules.find((rule) => rule.level === level);
  const nextRule = growthRules.find((rule) => rule.level === level + 1);

  return NextResponse.json({
    auditLog: auditLog.map(serializeAuditLog),
    balance,
    behaviorLogs: behaviorLogs.map(serializeBehaviorLog),
    collections,
    growth: {
      currentJp: currentRule?.jp ?? "種",
      currentName: currentRule?.name ?? "Seed",
      level,
      nextName: nextRule?.name ?? null,
      nextThreshold: nextRule?.threshold ?? null,
      nutrients: activeGrowth?.nutrients ?? balance,
    },
    ledger: ledger.map(serializeLedger),
    member: {
      deletedAt: profile.deletedAt?.toISOString() ?? null,
      email: profile.user.email,
      id: profile.userId,
      joined: profile.joined,
      name: profile.displayName,
    },
  });
}

export async function DELETE(
  request: Request,
  context: RouteContext
): Promise<Response> {
  const denied = await guardRole(request, "member_delete");
  if (denied) {
    return denied;
  }

  const { id } = await context.params;
  const reason = (new URL(request.url).searchParams.get("reason") ?? "").trim();
  if (!reason) {
    return NextResponse.json({ error: "Reason is required" }, { status: 400 });
  }

  const profile = await prisma.memberProfile.findUnique({
    where: { userId: id },
  });
  if (!profile) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const adminId = adminIdForRequest(request);
  const result = await prisma.$transaction(async (tx) => {
    const deleted = await tx.memberProfile.update({
      data: { deletedAt: new Date() },
      where: { userId: id },
    });
    await tx.auditLog.create({
      data: {
        action: "member_delete",
        adminId,
        memberId: id,
        reason,
      },
    });
    return deleted;
  });

  return NextResponse.json({
    deletedAt: result.deletedAt?.toISOString() ?? null,
    ok: true,
  });
}

async function readCollections(userId: string) {
  const rows = await prisma.collection.findMany({
    orderBy: { createdAt: "desc" },
    where: { userId },
  });
  if (rows.length === 0) {
    return [];
  }
  const articles = await prisma.article.findMany({
    where: { id: { in: rows.map((row) => row.articleId) } },
  });
  const articleById = new Map(articles.map((article) => [article.id, article]));
  return rows
    .map((row) => articleById.get(row.articleId))
    .filter((article): article is NonNullable<typeof article> => !!article)
    .map(serializeArticle);
}

export function adminIdForRequest(request: Request): string {
  const explicit = request.headers.get("x-cms-admin-id");
  if (explicit) {
    return explicit;
  }
  switch (request.headers.get("x-cms-role")) {
    case "admin":
      return "admin_admin_01";
    case "customer-service":
      return "admin_cs_01";
    case "publisher":
      return "admin_publisher_01";
    default:
      return "admin_editor_01";
  }
}

function serializeLedger(entry: Prisma.PointLedgerEntryGetPayload<object>) {
  return {
    amount: entry.amount,
    balanceAfter: entry.balanceAfter,
    createdAt: entry.createdAt.toISOString(),
    id: entry.id,
    memberId: entry.userId,
    reason: entry.reason,
    userId: entry.userId,
  };
}

function serializeBehaviorLog(log: Prisma.BehaviorLogGetPayload<object>) {
  return {
    action: log.action,
    articleId: log.articleId ?? undefined,
    createdAt: log.createdAt.toISOString(),
    id: log.id,
    memberId: log.userId,
    userId: log.userId,
  };
}

function serializeAuditLog(log: Prisma.AuditLogGetPayload<object>) {
  return {
    action: log.action,
    adminId: log.adminId,
    amount: log.amount ?? undefined,
    balanceAfter: log.balanceAfter ?? undefined,
    balanceBefore: log.balanceBefore ?? undefined,
    createdAt: log.createdAt.toISOString(),
    id: log.id,
    memberId: log.memberId,
    reason: log.reason,
  };
}
