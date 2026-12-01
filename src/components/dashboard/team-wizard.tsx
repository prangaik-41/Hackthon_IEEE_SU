"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Copy, Crown, Loader2, Plus, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Button, buttonClass } from "@/components/ui/button";
import { Alert } from "@/components/ui/misc";
import { ACADEMIC_YEARS } from "@/lib/constants";
import { fieldErrors, leaderSchema, memberSchema, teamSchema } from "@/lib/validation";
import { createTeamAction } from "@/app/dashboard/actions";
import { cn } from "@/lib/utils";

type Team = { name: string; category_id: string; college: string; department: string; academic_year: string; description: string };
type Leader = { full_name: string; personal_email: string; mobile: string; college: string; department: string; academic_year: string; enrollment_no: string; linkedin_url: string };
type Member = { full_name: string; email: string; mobile: string; college: string; department: string; academic_year: string; student_id: string; linkedin_url: string };
type State = { step: number; team: Team; leader: Leader; members: Member[] };

const STORAGE_KEY = "peip-team-wizard-v2";
const STEPS = [
  { title: "Team information", icon: Users },
  { title: "Team Leader", icon: Crown },
  { title: "Team members", icon: UserPlus },
  { title: "Review & create", icon: CheckCircle2 },
  { title: "Verification", icon: ShieldCheck },
];

const emptyMember = (): Member => ({ full_name: "", email: "", mobile: "", college: "", department: "", academic_year: "", student_id: "", linkedin_url: "" });

