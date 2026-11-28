"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Save, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";
import { saveEvaluationAction } from "@/app/jury/actions";

type Criterion = { id: string; name: string; description: string | null; weight: number; max_score: number };

export function EvaluationForm({
  assignmentId, criteria, initial, locked,
}: {
  assignmentId: string;
  criteria: Criterion[];
  initial: { scores: Record<string, { score: number; comment: string | null }>; comments: string; coiDeclared: boolean; hasConflict: boolean; conflictDetails: string };
  locked: boolean;
}) {
  const router = useRouter();
  const [scores, setScores] = useState(() => criteria.map((c) => ({ criterion_id: c.id, score: initial.scores[c.id]?.score?.toString() ?? "", comment: initial.scores[c.id]?.comment ?? "" })));
  const [comments, setComments] = useState(initial.comments);
  const [coi, setCoi] = useState<"none" | "conflict" | "">(initial.coiDeclared ? (initial.hasConflict ? "conflict" : "none") : "");
  const [conflictDetails, setConflictDetails] = useState(initial.conflictDetails);
  const [busy, setBusy] = useState<"draft" | "submit" | null>(null);

  const preview = useMemo(() => {
    let num = 0, den = 0, complete = true;
    criteria.forEach((c, i) => {
      const v = scores[i].score;
      den += Number(c.weight);
      if (v === "" || Number.isNaN(Number(v))) complete = false;
      else num += (Math.min(Number(v), Number(c.max_score)) / Number(c.max_score)) * Number(c.weight);
    });
    return { value: den ? (num / den) * 100 : 0, complete };
  }, [scores, criteria]);

  async function save(submit: boolean) {
    for (let i = 0; i < criteria.length; i++) {
      const v = scores[i].score;
      if (v !== "" && (Number(v) < 0 || Number(v) > Number(criteria[i].max_score))) {
        toast.error(`${criteria[i].name}: score must be between 0 and ${criteria[i].max_score}.`);
        return;
      }
    }
    if (submit && !coi) return toast.error("Complete the conflict-of-interest declaration first.");
    setBusy(submit ? "submit" : "draft");
    const res = await saveEvaluationAction({
      assignmentId, scores, comments, coiDeclared: coi !== "", hasConflict: coi === "conflict", conflictDetails, submit,
    });
    setBusy(null);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else toast.error(res.error);
  }

  return (
    <div className="space-y-6">
      <fieldset className="rounded-2xl border border-line bg-white p-5" disabled={locked}>
        <legend className="px-2 text-sm font-semibold">Conflict-of-interest declaration</legend>
        <div className="space-y-2 text-sm">
          <label className="flex items-start gap-3"><input type="radio" name="coi" className="mt-1 accent-electric" checked={coi === "none"} onChange={() => setCoi("none")} /> I confirm I have no personal, academic, financial or institutional relationship with this team that could affect my judgement.</label>
          <label className="flex items-start gap-3"><input type="radio" name="coi" className="mt-1 accent-electric" checked={coi === "conflict"} onChange={() => setCoi("conflict")} /> I have a potential conflict of interest with this team.</label>
        </div>
        {coi === "conflict" ? (
          <div className="mt-3">
            <Field label="Describe the conflict" htmlFor="conflict" required><Textarea id="conflict" value={conflictDetails} onChange={(e) => setConflictDetails(e.target.value)} maxLength={1000} /></Field>
            <Alert tone="warning" className="mt-3">Save your declaration. Administrators will be notified to reassign this project; you will not be able to submit scores.</Alert>
          </div>
        ) : null}
      </fieldset>

      <fieldset className="space-y-4" disabled={locked || coi === "conflict"}>
        <legend className="sr-only">Scores</legend>
        {criteria.map((c, i) => (
          <div key={c.id} className="grid gap-3 rounded-2xl border border-line bg-white p-5 md:grid-cols-[1fr_140px]">
            <div>
              <p className="font-semibold">{c.name} <span className="text-xs font-normal text-muted">· weight {Number(c.weight)}</span></p>
              {c.description ? <p className="text-sm text-muted">{c.description}</p> : null}
              <label htmlFor={`cm-${c.id}`} className="sr-only">Comment for {c.name}</label>
              <Input id={`cm-${c.id}`} className="mt-2" placeholder="Optional comment" value={scores[i].comment} maxLength={1000} onChange={(e) => setScores((s) => s.map((x, j) => (j === i ? { ...x, comment: e.target.value } : x)))} />
            </div>
            <div>
              <label htmlFor={`sc-${c.id}`} className="block text-xs font-medium text-muted">Score (0–{Number(c.max_score)})</label>
              <Input id={`sc-${c.id}`} type="number" inputMode="decimal" min={0} max={Number(c.max_score)} step={0.5} value={scores[i].score} onChange={(e) => setScores((s) => s.map((x, j) => (j === i ? { ...x, score: e.target.value } : x)))} className="mt-1 text-center font-display text-xl font-bold" />
            </div>
          </div>
        ))}
        <Field label="Overall jury comments" htmlFor="overall"><Textarea id="overall" rows={4} value={comments} onChange={(e) => setComments(e.target.value)} maxLength={4000} /></Field>
      </fieldset>

      <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white/95 p-4 shadow-lg backdrop-blur">
        <p className="text-sm">Weighted score preview: <span className="font-display text-2xl font-bold text-electric">{preview.value.toFixed(2)}</span> / 100 {preview.complete ? "" : <span className="text-xs text-muted">(incomplete)</span>}</p>
        {!locked ? (
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => save(false)} disabled={!!busy}>{busy === "draft" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save draft</Button>
            <Button type="button" variant="accent" onClick={() => { if (window.confirm("Submit the final evaluation? It cannot be edited afterwards unless an administrator reopens it.")) void save(true); }} disabled={!!busy || coi !== "none" || !preview.complete}>
              {busy === "submit" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Submit final evaluation
            </Button>
          </div>
        ) : <span className="text-sm font-semibold text-emerald-700">Final evaluation submitted</span>}
      </div>
    </div>
  );
}
