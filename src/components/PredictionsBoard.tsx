"use client";
import { useState } from "react";
import type { Prediction } from "@/lib/types";
import { MatchCard, type CardMode } from "./MatchCard";
import { dayKey, dayLabel } from "@/lib/format";
import { leagues } from "@/config/leagues";

function Chips<T extends string>({ value, set, opts, label }: { value: T; set: (v: T) => void; opts: [T, string][]; label: string }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {opts.map(([v, l]) => (
        <button key={v} type="button" className="chip" aria-pressed={value === v} onClick={() => set(v)}>{l}</button>
      ))}
    </div>
  );
}

export function PredictionsBoard({ predictions }: { predictions: Prediction[] }) {
  const days = [...new Set(predictions.map((p) => dayKey(p.fixture.kickoff)))].sort();
  const [day, setDay] = useState("all");
  const [league, setLeague] = useState("all");
  const [mode, setMode] = useState<CardMode>("1x2");
  const list = predictions.filter(
    (p) => (day === "all" || dayKey(p.fixture.kickoff) === day) && (league === "all" || p.fixture.league === league),
  );
  const dayName = (k: string) => dayLabel(predictions.find((p) => dayKey(p.fixture.kickoff) === k)!.fixture.kickoff);

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 22 }}>
        <Chips label="Day" value={day} set={setDay} opts={[["all", "All days"], ...days.map((k) => [k, dayName(k)] as [string, string])]} />
        <Chips label="League" value={league} set={setLeague}
          opts={[["all", "All leagues"], ...Object.values(leagues).map((l) => [l.id, l.name] as [string, string])]} />
        <Chips<CardMode> label="Market" value={mode} set={setMode}
          opts={[["1x2", "Match result"], ["goals", "Over/Under 2.5"], ["btts", "Both teams score"]]} />
      </div>
      <div className="grid-cards">
        {list.length
          ? list.map((p) => <MatchCard key={p.fixture.id} p={p} mode={mode} />)
          : <div className="empty panel">No matches for this filter.</div>}
      </div>
    </>
  );
}