export function TeamWizard({
  accountEmail, accountName, categories, profile, minTeamSize = 2, maxTeamSize = 4,
}: {
  accountEmail: string;
  accountName: string;
  categories: { id: string; title: string }[];
  profile: Partial<Leader>;
  /** Team size limits including the Team Leader (configured by the organizers, 2–4). */
  minTeamSize?: number;
  maxTeamSize?: number;
}) {
  const minMembers = Math.max(1, minTeamSize - 1);
  const maxMembers = Math.max(minMembers, maxTeamSize - 1);
  const initial: State = useMemo(() => ({
    step: 0,
    team: { name: "", category_id: "", college: profile.college ?? "", department: profile.department ?? "", academic_year: profile.academic_year ?? "", description: "" },
    leader: {
      full_name: profile.full_name || accountName, personal_email: profile.personal_email ?? "", mobile: profile.mobile ?? "",
      college: profile.college ?? "", department: profile.department ?? "", academic_year: profile.academic_year ?? "",
      enrollment_no: profile.enrollment_no ?? "", linkedin_url: profile.linkedin_url ?? "",
    },
    members: Array.from({ length: minMembers }, emptyMember),
  }), [profile, accountName, minMembers]);

  const [state, setState] = useState<State>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ team_code: string; emailed: number; manualLinks: { email: string; url: string }[] } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  // Preserve input between steps and across reloads (session only; nothing sensitive like passwords).
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const restored = { ...initial, ...JSON.parse(saved) } as State;
        const members = (Array.isArray(restored.members) ? restored.members : []).slice(0, maxMembers);
        while (members.length < minMembers) members.push(emptyMember());
        setState({ ...restored, members });
      }
    } catch {}
  }, [initial, minMembers, maxMembers]);
  useEffect(() => {
    if (!done) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, done]);

  const setTeam = (k: keyof Team, v: string) => setState((s) => ({ ...s, team: { ...s.team, [k]: v } }));
  const setLeader = (k: keyof Leader, v: string) => setState((s) => ({ ...s, leader: { ...s.leader, [k]: v } }));
  const setMember = (i: number, k: keyof Member, v: string) =>
    setState((s) => ({ ...s, members: s.members.map((m, j) => (j === i ? { ...m, [k]: v } : m)) }));
  const addMember = () =>
    setState((s) => (s.members.length >= maxMembers ? s : { ...s, members: [...s.members, emptyMember()] }));
  const removeMember = (i: number) => {
    setState((s) => (s.members.length <= minMembers ? s : { ...s, members: s.members.filter((_, j) => j !== i) }));
    setErrors({});
  };
  const teamSize = state.members.length + 1;

  function validate(step: number): boolean {
    let errs: Record<string, string> = {};
    if (step === 0) {
      const r = teamSchema.safeParse(state.team);
      if (!r.success) errs = Object.fromEntries(Object.entries(fieldErrors(r.error)).map(([k, v]) => [`team.${k}`, v]));
      if (categories.length && !state.team.category_id) errs["team.category_id"] = "Select a competition domain.";
    }
    if (step === 1) {
      const r = leaderSchema.safeParse(state.leader);
      if (!r.success) errs = Object.fromEntries(Object.entries(fieldErrors(r.error)).map(([k, v]) => [`leader.${k}`, v]));
    }
    if (step === 2) {
      state.members.forEach((m, i) => {
        const r = memberSchema.safeParse(m);
        if (!r.success) Object.entries(fieldErrors(r.error)).forEach(([k, v]) => (errs[`m${i}.${k}`] = v));
      });
      const emails = state.members.map((m) => m.email.trim().toLowerCase());
      emails.forEach((e, i) => {
        if (e && e === accountEmail.toLowerCase()) errs[`m${i}.email`] = "This is your own email — invite another student.";
        if (e && emails.indexOf(e) !== i) errs[`m${i}.email`] = "Each member needs a different email.";
      });
      const ids = [state.leader.enrollment_no, ...state.members.map((m) => m.student_id)].map((v) => v.replace(/\s/g, "").toUpperCase());
      ids.slice(1).forEach((v, i) => {
        if (v && ids.indexOf(v) !== i + 1) errs[`m${i}.student_id`] = "Student IDs must be unique within the team.";
      });
    }
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast.error("Please fix the highlighted fields.");
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return false;
    }
    return true;
  }

  const next = () => validate(state.step) && setState((s) => ({ ...s, step: s.step + 1 }));
  const back = () => setState((s) => ({ ...s, step: Math.max(0, s.step - 1) }));

  async function submit() {
    if (![0, 1, 2].every((s) => validate(s))) return;
    setSubmitting(true);
    setServerError(null);
    const res = await createTeamAction({ team: state.team, leader: state.leader, members: state.members });
    setSubmitting(false);
    if (!res.ok) {
      setServerError(res.error);
      toast.error(res.error);
      return;
    }
    sessionStorage.removeItem(STORAGE_KEY);
    setDone(res.data!);
    setState((s) => ({ ...s, step: 4 }));
    toast.success(res.message);
  }

  const err = (k: string) => errors[k];
  const inv = (k: string) => (errors[k] ? true : undefined);

  return (
    <div>
      <ol className="mb-8 grid grid-cols-5 gap-2" aria-label="Registration progress">
        {STEPS.map((s, i) => {
          const active = state.step === i;
          const complete = state.step > i;
          return (
            <li key={s.title} className="flex flex-col items-center gap-2 text-center" aria-current={active ? "step" : undefined}>
              <span className={cn("grid size-10 place-items-center rounded-full border-2 transition", complete ? "border-emerald-500 bg-emerald-500 text-white" : active ? "border-electric bg-electric text-white shadow-lg shadow-electric/30" : "border-line bg-white text-muted")}>
                {complete ? <Check className="size-5" /> : <s.icon className="size-4.5" />}
              </span>
              <span className={cn("hidden text-xs font-medium sm:block", active ? "text-ink" : "text-muted")}>{s.title}</span>
            </li>
          );
        })}
      </ol>
      <p className="sr-only" aria-live="polite">Step {state.step + 1} of 5: {STEPS[state.step].title}</p>

      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-8">
        {state.step === 0 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <h2 className="text-xl font-bold sm:col-span-2">Step 1 · Team information</h2>
            <Field label="Team name" htmlFor="t-name" required error={err("team.name")} className="sm:col-span-2" hint="3–60 characters. Must be unique.">
              <Input id="t-name" value={state.team.name} onChange={(e) => setTeam("name", e.target.value)} aria-invalid={inv("team.name")} maxLength={60} />
            </Field>
            <Field label="Competition domain" htmlFor="t-cat" required={categories.length > 0} error={err("team.category_id")} className="sm:col-span-2" hint={categories.length ? undefined : "Domains have not been announced yet; you can select one later."}>
              <Select id="t-cat" value={state.team.category_id} onChange={(e) => setTeam("category_id", e.target.value)} aria-invalid={inv("team.category_id")} disabled={!categories.length}>
                <option value="">{categories.length ? "Select a domain" : "To be announced"}</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </Select>
            </Field>
            <Field label="College / University" htmlFor="t-college" required error={err("team.college")}>
              <Input id="t-college" value={state.team.college} onChange={(e) => setTeam("college", e.target.value)} aria-invalid={inv("team.college")} />
            </Field>
            <Field label="Department" htmlFor="t-dept" required error={err("team.department")}>
              <Input id="t-dept" value={state.team.department} onChange={(e) => setTeam("department", e.target.value)} aria-invalid={inv("team.department")} />
            </Field>
            <Field label="Academic year" htmlFor="t-year" required error={err("team.academic_year")}>
              <Select id="t-year" value={state.team.academic_year} onChange={(e) => setTeam("academic_year", e.target.value)} aria-invalid={inv("team.academic_year")}>
                <option value="">Select</option>
                {ACADEMIC_YEARS.map((y) => <option key={y}>{y}</option>)}
              </Select>
            </Field>
            <Field label="Team description" htmlFor="t-desc" error={err("team.description")} className="sm:col-span-2">
              <Textarea id="t-desc" value={state.team.description} onChange={(e) => setTeam("description", e.target.value)} maxLength={600} />
            </Field>
          </div>
        )}

        {state.step === 1 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <h2 className="text-xl font-bold">Step 2 · Team Leader</h2>
              <p className="mt-1 text-sm text-muted">As the creator of this team you become the Team Leader and are responsible for managing it.</p>
            </div>
            <Field label="Full name" htmlFor="l-name" required error={err("leader.full_name")}>
              <Input id="l-name" value={state.leader.full_name} onChange={(e) => setLeader("full_name", e.target.value)} aria-invalid={inv("leader.full_name")} autoComplete="name" />
            </Field>
            <Field label="Institutional email" htmlFor="l-email" required hint="Your verified account email.">
              <Input id="l-email" value={accountEmail} readOnly disabled />
            </Field>
            <Field label="Personal email" htmlFor="l-pemail" error={err("leader.personal_email")}>
              <Input id="l-pemail" type="email" value={state.leader.personal_email} onChange={(e) => setLeader("personal_email", e.target.value)} aria-invalid={inv("leader.personal_email")} />
            </Field>
            <Field label="Mobile number" htmlFor="l-mobile" required error={err("leader.mobile")}>
              <Input id="l-mobile" type="tel" value={state.leader.mobile} onChange={(e) => setLeader("mobile", e.target.value)} aria-invalid={inv("leader.mobile")} autoComplete="tel" />
            </Field>
            <Field label="College / University" htmlFor="l-college" required error={err("leader.college")}>
              <Input id="l-college" value={state.leader.college} onChange={(e) => setLeader("college", e.target.value)} aria-invalid={inv("leader.college")} />
            </Field>
            <Field label="Department" htmlFor="l-dept" required error={err("leader.department")}>
              <Input id="l-dept" value={state.leader.department} onChange={(e) => setLeader("department", e.target.value)} aria-invalid={inv("leader.department")} />
            </Field>
            <Field label="Academic year" htmlFor="l-year" required error={err("leader.academic_year")}>
              <Select id="l-year" value={state.leader.academic_year} onChange={(e) => setLeader("academic_year", e.target.value)} aria-invalid={inv("leader.academic_year")}>
                <option value="">Select</option>
                {ACADEMIC_YEARS.map((y) => <option key={y}>{y}</option>)}
              </Select>
            </Field>
            <Field label="Student enrollment / PRN number" htmlFor="l-prn" required error={err("leader.enrollment_no")}>
              <Input id="l-prn" value={state.leader.enrollment_no} onChange={(e) => setLeader("enrollment_no", e.target.value)} aria-invalid={inv("leader.enrollment_no")} className="uppercase" />
            </Field>
            <Field label="LinkedIn profile" htmlFor="l-li" error={err("leader.linkedin_url")} className="sm:col-span-2">
              <Input id="l-li" type="url" placeholder="https://www.linkedin.com/in/…" value={state.leader.linkedin_url} onChange={(e) => setLeader("linkedin_url", e.target.value)} aria-invalid={inv("leader.linkedin_url")} />
            </Field>
          </div>
        )}

        {state.step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold">Step 3 · Add your team members</h2>
              <p className="mt-1 text-sm text-muted">
                A team has <strong className="text-ink">{minTeamSize} to {maxTeamSize} student innovators</strong> including you, so invite {minMembers === maxMembers ? minMembers : `${minMembers} to ${maxMembers}`} member{maxMembers > 1 ? "s" : ""}.
                Each member receives a unique, secure invitation link by email and joins only after signing in with that email, verifying it, reviewing the team and accepting.
              </p>
              <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-electric/10 px-3 py-1 text-xs font-semibold text-electric" aria-live="polite">
                <Users className="size-3.5" /> Team size: {teamSize} of {maxTeamSize}
              </p>
            </div>
            {state.members.map((m, i) => (
              <fieldset key={i} className="rounded-2xl border border-line p-4 sm:p-5">
                <legend className="flex items-center gap-3 px-2 text-sm font-semibold text-electric">
                  Team Member {i + 2}
                  {state.members.length > minMembers ? (
                    <button type="button" onClick={() => removeMember(i)} className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-0.5 text-xs font-medium text-muted transition hover:border-red-300 hover:text-red-600" aria-label={`Remove team member ${i + 2}`}>
                      <Trash2 className="size-3.5" /> Remove
                    </button>
                  ) : null}
                </legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Full name" htmlFor={`m${i}-name`} required error={err(`m${i}.full_name`)}>
                    <Input id={`m${i}-name`} value={m.full_name} onChange={(e) => setMember(i, "full_name", e.target.value)} aria-invalid={inv(`m${i}.full_name`)} />
                  </Field>
                  <Field label="Email address" htmlFor={`m${i}-email`} required error={err(`m${i}.email`)}>
                    <Input id={`m${i}-email`} type="email" value={m.email} onChange={(e) => setMember(i, "email", e.target.value)} aria-invalid={inv(`m${i}.email`)} />
                  </Field>
                  <Field label="Mobile number" htmlFor={`m${i}-mobile`} required error={err(`m${i}.mobile`)}>
                    <Input id={`m${i}-mobile`} type="tel" value={m.mobile} onChange={(e) => setMember(i, "mobile", e.target.value)} aria-invalid={inv(`m${i}.mobile`)} />
                  </Field>
                  <Field label="College / University" htmlFor={`m${i}-college`} required error={err(`m${i}.college`)}>
                    <Input id={`m${i}-college`} value={m.college} onChange={(e) => setMember(i, "college", e.target.value)} aria-invalid={inv(`m${i}.college`)} />
                  </Field>
                  <Field label="Department" htmlFor={`m${i}-dept`} required error={err(`m${i}.department`)}>
                    <Input id={`m${i}-dept`} value={m.department} onChange={(e) => setMember(i, "department", e.target.value)} aria-invalid={inv(`m${i}.department`)} />
                  </Field>
                  <Field label="Academic year" htmlFor={`m${i}-year`} required error={err(`m${i}.academic_year`)}>
                    <Select id={`m${i}-year`} value={m.academic_year} onChange={(e) => setMember(i, "academic_year", e.target.value)} aria-invalid={inv(`m${i}.academic_year`)}>
                      <option value="">Select</option>
                      {ACADEMIC_YEARS.map((y) => <option key={y}>{y}</option>)}
                    </Select>
                  </Field>
                  <Field label="Student ID / Enrollment number" htmlFor={`m${i}-sid`} required error={err(`m${i}.student_id`)}>
                    <Input id={`m${i}-sid`} value={m.student_id} onChange={(e) => setMember(i, "student_id", e.target.value)} aria-invalid={inv(`m${i}.student_id`)} className="uppercase" />
                  </Field>
                  <Field label="LinkedIn profile" htmlFor={`m${i}-li`} error={err(`m${i}.linkedin_url`)}>
                    <Input id={`m${i}-li`} type="url" value={m.linkedin_url} onChange={(e) => setMember(i, "linkedin_url", e.target.value)} aria-invalid={inv(`m${i}.linkedin_url`)} />
                  </Field>
                </div>
              </fieldset>
            ))}
            {state.members.length < maxMembers ? (
              <button type="button" onClick={addMember} className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-electric/30 bg-electric/5 p-4 text-sm font-semibold text-electric transition hover:border-electric hover:bg-electric/10">
                <Plus className="size-4" /> Add team member {state.members.length + 2} (optional)
              </button>
            ) : (
              <p className="text-center text-xs text-muted">Maximum team size of {maxTeamSize} reached.</p>
            )}
          </div>
        )}

        {state.step === 3 && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold">Step 4 · Review and create your team</h2>
            <dl className="grid gap-3 rounded-2xl bg-light p-5 text-sm sm:grid-cols-2">
              <div><dt className="text-muted">Team name</dt><dd className="font-semibold">{state.team.name}</dd></div>
              <div><dt className="text-muted">Domain</dt><dd className="font-semibold">{categories.find((c) => c.id === state.team.category_id)?.title ?? "To be selected"}</dd></div>
              <div><dt className="text-muted">Institution</dt><dd className="font-semibold">{state.team.college}</dd></div>
              <div><dt className="text-muted">Department · Year</dt><dd className="font-semibold">{state.team.department} · {state.team.academic_year}</dd></div>
            </dl>
            <ul className="divide-y divide-line rounded-2xl border border-line">
              <li className="flex items-center justify-between gap-3 p-4 text-sm">
                <span><span className="font-semibold">{state.leader.full_name}</span><span className="block text-muted">{accountEmail}</span></span>
                <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-semibold text-orange-700">Leader · joins now</span>
              </li>
              {state.members.map((m, i) => (
                <li key={i} className="flex items-center justify-between gap-3 p-4 text-sm">
                  <span><span className="font-semibold">{m.full_name}</span><span className="block text-muted">{m.email}</span></span>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">Member {i + 2} · invitation</span>
                </li>
              ))}
            </ul>
            <Alert tone="info" title="What happens next">
              A unique Team ID is generated and {state.members.length} invitation email{state.members.length > 1 ? "s are" : " is"} sent. Your {teamSize}-member team becomes eligible for registration submission only when every invited member accepts, all {teamSize} emails are verified and all {teamSize} institutional identities are approved.
            </Alert>
            {serverError ? <Alert tone="error">{serverError}</Alert> : null}
          </div>
        )}

        {state.step === 4 && done && (
          <div className="py-4 text-center">
            <CheckCircle2 className="mx-auto size-14 text-emerald-500" />
            <h2 className="mt-4 text-2xl font-bold">Team created</h2>
            <p className="mt-1 text-muted">Your Team ID</p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-electric">{done.team_code}</p>
            <p className="mx-auto mt-4 max-w-lg text-sm text-muted">
              {done.emailed === state.members.length ? `Invitations were emailed to all ${state.members.length} member${state.members.length > 1 ? "s" : ""}.` : `${done.emailed} of ${state.members.length} invitation emails were sent.`} Next, complete your own institutional verification.
            </p>
            {done.manualLinks.length ? (
              <div className="mx-auto mt-6 max-w-2xl text-left">
                <Alert tone="warning" title="Email delivery is not configured">Share these secure links privately with each member. Each link works only for the invited email address.</Alert>
                <ul className="mt-3 space-y-2">
                  {done.manualLinks.map((l) => (
                    <li key={l.url} className="flex items-center gap-2 rounded-xl border border-line p-3 text-xs">
                      <span className="w-40 shrink-0 truncate font-semibold">{l.email}</span>
                      <code className="flex-1 truncate">{l.url}</code>
                      <button type="button" className={buttonClass("outline", "sm")} onClick={() => navigator.clipboard.writeText(l.url).then(() => toast.success("Link copied"))} aria-label={`Copy link for ${l.email}`}><Copy className="size-3.5" /></button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/dashboard/verification" className={buttonClass("primary")}><ShieldCheck className="size-4" /> Complete my verification</Link>
              <Link href="/dashboard/team" className={buttonClass("outline")}>Go to team dashboard</Link>
            </div>
          </div>
        )}

        {state.step < 4 && (
          <div className="mt-8 flex flex-col-reverse justify-between gap-3 border-t border-line pt-6 sm:flex-row">
            <Button type="button" variant="outline" onClick={back} disabled={state.step === 0 || submitting}><ArrowLeft className="size-4" /> Back</Button>
            {state.step < 3 ? (
              <Button type="button" onClick={next}>Continue <ArrowRight className="size-4" /></Button>
            ) : (
              <Button type="button" variant="accent" onClick={submit} disabled={submitting} aria-busy={submitting}>
                {submitting ? <><Loader2 className="size-4 animate-spin" /> Creating team…</> : <>Create team &amp; send invitations</>}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
