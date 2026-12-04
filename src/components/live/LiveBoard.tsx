"use client";
import { useState } from "react";
import type { LiveMatch } from "@/lib/types";
import { useTicking } from "./useTicking";
import { LiveRow } from "./LiveParts";
import { isLive } from "@/lib/live";
import { dayKey, dayLabel } from "@/lib/format";
import { leagues } from "@/config/leagues";

const ORDER = ["LIVE", "HT", "NS", "FT", "PST"];

export function LiveBoard({ initial, now }: { initial: LiveMatch[]; now: string }) {
  const matches = useTicking(initial);
  const today = dayKey(now);
  const yesterday = dayKey(new Date(new Date(now).getTime() - 86400000).toISOString());
  const days = [...new Set(initial.map((m) => dayKey(m.kickoff)))].sort();
  const [day, setDay] = useState(days.includes(today) ? today : days[0] ?? today);
  const [liveOnly, setLiveOnly] = useState(false);
  const liveCount = matches.filter(isLive).length;

  const label = (k: string) =>
    k === today ? "Today" : k === yesterday ? "Yesterday" : dayLabel(initial.find((m) => dayKey(m.kickoff) === k)!.kickoff);
  const list = matches.filter((m) => dayKey(m.kickoff) === day && (!liveOnly || isLive(m)));
  const byLeague = Object.values(leagues).filter((l) => list.some((m) => m.league === l.id));

  return (
    <>
      <div className="live-tools">
        <div className="chips" role="group" aria-label="Day">
          {days.map((k) => (
            <button key={k} type="button" className="chip" aria-pressed={day === k} onClick={() => setDay(k)}>
              {label(k)}
              {k === today && liveCount > 0 && <span className="num muted"> ({liveCount} live)</span>}
            </button>
          ))}
        </div>
        <label className="tog">
          <input type="checkbox" checked={liveOnly} onChange={(e) => setLiveOnly(e.target.checked)} /> Live games only
        </label>
      </div>
      {list.length === 0 ? (
        <div className="empty panel">{liveOnly ? <>No live games right now. Switch off &quot;Live games only&quot; to see every match.</> : "No matches in our leagues on this day."}</div>
      ) : (
        byLeague.map((l) => (
          <div key={l.id} className="panel lg-box">
            <h3>{l.name}<span>{l.country}</span></h3>
            {list
              .filter((m) => m.league === l.id)
              .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || a.kickoff.localeCompare(b.kickoff))
              .map((m) => <LiveRow key={m.id} m={m} />)}
          </div>
        ))
      )}
    </>
  );
}
