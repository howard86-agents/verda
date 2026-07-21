import { type Prisma, prisma } from "@verda/database";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface MemberListItem {
  balance: number;
  deletedAt: string | null;
  email: string;
  id: string;
  joined: string;
  level: number;
  name: string;
}

type MemberWithUser = Prisma.MemberProfileGetPayload<{
  include: { user: true };
}>;

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  const includeDeleted = ["1", "true"].includes(
    (url.searchParams.get("includeDeleted") ?? "").toLowerCase()
  );

  const members = await prisma.memberProfile.findMany({
    include: { user: true },
    orderBy: { displayName: "asc" },
    where: includeDeleted ? undefined : { deletedAt: null },
  });

  const visible = q
    ? members.filter((member) => memberMatchesSearch(member, q))
    : members;

  const items = await Promise.all(visible.map(serializeListItem));
  items.sort((a, b) => a.name.localeCompare(b.name));

  return NextResponse.json({ items, total: items.length });
}

function memberMatchesSearch(member: MemberWithUser, q: string): boolean {
  return (
    member.userId.toLowerCase().includes(q) ||
    member.displayName.toLowerCase().includes(q) ||
    member.user.email.toLowerCase().includes(q)
  );
}

async function serializeListItem(
  member: MemberWithUser
): Promise<MemberListItem> {
  const [balance, growth] = await Promise.all([
    currentBalance(member.userId),
    prisma.growthItem.findFirst({
      orderBy: { sequence: "desc" },
      where: { completedAt: null, userId: member.userId },
    }),
  ]);

  return {
    balance,
    deletedAt: member.deletedAt?.toISOString() ?? null,
    email: member.user.email,
    id: member.userId,
    joined: member.joined,
    level: growth?.level ?? (await levelForBalance(balance)),
    name: member.displayName,
  };
}

export async function currentBalance(userId: string): Promise<number> {
  const lastEntry = await prisma.pointLedgerEntry.findFirst({
    orderBy: { id: "desc" },
    where: { userId },
  });
  return lastEntry?.balanceAfter ?? 0;
}

export async function levelForBalance(balance: number): Promise<number> {
  const rule = await prisma.growthRule.findFirst({
    orderBy: { level: "desc" },
    where: { threshold: { lte: balance } },
  });
  return rule?.level ?? 1;
}
