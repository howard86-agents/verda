import type { prisma } from "@verda/database";

type TxClient = Omit<
  typeof prisma,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

export async function allocateGrowth(
  tx: TxClient,
  userId: string,
  delta: number
): Promise<void> {
  if (delta <= 0) {
    return;
  }

  const config = await tx.growthConfig.findUnique({
    where: { id: "default" },
  });
  const cap = config?.maxItemsPerMember ?? 3;

  const rules = await tx.growthRule.findMany({ orderBy: { level: "asc" } });
  const lastRule = rules.at(-1);
  const maxThreshold = lastRule?.threshold ?? 300;

  let activeItem = await tx.growthItem.findFirst({
    orderBy: { sequence: "desc" },
    where: { completedAt: null, userId },
  });

  if (!activeItem) {
    const itemCount = await tx.growthItem.count({ where: { userId } });
    if (itemCount >= cap) {
      return;
    }
    activeItem = await tx.growthItem.create({
      data: { level: 1, nutrients: 0, sequence: itemCount + 1, userId },
    });
  }

  let remaining = delta;
  let currentItem = activeItem;

  while (remaining > 0) {
    const newNutrients = currentItem.nutrients + remaining;
    if (newNutrients >= maxThreshold) {
      const overflow = newNutrients - maxThreshold;
      await tx.growthItem.update({
        data: {
          completedAt: new Date(),
          level: lastRule?.level ?? 4,
          nutrients: maxThreshold,
        },
        where: { id: currentItem.id },
      });
      remaining = overflow;

      const itemCount = await tx.growthItem.count({ where: { userId } });
      if (itemCount >= cap || remaining <= 0) {
        break;
      }
      currentItem = await tx.growthItem.create({
        data: {
          level: 1,
          nutrients: 0,
          sequence: itemCount + 1,
          userId,
        },
      });
    } else {
      const newLevel = levelFor(newNutrients, rules);
      await tx.growthItem.update({
        data: { level: newLevel, nutrients: newNutrients },
        where: { id: currentItem.id },
      });
      remaining = 0;
    }
  }
}

export function levelFor(
  nutrients: number,
  rules: Array<{ level: number; threshold: number }>
): number {
  const sorted = [...rules].sort((a, b) => b.threshold - a.threshold);
  for (const rule of sorted) {
    if (nutrients >= rule.threshold) {
      return rule.level;
    }
  }
  return 1;
}
