import type { CSSProperties } from "react";
import type { Team } from "@/lib/types";

/** Team badge: initials in club colours. Swap for real crests once licensed logos come from the API. */
export function Badge({ team: t, size }: { team: Team; size?: "sm" | "lg" }) {
  const style = { "--b": t.bg, "--f": t.fg } as CSSProperties;
  return (
    <span className={`bd ${size ?? ""}`} style={style} aria-hidden="true">
      {t.code}
    </span>
  );
}
