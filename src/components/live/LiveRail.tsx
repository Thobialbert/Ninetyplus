"use client";
import type { LiveMatch } from "@/lib/types";
import { useTicking } from "./useTicking";
import { LiveCard } from "./LiveParts";
import { isLive } from "@/lib/live";

export function LiveRail({ initial }: { initial: LiveMatch[] }) {
  const matches = useTicking(initial);
  const items = [...matches.filter(isLive), ...matches.filter((m) => m.status === "FT")];
  return <div className="rail">{items.map((m) => <LiveCard key={m.id} m={m} />)}</div>;
}
