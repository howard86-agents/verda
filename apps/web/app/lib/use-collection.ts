"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useRewardToast } from "@/_components/reward-toast";
import { useAuth } from "./auth";
import { track } from "./track";

export function useCollectionIds() {
  const { member } = useAuth();
  const id = member?.id ?? "";
  return useQuery({
    enabled: !!member,
    queryFn: async () => {
      const res = await fetch(
        `/api/collections?memberId=${encodeURIComponent(id)}`
      );
      const data = await res.json();
      return (data.collections as { articleId: string }[]).map(
        (c) => c.articleId
      );
    },
    queryKey: ["collectionIds", id],
  });
}

export function useToggleSave(articleId: string) {
  const { member } = useAuth();
  const qc = useQueryClient();
  const { push: pushToast } = useRewardToast();
  const id = member?.id ?? "";
  const key = ["collectionIds", id];

  const save = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/collections", {
        body: JSON.stringify({ articleId, memberId: id }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      return res.json() as Promise<{
        ok: boolean;
        alreadySaved?: boolean;
        points?: number;
      }>;
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) {
        qc.setQueryData(key, ctx.prev);
      }
    },
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<string[]>(key) ?? [];
      qc.setQueryData<string[]>(key, [...prev, articleId]);
      return { prev };
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: ["growth"] });
      qc.invalidateQueries({ queryKey: ["ledger"] });
    },
    onSuccess: (data) => {
      // Only surface the reward toast when a save actually granted points.
      // A second save of the same article responds with `alreadySaved: true`
      // and no points — per acceptance #4, no false "earned" toast.
      if (
        !data.alreadySaved &&
        typeof data.points === "number" &&
        data.points > 0
      ) {
        pushToast({ kind: "collect", points: data.points });
      }
    },
  });

  const unsave = useMutation({
    mutationFn: async () => {
      const res = await fetch(
        `/api/collections?memberId=${encodeURIComponent(id)}&articleId=${encodeURIComponent(articleId)}`,
        { method: "DELETE" }
      );
      return res.json();
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) {
        qc.setQueryData(key, ctx.prev);
      }
    },
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<string[]>(key) ?? [];
      qc.setQueryData<string[]>(
        key,
        prev.filter((x) => x !== articleId)
      );
      return { prev };
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: key });
    },
  });

  const isSaved = (qc.getQueryData<string[]>(key) ?? []).includes(articleId);

  const toggle = useCallback(() => {
    if (!member) {
      return;
    }
    if (isSaved) {
      track("story_uncollect", { articleId });
      unsave.mutate();
    } else {
      track("story_collect", { articleId });
      save.mutate();
    }
  }, [member, isSaved, articleId, save, unsave]);

  return { isSaved, toggle };
}
