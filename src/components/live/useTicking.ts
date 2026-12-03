"use client";
import { useEffect, useState } from "react";
import type { LiveMatch } from "@/lib/types";

/**
 * SAMPLE behaviour: advances the minute of live games once a minute.
 * In Phase 2 this becomes a poll of /api/live (or a Supabase realtime subscription).
 */
export function useTicking(initial: LiveMatch[]) {
  const [matches, setMatches] = useState(initial);
  useEffect(() => {
    const id = setInterval(() => {
      setMatches((ms) => ms.map((m) => (m.status === "LIVE" && (m.minute ?? 0) < 90 ? { ...m, minute: (m.minute ?? 0) + 1 } : m)));
    }, 60_000);
    return () => clearInterval(id);
  }, []);
  return matches;
}
