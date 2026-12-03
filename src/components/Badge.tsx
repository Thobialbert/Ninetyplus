import type { CSSProperties } from "react";
import { teams } from "@/mocks/teams";

/** Team badge: initials in club colours. Swap for real crests once licensed logos come from the API. */
export function Badge({ team, size }: { team: string; size?: "sm" | "lg" }) {
  const t = teams[team];
  const style = { "--b": t.bg, "--f": t.fg } as CSSProperties;
  return (
    <span className={`bd ${size ?? ""}`} style={style} aria-hidden="true">
      {t.code}
    </span>
  );
}
