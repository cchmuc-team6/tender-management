"use client";

import { useState } from "react";
import { Card, H2, Muted, PrimaryButton } from "@/components/ui";
import { ROUTES } from "@/lib/demo-data";

const ATTACHMENTS = ["Zulassungen (approvals)", "Zertifikate (certificates)", "Supporting documents"];
const RULES = [
  "Keep submissions sealed until the deadline",
  "Lock submissions at the deadline",
  "Require NDA and conflict-of-interest confirmation",
  "Allow joint bids",
];
const NOTIFICATIONS = ["Invitations", "Answers to questions", "Document changes", "Deadline reminders, 7 and 2 days before"];

const input = "min-h-11 rounded-lg border border-[#C5CBD6] px-3 font-normal";

function CheckList({ title, labels, initial }: { title: string; labels: string[]; initial: boolean[] }) {
  const [checked, setChecked] = useState(initial);
  return (
    <Card>
      <H2>{title}</H2>
      <div className="mt-3 flex flex-col gap-2">
        {labels.map((label, i) => (
          <label key={label} className="flex min-h-9 items-start gap-3">
            <input
              type="checkbox"
              checked={checked[i]}
              onChange={() => setChecked(checked.map((c, j) => (j === i ? !c : c)))}
              className="mt-0.5 h-5 w-5 accent-[#1F3A93]"
            />
            {label}
          </label>
        ))}
      </div>
    </Card>
  );
}

type Stage = { id: string; on: boolean; due: string };

export default function TenderSetup() {
  const [stages, setStages] = useState<Stage[]>([
    { id: "RFI", on: true, due: "20 Nov 2026" },
    { id: "RFP", on: true, due: "18 Dec 2026" },
    { id: "RFS", on: true, due: "11 Jan 2027" },
    { id: "RFQ", on: true, due: "01 Feb 2027" },
  ]);
  const [newName, setNewName] = useState("");

  const update = (i: number, change: Partial<Stage>) =>
    setStages(stages.map((s, j) => (j === i ? { ...s, ...change } : s)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= stages.length) return;
    const next = stages.slice();
    [next[i], next[j]] = [next[j], next[i]];
    setStages(next);
  };
  const add = () => {
    const id = newName.trim().toUpperCase();
    if (!id || stages.some((s) => s.id === id)) return;
    setStages([...stages, { id, on: true, due: "" }]);
    setNewName("");
  };
  const preview = stages.filter((s) => s.on);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Set up tender</h1>
          <Muted>Pick the stages, attachments and rules for this tender. Nothing is fixed.</Muted>
        </div>
        <PrimaryButton role="owner" href={ROUTES.ownerTender}>
          Create tender
        </PrimaryButton>
      </div>

      <Card className="grid gap-4 md:grid-cols-2">
        <label className="flex flex-col gap-1.5 font-semibold">
          Tender name
          <input type="text" defaultValue="Solarpark Hofwiesen 20 MWp: EPC contract" className={input} />
        </label>
        <label className="flex flex-col gap-1.5 font-semibold">
          Auftraggeber
          <input type="text" defaultValue="Company ABC" className={input} />
        </label>
      </Card>

      <Card label="Stages">
        <H2>Stages</H2>
        <Muted className="mt-1">
          Switch stages on or off, reorder them and set a deadline for each. Vendors only see the stages that are on.
        </Muted>
        <div className="mt-3 flex flex-wrap gap-2">
          {preview.map((s, i) => (
            <span key={s.id} className="inline-flex items-center gap-2 rounded-full bg-[#E9EDFB] px-3 py-1 font-semibold text-[#1F3A93]">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1F3A93] text-xs text-white">
                {i + 1}
              </span>
              {s.id}
            </span>
          ))}
        </div>
        <ul className="mt-4 flex flex-col">
          {stages.map((s, i) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 border-t border-[#ECEEF2] py-3">
              <label className="flex w-24 items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={s.on}
                  onChange={() => update(i, { on: !s.on })}
                  className="h-5 w-5 accent-[#1F3A93]"
                />
                {s.id}
              </label>
              <label className="flex items-center gap-2 text-[#566074]">
                Deadline
                <input
                  type="text"
                  value={s.due}
                  onChange={(e) => update(i, { due: e.target.value })}
                  placeholder="DD Mon YYYY"
                  className={`${input} min-h-10 text-[#101A2E]`}
                />
              </label>
              <button type="button" aria-label={`Move ${s.id} up`} onClick={() => move(i, -1)} className="rounded-lg border border-[#C5CBD6] px-3 py-1.5">
                Up
              </button>
              <button type="button" aria-label={`Move ${s.id} down`} onClick={() => move(i, 1)} className="rounded-lg border border-[#C5CBD6] px-3 py-1.5">
                Down
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-[#ECEEF2] pt-4">
          <label className="flex flex-col gap-1.5 font-semibold">
            Add your own stage
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. BAFO"
              className={input}
            />
          </label>
          <button type="button" onClick={add} className="min-h-11 rounded-lg border border-[#C5CBD6] px-4 font-semibold text-[#1F3A93]">
            Add stage
          </button>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <CheckList title="Required attachments" labels={ATTACHMENTS} initial={[true, true, true]} />
        <CheckList title="Rules" labels={RULES} initial={[true, true, true, false]} />
        <CheckList title="Notifications to vendors" labels={NOTIFICATIONS} initial={[true, true, true, true]} />
      </div>
    </>
  );
}
