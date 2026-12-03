// Database acceptance tests: runs the real Supabase migrations in PGlite (embedded
// PostgreSQL) and exercises the competition rules through the same RPCs and RLS
// policies the web application uses.  Run with: npm run test:db
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(here, "..", "..", "supabase", "migrations");
const db = new PGlite();

let passed = 0;
let failed = 0;
const results = [];

function token() {
  const raw = randomBytes(32).toString("base64url");
  return { raw, hash: createHash("sha256").update(raw).digest("hex") };
}

async function asUser(uid, sql, params = []) {
  await db.exec("reset role");
  if (uid === "anon") {
    await db.exec("select set_config('request.jwt.claim.sub', '', false); set role anon;");
  } else {
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid]);
    await db.exec("set role authenticated");
  }
  try {
    return await db.query(sql, params);
  } finally {
    await db.exec("reset role; select set_config('request.jwt.claim.sub', '', false);");
  }
}

async function admin(sql, params = []) {
  await db.exec("reset role");
  return db.query(sql, params);
}

async function test(name, fn) {
  try {
    await fn();
    passed++;
    results.push(`  PASS  ${name}`);
  } catch (e) {
    failed++;
    results.push(`  FAIL  ${name}\n        ${e.message}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function expectError(promise, pattern) {
  try {
    await promise;
  } catch (e) {
    if (pattern && !pattern.test(e.message)) throw new Error(`Unexpected error: ${e.message}`);
    return e.message;
  }
  throw new Error(`Expected an error matching ${pattern}`);
}

async function createUser(email, name, confirmed = true) {
  const r = await admin(
    "insert into auth.users (email, email_confirmed_at, raw_user_meta_data) values ($1, $2, $3) returning id",
    [email, confirmed ? new Date().toISOString() : null, { full_name: name }],
  );
  return r.rows[0].id;
}

function profile(name, enr, extra = {}) {
  return {
    full_name: name, mobile: "9876543210", college: "Sanjivani University", department: "Computer Engineering",
    academic_year: "Third Year", enrollment_no: enr, ...extra,
  };
}

function invite(slot, name, email, sid) {
  const t = token();
  return {
    t,
    payload: {
      slot, full_name: name, email, mobile: "9876500000", college: "Sanjivani University",
      department: "Electronics", academic_year: "Third Year", student_id: sid, token_hash: t.hash,
    },
  };
}

async function uploadIdDoc(uid) {
  const path = `${uid}/${crypto.randomUUID()}.pdf`;
  await admin("insert into storage.objects (bucket_id, name, owner, metadata) values ('verification-documents', $1, $2, $3)",
    [path, uid, { size: 120000, mimetype: "application/pdf" }]);
  const r = await asUser(uid, "select public.register_verification_document($1, 'id.pdf', 'application/pdf', 120000, 'student_id') as id", [path]);
  return { docId: r.rows[0].id, path };
}

async function review(officer, docId, action, reason = null) {
  await asUser(officer, "select public.review_verification_document($1, $2, $3, null)", [docId, action, reason]);
}

async function main() {
  await db.exec(readFileSync(join(here, "supabase-stubs.sql"), "utf8"));
  for (const f of readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort()) {
    try {
      await db.exec(readFileSync(join(migrationsDir, f), "utf8"));
    } catch (e) {
      console.error(`Migration ${f} failed: ${e.message}`);
      process.exit(1);
    }
  }
  console.log("Migrations applied.\n");

  // ---------- Fixtures ----------
  const superAdmin = await createUser("admin@ieee-su.org", "Super Admin");
  const officer = await createUser("officer@ieee-su.org", "Verification Officer");
  const jury1 = await createUser("jury1@ieee-su.org", "Jury One");
  const jury2 = await createUser("jury2@ieee-su.org", "Jury Two");
  await admin("update public.users set role = 'super_admin' where id = $1", [superAdmin]);
  await asUser(superAdmin, "select public.admin_set_user_role($1, 'verification_officer')", [officer]);
  await asUser(superAdmin, "select public.admin_set_user_role($1, 'jury')", [jury1]);
  await asUser(superAdmin, "select public.admin_set_user_role($1, 'jury')", [jury2]);
  await asUser(superAdmin, "update public.event_settings set registration_open = true, registration_opens_at = null, registration_closes_at = null, member_change_deadline = null, verification_deadline = null, project_submission_deadline = null, payment_required = false where id = 1");
  const cat = await asUser(superAdmin,
    "insert into public.competition_categories (slug, title, description) values ('smart-systems', 'Smart Systems', 'IoT and embedded') returning id");
  const categoryId = cat.rows[0].id;

  const leader = await createUser("leader@student.edu", "Asha Leader");
  const m2 = await createUser("m2@student.edu", "Bala Member");
  const m3 = await createUser("m3@student.edu", "Chitra Member");
  const m4 = await createUser("m4@student.edu", "Dev Member", false); // unverified email at first
  const leader2 = await createUser("leader2@student.edu", "Esha Leader");
  const stranger = await createUser("stranger@student.edu", "Farhan Stranger");

  const inv2 = invite(2, "Bala Member", "m2@student.edu", "PRN002");
  const inv3 = invite(3, "Chitra Member", "m3@student.edu", "PRN003");
  const inv4 = invite(4, "Dev Member", "m4@student.edu", "PRN004");
  let teamId;
  let teamCode;

  await test("TEST 1  — a student creates a team and receives a unique Team ID", async () => {
    const r = await asUser(leader, "select public.create_team($1, $2, $3) as r", [
      { name: "Innovation-X", category_id: categoryId, college: "Sanjivani University", department: "Computer Engineering", academic_year: "Third Year" },
      profile("Asha Leader", "PRN001"),
      [inv2.payload, inv3.payload, inv4.payload],
    ]);
    teamId = r.rows[0].r.team_id;
    teamCode = r.rows[0].r.team_code;
    assert(teamCode === "IEEE-PEIP-2026-0001", `team code was ${teamCode}`);
    const t = await asUser(leader, "select status from public.teams where id = $1", [teamId]);
    assert(t.rows[0].status === "invitation_pending", `status ${t.rows[0].status}`);
  });

  await test("TEST 2  — the Team Leader invites three additional students", async () => {
    const r = await asUser(leader, "select slot, status from public.team_invitations where team_id = $1 order by slot", [teamId]);
    assert(r.rows.length === 3 && r.rows.every((x) => x.status === "pending"), JSON.stringify(r.rows));
    const info = await asUser("anon", "select public.get_invitation($1) as i", [inv2.t.hash]);
    assert(info.rows[0].i.team_code === teamCode, "invitation lookup by token failed");
    await expectError(asUser(leader, "select token_hash from public.team_invitations where team_id = $1", [teamId]), /permission denied/);
    const bad = await asUser("anon", "select public.get_invitation($1) as i", ["0".repeat(64)]);
    assert(bad.rows[0].i === null, "unknown token must return nothing");
  });

  await test("TEST 4  — a member cannot join without accepting the invitation (and only with the invited email)", async () => {
    const tm = await asUser(m2, "select count(*)::int as n from public.team_members where team_id = $1", [teamId]);
    assert(tm.rows[0].n === 0, "invitee must not see/be in team before accepting");
    const invId = (await admin("select id from public.team_invitations where token_hash = $1", [inv2.t.hash])).rows[0].id;
    await expectError(asUser(stranger, "select public.accept_invitation($1, $2, true)", [invId, profile("Farhan", "PRN999")]), /different email/);
    await expectError(asUser(m2, "select public.accept_invitation($1, $2, false)", [invId, profile("Bala Member", "PRN002")]), /confirm your participation/);
    await expectError(asUser(m2, "insert into public.team_members (team_id, user_id, role, slot) values ($1, $2, 'member', 2)", [teamId, m2]), /permission denied|row-level security/);
    await asUser(m2, "select public.accept_invitation($1, $2, true)", [invId, profile("Bala Member", "PRN002")]);
    const after = await asUser(m2, "select count(*)::int as n from public.team_members where team_id = $1", [teamId]);
    assert(after.rows[0].n === 2, `member count ${after.rows[0].n}`);
  });

  await test("TEST 3  — registration cannot be submitted while an invited member has not yet accepted", async () => {
    const id3 = (await admin("select id from public.team_invitations where token_hash = $1", [inv3.t.hash])).rows[0].id;
    await asUser(m3, "select public.accept_invitation($1, $2, true)", [id3, profile("Chitra Member", "PRN003")]);
    const msg = await expectError(asUser(leader, "select public.submit_team_registration($1)", [teamId]), /not yet eligible/);
    assert(/awaiting a response/.test(msg), msg);
    const t = await admin("select status from public.teams where id = $1", [teamId]);
    assert(t.rows[0].status === "awaiting_member_confirmation", `status ${t.rows[0].status}`);
  });

  await test("Unverified email blocks acceptance; email verification is synced from Supabase Auth", async () => {
    const id4 = (await admin("select id from public.team_invitations where token_hash = $1", [inv4.t.hash])).rows[0].id;
    await expectError(asUser(m4, "select public.accept_invitation($1, $2, true)", [id4, profile("Dev Member", "PRN004")]), /Verify your email/);
    await admin("update auth.users set email_confirmed_at = now() where id = $1", [m4]);
    const v = await admin("select email_status from public.participant_verifications where user_id = $1", [m4]);
    assert(v.rows[0].email_status === "verified", "email status not synced");
    await asUser(m4, "select public.accept_invitation($1, $2, true)", [id4, profile("Dev Member", "PRN004")]);
    const t = await admin("select status from public.teams where id = $1", [teamId]);
    assert(t.rows[0].status === "verification_pending", `status ${t.rows[0].status}`);
  });

  await test("Email verification does NOT imply institutional verification", async () => {
    const r = await admin("select email_status, institution_status from public.participant_verifications where user_id = $1", [m2]);
    assert(r.rows[0].email_status === "verified" && r.rows[0].institution_status === "not_submitted", JSON.stringify(r.rows[0]));
  });

  // Second team for duplicate-prevention scenarios
  const inv2b = invite(2, "Bala Member", "m2@student.edu", "PRN002");
  let team2Id;
  await test("TEST 6  — the same participant cannot join two active teams", async () => {
    await expectError(
      asUser(leader2, "select public.create_team($1, $2, $3)", [
        { name: "Second Team", category_id: categoryId, college: "SU", department: "Mech", academic_year: "Final Year" },
        profile("Esha Leader", "PRN010"), [inv2b.payload]]),
      /already a member of a team/);
    const r = await asUser(leader2, "select public.create_team($1, $2, '[]') as r", [
      { name: "Second Team", category_id: categoryId, college: "SU", department: "Mech", academic_year: "Final Year" },
      profile("Esha Leader", "PRN010")]);
    team2Id = r.rows[0].r.team_id;
    const t = token();
    const pending = invite(2, "Farhan Stranger", "stranger@student.edu", "PRN011");
    pending.payload.token_hash = t.hash;
    await asUser(leader2, "select public.create_invitation($1, 2, $2, $3)", [team2Id, pending.payload, t.hash]);
    await expectError(asUser(leader, "select public.create_team($1, $2, '[]')", [
      { name: "Third Team", category_id: categoryId, college: "SU", department: "Mech", academic_year: "Final Year" },
      profile("Asha Leader", "PRN001")]), /already a member of a team/);
    // Duplicate enrollment / PRN prevented
    await expectError(asUser(stranger, "select public.update_my_profile($1)", [{ enrollment_no: "prn 002" }]), /already registered/);
    // Duplicate team names prevented
    await expectError(asUser(stranger, "select public.create_team($1, $2, '[]')", [
      { name: "innovation-x", category_id: categoryId, college: "SU", department: "Mech", academic_year: "Final Year" },
      profile("Farhan", "PRN011")]), /already taken/);
  });

  await test("Accepting one invitation supersedes other pending invitations for the same email", async () => {
    const leader3 = await createUser("leader3@student.edu", "Gita Leader");
    const r = await asUser(leader3, "select public.create_team($1, $2, $3) as r", [
      { name: "Third Team", category_id: categoryId, college: "SU", department: "Civil", academic_year: "Second Year" },
      profile("Gita Leader", "PRN020"), [invite(2, "Farhan Stranger", "stranger@student.edu", "PRN011").payload]]);
    const team3 = r.rows[0].r.team_id;
    const invA = (await admin("select id from public.team_invitations where team_id = $1", [team2Id])).rows[0].id;
    await asUser(stranger, "select public.accept_invitation($1, $2, true)", [invA, profile("Farhan Stranger", "PRN011")]);
    const other = await admin("select status from public.team_invitations where team_id = $1", [team3]);
    assert(other.rows[0].status === "superseded", `status ${other.rows[0].status}`);
    const invB = (await admin("select id from public.team_invitations where team_id = $1", [team3])).rows[0].id;
    await expectError(asUser(stranger, "select public.accept_invitation($1, $2, true)", [invB, profile("Farhan Stranger", "PRN011")]), /no longer active/);
  });

  let docs = {};
  await test("TEST 5  — an unverified member keeps the team from becoming fully verified", async () => {
    for (const u of [leader, m2, m3, m4]) docs[u] = await uploadIdDoc(u);
    for (const u of [leader, m2, m3]) await review(officer, docs[u].docId, "approve");
    const t = await admin("select status from public.teams where id = $1", [teamId]);
    assert(t.rows[0].status === "partially_verified", `status ${t.rows[0].status}`);
    await expectError(asUser(leader, "select public.submit_team_registration($1)", [teamId]), /3 of 4 institutional identities/);
  });

  await test("TEST 7  — a rejected institutional document can be resubmitted", async () => {
    await expectError(review(officer, docs[m4].docId, "reject"), /reason/);
    await review(officer, docs[m4].docId, "reject", "Document is blurry and unreadable");
    let v = await asUser(m4, "select institution_status, institution_review_reason from public.participant_verifications where user_id = $1", [m4]);
    assert(v.rows[0].institution_status === "rejected", "not rejected");
    const again = await uploadIdDoc(m4);
    v = await admin("select institution_status from public.participant_verifications where user_id = $1", [m4]);
    assert(v.rows[0].institution_status === "pending", "resubmission not pending");
    await expectError(review(m4, again.docId, "approve"), /Verification officer access required/);
    await review(officer, again.docId, "approve");
    const t = await admin("select status from public.teams where id = $1", [teamId]);
    assert(t.rows[0].status === "fully_verified", `status ${t.rows[0].status}`);
  });

  let projectId;
  await test("TEST 8  — the Team Leader submits the project after meeting eligibility", async () => {
    await expectError(asUser(m2, "select public.submit_team_registration($1)", [teamId]), /Only the Team Leader/);
    await asUser(leader, "select public.submit_team_registration($1)", [teamId]);
    const p = await asUser(leader, "select public.save_project($1, $2) as id", [teamId, {
      title: "Smart Irrigation Grid", problem_statement: "Water waste", proposed_solution: "Sensors + ML",
      abstract: "An IoT irrigation system.", methodology: "Prototype with ESP32", development_stage: "working_prototype",
      technologies: ["ESP32", "TensorFlow Lite"],
    }]);
    projectId = p.rows[0].id;
    await expectError(asUser(leader, "select public.submit_project($1)", [projectId]), /abstract file|presentation file/);
    for (const [kind, mime] of [["abstract", "application/pdf"], ["presentation", "application/pdf"]]) {
      const path = `${teamId}/${crypto.randomUUID()}.pdf`;
      await admin("insert into storage.objects (bucket_id, name, metadata) values ('project-files', $1, $2)", [path, { size: 50000 }]);
      await asUser(leader, "select public.register_project_file($1, $2, $3, 'f.pdf', $4, 50000)", [projectId, kind, path, mime]);
    }
    await expectError(asUser(m2, "select public.submit_project($1)", [projectId]), /Only the Team Leader/);
    const s = await asUser(leader, "select public.submit_project($1) as r", [projectId]);
    assert(s.rows[0].r.submission_code === "PEIP-SUB-2026-0001", JSON.stringify(s.rows[0].r));
    const v = await asUser(m3, "select count(*)::int as n from public.project_submissions where project_id = $1", [projectId]);
    assert(v.rows[0].n === 1, "submission history not visible to team");
  });

  await test("Member changes are locked after registration submission (unless an admin unlocks)", async () => {
    await expectError(asUser(leader, "select public.remove_team_member($1, $2, 'test')", [teamId, m4]), /Member changes are closed/);
  });

  await test("TEST 10 — an administrator reviews, approves, rejects and shortlists teams", async () => {
    await expectError(asUser(superAdmin, "select public.admin_review_team($1, 'approve', null)", [team2Id]), /Only submitted/);
    await asUser(superAdmin, "select public.admin_review_team($1, 'request_correction', 'Please fix the department name')", [teamId]);
    let t = await admin("select status from public.teams where id = $1", [teamId]);
    assert(t.rows[0].status === "requires_correction", t.rows[0].status);
    await asUser(leader, "select public.submit_team_registration($1)", [teamId]);
    await asUser(superAdmin, "select public.admin_review_team($1, 'approve', 'Welcome aboard')", [teamId]);
    await asUser(superAdmin, "select public.admin_review_team($1, 'reject', 'Incomplete team composition')", [team2Id]);
    t = await admin("select (select status from public.teams where id = $1) a, (select status from public.teams where id = $2) b", [teamId, team2Id]);
    assert(t.rows[0].a === "approved" && t.rows[0].b === "rejected", JSON.stringify(t.rows[0]));
    await asUser(superAdmin, "select public.admin_update_project($1, $2)", [projectId, { status: "shortlisted" }]);
    const s = await admin("select is_shortlisted from public.teams where id = $1", [teamId]);
    assert(s.rows[0].is_shortlisted === true, "not shortlisted");
    const mails = await admin("select count(*)::int n from public.email_outbox where template_key = 'shortlisted'");
    assert(mails.rows[0].n === 4, `expected 4 shortlist emails, got ${mails.rows[0].n}`);
  });

  await test("TEST 9  — a jury member cannot access an unassigned project", async () => {
    const round = (await admin("select id from public.competition_rounds order by sort_order limit 1")).rows[0].id;
    const a = await asUser(superAdmin, "select public.admin_assign_jury($1, $2, $3) as id", [jury1, projectId, round]);
    const assignmentId = a.rows[0].id;
    const seen1 = await asUser(jury1, "select count(*)::int n from public.projects where id = $1", [projectId]);
    const seen2 = await asUser(jury2, "select count(*)::int n from public.projects where id = $1", [projectId]);
    assert(seen1.rows[0].n === 1 && seen2.rows[0].n === 0, `jury1 ${seen1.rows[0].n}, jury2 ${seen2.rows[0].n}`);
    const files2 = await asUser(jury2, "select count(*)::int n from storage.objects where bucket_id = 'project-files'");
    assert(files2.rows[0].n === 0, "unassigned jury can see project files");
    await expectError(asUser(jury2, "select public.save_evaluation($1, '[]', null, true, false, null, false)", [assignmentId]), /not assigned/);
    const crit = (await admin("select id, max_score from public.evaluation_criteria order by sort_order")).rows;
    const scores = crit.map((c) => ({ criterion_id: c.id, score: 8 }));
    await expectError(asUser(jury1, "select public.save_evaluation($1, $2, 'ok', false, false, null, true)", [assignmentId, scores]), /conflict-of-interest/);
    const r = await asUser(jury1, "select public.save_evaluation($1, $2, 'Strong prototype', true, false, null, true) as r", [assignmentId, scores]);
    assert(Number(r.rows[0].r.weighted_score) === 80, `weighted ${r.rows[0].r.weighted_score}`);
    const other = await asUser(jury2, "select count(*)::int n from public.evaluations");
    assert(other.rows[0].n === 0, "other jury scores leaked");
    const rank = await asUser(superAdmin, "select overall_rank, average_score from public.project_rankings(null) where project_id = $1", [projectId]);
    assert(Number(rank.rows[0].overall_rank) === 1, "ranking failed");
  });

  await test("TEST 11 — public results stay hidden until officially published", async () => {
    await asUser(superAdmin, "select public.admin_upsert_result($1, 1, 'Winner', null)", [projectId]);
    let r = await asUser("anon", "select count(*)::int n from public.public_results()");
    let d = await asUser("anon", "select count(*)::int n from public.results");
    assert(r.rows[0].n === 0 && d.rows[0].n === 0, "results visible before publishing");
    await asUser(superAdmin, "select public.admin_publish_results(true)");
    r = await asUser("anon", "select * from public.public_results()");
    assert(r.rows.length === 1 && r.rows[0].team_name === "Innovation-X", JSON.stringify(r.rows));
  });

  await test("TEST 12 — a certificate ID can be verified publicly", async () => {
    await expectError(asUser(superAdmin, "select public.issue_certificates($1, 'participation', null, null)", [team2Id]), /approved teams/);
    const n = await asUser(superAdmin, "select public.issue_certificates($1, 'participation', null, null) as n", [teamId]);
    assert(n.rows[0].n === 4, `issued ${n.rows[0].n}`);
    const code = (await asUser(m3, "select certificate_code from public.certificates")).rows[0].certificate_code;
    const own = await asUser(m3, "select count(*)::int n from public.certificates");
    assert(own.rows[0].n === 1, "member should only see own certificate");
    const v = await asUser("anon", "select public.verify_certificate($1) as v", [code.toLowerCase()]);
    assert(v.rows[0].v.found && v.rows[0].v.valid && v.rows[0].v.recipient_name === "Chitra Member", JSON.stringify(v.rows[0].v));
    const bad = await asUser("anon", "select public.verify_certificate('PEIP-CERT-2026-NOPE') as v");
    assert(bad.rows[0].v.found === false, "fake certificate verified");
  });

  await test("TEST 13 — a team member cannot use administrator functionality", async () => {
    await expectError(asUser(m2, "select public.admin_stats()"), /Staff access required/);
    await expectError(asUser(m2, "select public.admin_review_team($1, 'approve', null)", [teamId]), /Administrator access required/);
    await expectError(asUser(m2, "select public.admin_set_user_role($1, 'super_admin')", [m2]), /Administrator access required/);
    await expectError(asUser(m2, "update public.users set role = 'super_admin' where id = $1", [m2]), /permission denied|not allowed/);
    await expectError(asUser(m2, "update public.event_settings set results_published = false"), /./).catch(() => {});
    const s = await admin("select results_published from public.event_settings");
    assert(s.rows[0].results_published === true, "member changed settings");
    const outbox = await asUser(m2, "select count(*)::int n from public.email_outbox");
    assert(outbox.rows[0].n === 0, "member can read email outbox");
    const audit = await asUser(m2, "select count(*)::int n from public.audit_logs where team_id is distinct from $1", [teamId]);
    assert(audit.rows[0].n === 0, "member can read other audit logs");
  });

  await test("TEST 14 — a participant cannot access another participant's verification documents", async () => {
    const meta = await asUser(m2, "select count(*)::int n from public.verification_documents where user_id <> $1", [m2]);
    const objs = await asUser(m2, "select count(*)::int n from storage.objects where bucket_id = 'verification-documents' and name not like $1", [`${m2}/%`]);
    const own = await asUser(m2, "select count(*)::int n from public.verification_documents where user_id = $1", [m2]);
    const staff = await asUser(officer, "select count(*)::int n from storage.objects where bucket_id = 'verification-documents'");
    assert(meta.rows[0].n === 0 && objs.rows[0].n === 0, "documents leaked to teammate");
    assert(own.rows[0].n === 1 && staff.rows[0].n >= 5, "owner/staff access broken");
  });

  await test("Anonymous visitors cannot read private tables; public RPCs expose approved data only", async () => {
    const t = await asUser("anon", "select count(*)::int n from public.teams");
    const p = await asUser("anon", "select count(*)::int n from public.participant_profiles");
    assert(t.rows[0].n === 0 && p.rows[0].n === 0, "anon can read private data");
    const pub = await asUser("anon", "select public.public_team_info($1) as t", [teamCode]);
    assert(pub.rows[0].t.name === "Innovation-X" && !("members" in pub.rows[0].t), "public team page wrong");
    const rej = await asUser("anon", "select public.public_team_info('IEEE-PEIP-2026-0002') as t");
    assert(rej.rows[0].t === null, "non-approved team exposed");
  });

  await test("Deadlines and registration lock are enforced server-side", async () => {
    const late = await createUser("late@student.edu", "Late Student");
    await asUser(superAdmin, "update public.event_settings set registration_closes_at = now() - interval '1 minute' where id = 1");
    await expectError(asUser(late, "select public.create_team($1, $2, '[]')", [
      { name: "Late Team", category_id: categoryId, college: "SU", department: "IT", academic_year: "First Year" },
      profile("Late Student", "PRN050")]), /registration is currently closed/);
    await asUser(superAdmin, "update public.event_settings set registration_closes_at = null, registration_open = false where id = 1");
    await expectError(asUser(late, "select public.create_team($1, $2, '[]')", [
      { name: "Late Team", category_id: categoryId, college: "SU", department: "IT", academic_year: "First Year" },
      profile("Late Student", "PRN050")]), /registration is currently closed/);
  });

  await test("Rate limiter blocks after the configured number of attempts", async () => {
    let last = true;
    for (let i = 0; i < 4; i++) last = (await asUser("anon", "select public.check_rate_limit('login:1.2.3.4', 3, 600) as ok")).rows[0].ok;
    assert(last === false, "rate limit not enforced");
  });

  await test("Every membership change is recorded in the audit log", async () => {
    const r = await asUser(leader, "select action from public.audit_logs where team_id = $1 order by id", [teamId]);
    const actions = r.rows.map((x) => x.action);
    for (const a of ["team.created", "invitation.sent", "invitation.accepted", "member.added", "team.registration_submitted", "team.approve"]) {
      assert(actions.includes(a), `missing audit action ${a}`);
    }
  });

  await test("Team size — 2 to 4 innovators: solo refused, 2-member team accepted, more than 4 refused, limits configurable", async () => {
    await asUser(superAdmin, "update public.event_settings set registration_open = true, registration_closes_at = null, member_change_deadline = null where id = 1");
    const soloLeader = await createUser("solo@student.edu", "Hari Solo");
    const pairMember = await createUser("pair@student.edu", "Isha Pair");
    const team = { category_id: categoryId, college: "SU", department: "E&TC", academic_year: "Second Year" };
    // More than four innovators can never be created.
    const many = [2, 3, 4, 5].map((slot) => invite(slot, `Extra ${slot}`, `extra${slot}@student.edu`, `PRNX0${slot}`).payload);
    await expectError(asUser(soloLeader, "select public.create_team($1, $2, $3)", [{ ...team, name: "Too Many" }, profile("Hari Solo", "PRN030"), many]), /at most 3 members/);
    // A leader alone is a draft team and cannot submit.
    const r = await asUser(soloLeader, "select public.create_team($1, $2, '[]') as r", [{ ...team, name: "Duo Team" }, profile("Hari Solo", "PRN030")]);
    const duoId = r.rows[0].r.team_id;
    let s = await admin("select status from public.teams where id = $1", [duoId]);
    assert(s.rows[0].status === "draft", `status ${s.rows[0].status}`);
    const soloMsg = await expectError(asUser(soloLeader, "select public.submit_team_registration($1)", [duoId]), /not yet eligible/);
    assert(/needs 2 to 4 student innovators/.test(soloMsg), soloMsg);
    // Invite one member -> a two-member team.
    const t = token();
    const pair = invite(2, "Isha Pair", "pair@student.edu", "PRN031");
    pair.payload.token_hash = t.hash;
    await asUser(soloLeader, "select public.create_invitation($1, 2, $2, $3)", [duoId, pair.payload, t.hash]);
    const invId = (await admin("select id from public.team_invitations where team_id = $1 and status = 'pending'", [duoId])).rows[0].id;
    await asUser(pairMember, "select public.accept_invitation($1, $2, true)", [invId, profile("Isha Pair", "PRN031")]);
    s = await admin("select status from public.teams where id = $1", [duoId]);
    assert(s.rows[0].status === "verification_pending", `status ${s.rows[0].status}`);
    for (const u of [soloLeader, pairMember]) {
      const doc = await uploadIdDoc(u);
      await review(officer, doc.docId, "approve");
    }
    s = await admin("select status from public.teams where id = $1", [duoId]);
    assert(s.rows[0].status === "fully_verified", `status ${s.rows[0].status}`);
    const e = await asUser(soloLeader, "select public.team_eligibility($1) as e", [duoId]);
    assert(e.rows[0].e.eligible === true && e.rows[0].e.members === 2, JSON.stringify(e.rows[0].e));
    await asUser(soloLeader, "select public.submit_team_registration($1)", [duoId]);
    s = await admin("select status from public.teams where id = $1", [duoId]);
    assert(s.rows[0].status === "registration_submitted", `status ${s.rows[0].status}`);
    // Limits are configurable within 2..4 and enforced by the database.
    await expectError(asUser(superAdmin, "update public.event_settings set team_size = 5 where id = 1"), /check constraint|violates/);
    await expectError(asUser(superAdmin, "update public.event_settings set min_team_size = 3, team_size = 2 where id = 1"), /check constraint|violates/);
    await expectError(asUser(superAdmin, "update public.event_settings set min_team_size = 1 where id = 1"), /check constraint|violates/);
    await asUser(superAdmin, "update public.event_settings set team_size = 3 where id = 1");
    const leader4 = await createUser("leader4@student.edu", "Jay Leader");
    const r4 = await asUser(leader4, "select public.create_team($1, $2, '[]') as r", [{ ...team, name: "Capped Team" }, profile("Jay Leader", "PRN040")]);
    const t4 = token();
    const slot4 = invite(4, "Kiran Four", "kiran4@student.edu", "PRN044");
    slot4.payload.token_hash = t4.hash;
    await expectError(asUser(leader4, "select public.create_invitation($1, 4, $2, $3)", [r4.rows[0].r.team_id, slot4.payload, t4.hash]), /at most 3 student innovators/);
    await asUser(superAdmin, "update public.event_settings set team_size = 4, min_team_size = 2 where id = 1");
  });

  await test("Registration fee — one UPI payment per team (₹349 IEEE / ₹399 non-IEEE), verified before registration", async () => {
    await asUser(superAdmin, "update public.event_settings set registration_open = true, registration_opens_at = null, registration_closes_at = null, member_change_deadline = null, payment_required = true where id = 1");
    const payLeader = await createUser("payleader@student.edu", "Kavya Payer");
    const payMember = await createUser("paymember@student.edu", "Lokesh Member");
    const r = await asUser(payLeader, "select public.create_team($1, $2, $3) as r", [
      { name: "Fee Team", category_id: categoryId, college: "SU", department: "Mechanical", academic_year: "Third Year" },
      profile("Kavya Payer", "PRN060"), [invite(2, "Lokesh Member", "paymember@student.edu", "PRN061").payload]]);
    const feeTeam = r.rows[0].r.team_id;
    const invId = (await admin("select id from public.team_invitations where team_id = $1", [feeTeam])).rows[0].id;
    await asUser(payMember, "select public.accept_invitation($1, $2, true)", [invId, profile("Lokesh Member", "PRN061")]);
    for (const u of [payLeader, payMember]) await review(officer, (await uploadIdDoc(u)).docId, "approve");
    const status = await admin("select status from public.teams where id = $1", [feeTeam]);
    assert(status.rows[0].status === "fully_verified", `status ${status.rows[0].status}`);
    // Registration is blocked until the fee is verified
    const blocked = await expectError(asUser(payLeader, "select public.submit_team_registration($1)", [feeTeam]), /not yet eligible/);
    assert(/registration fee has not been paid/.test(blocked), blocked);

    const proof = () => `${feeTeam}/${crypto.randomUUID()}.png`;
    const submit = (uid, category, no, utr, path = proof()) =>
      asUser(uid, "select public.submit_team_payment($1, $2, $3, $4, 'Kavya Payer', $5, 'upi.png', 'image/png') as p", [feeTeam, category, no, utr, path]);
    await expectError(submit(payMember, "non_member", null, "123456789012"), /Only the Team Leader/);
    await expectError(submit(payLeader, "ieee_member", null, "123456789012"), /IEEE membership number/);
    await expectError(submit(payLeader, "non_member", null, "12-34"), /transaction ID/);
    await expectError(submit(payLeader, "non_member", null, "123456789012", `${team2Id}/${crypto.randomUUID()}.png`), /screenshot/);

    // Amount is decided by the server: ₹349 for an IEEE student member Team Leader
    const first = await submit(payLeader, "ieee_member", "9876 5432", "ab12 3456 7890");
    assert(first.rows[0].p.amount === 349, JSON.stringify(first.rows[0].p));
    const row = await admin("select amount, utr, ieee_membership_no, status from public.team_payments where team_id = $1", [feeTeam]);
    assert(row.rows[0].utr === "AB1234567890" && row.rows[0].ieee_membership_no === "98765432" && row.rows[0].status === "pending", JSON.stringify(row.rows[0]));
    const pendingMsg = await expectError(asUser(payLeader, "select public.submit_team_registration($1)", [feeTeam]), /not yet eligible/);
    assert(/awaiting verification/.test(pendingMsg), pendingMsg);

    // The same UTR cannot be reused by another team
    const otherLeader = await createUser("otherpay@student.edu", "Meera Other");
    const other = await asUser(otherLeader, "select public.create_team($1, $2, '[]') as r", [
      { name: "Other Fee Team", category_id: categoryId, college: "SU", department: "Civil", academic_year: "Second Year" }, profile("Meera Other", "PRN062")]);
    const otherTeam = other.rows[0].r.team_id;
    await expectError(asUser(otherLeader, "select public.submit_team_payment($1, 'non_member', null, 'AB1234567890', 'Meera', $2, 'x.png', 'image/png')", [otherTeam, `${otherTeam}/${crypto.randomUUID()}.png`]), /already been submitted by another team/);

    // Visibility: team members and staff only
    const seenByMember = await asUser(payMember, "select count(*)::int n from public.team_payments where team_id = $1", [feeTeam]);
    const seenByStranger = await asUser(stranger, "select count(*)::int n from public.team_payments where team_id = $1", [feeTeam]);
    const seenByOfficer = await asUser(officer, "select count(*)::int n from public.team_payments where team_id = $1", [feeTeam]);
    assert(seenByMember.rows[0].n === 1 && seenByStranger.rows[0].n === 0 && seenByOfficer.rows[0].n === 1, "payment visibility");
    await expectError(asUser(payLeader, "update public.team_payments set status = 'verified' where team_id = $1", [feeTeam]).then((res) => {
      if (res.affectedRows) throw new Error("direct update allowed");
      throw new Error("permission denied (no rows)");
    }), /permission denied|row-level security/);

    // Review: participants cannot verify; rejection needs a reason; leader can resubmit
    const paymentId = (await admin("select id from public.team_payments where team_id = $1", [feeTeam])).rows[0].id;
    await expectError(asUser(payLeader, "select public.review_team_payment($1, 'verify', null)", [paymentId]), /Only verification officers/);
    await expectError(asUser(officer, "select public.review_team_payment($1, 'reject', null)", [paymentId]), /reason/);
    await asUser(officer, "select public.review_team_payment($1, 'reject', 'UTR not found in the statement')", [paymentId]);
    const rejectedMsg = await expectError(asUser(payLeader, "select public.submit_team_registration($1)", [feeTeam]), /not yet eligible/);
    assert(/was rejected/.test(rejectedMsg), rejectedMsg);
    const second = await submit(payLeader, "non_member", null, "AB1234567890");
    assert(second.rows[0].p.amount === 399, JSON.stringify(second.rows[0].p));
    await asUser(officer, "select public.review_team_payment($1, 'verify', null)", [paymentId]);
    await expectError(submit(payLeader, "non_member", null, "999999999999"), /already verified/);
    const notes = await admin("select count(*)::int n from public.notifications where kind = 'payment' and user_id = $1", [payMember]);
    assert(notes.rows[0].n >= 3, `payment notifications ${notes.rows[0].n}`);
    const audit = await admin("select count(*)::int n from public.audit_logs where team_id = $1 and action like 'payment.%'", [feeTeam]);
    assert(audit.rows[0].n === 4, `payment audit ${audit.rows[0].n}`);

    // Verified payment + verified members -> registration can be submitted
    await asUser(payLeader, "select public.submit_team_registration($1)", [feeTeam]);
    const done = await admin("select status from public.teams where id = $1", [feeTeam]);
    assert(done.rows[0].status === "registration_submitted", `status ${done.rows[0].status}`);
    await asUser(superAdmin, "update public.event_settings set payment_required = false where id = 1");
  });

  await test("IEEE INNOVATE 2K26 schedule: Round 1 Registration (4–18 Dec, open now) → Round 2 (18–22 Dec) → Round 3 Grand Finale offline (27 Dec)", async () => {
    const r = await asUser("anon", "select round_no, mode, to_char(starts_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD') s, to_char(ends_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD') e from public.competition_rounds where is_active order by sort_order");
    assert(
      r.rows.map((x) => `${x.round_no}:${x.mode}:${x.s}:${x.e}`).join(",") === "1:registration:2026-12-04:2026-12-18,2:submission:2026-12-18:2026-12-22,3:offline:2026-12-27:null",
      JSON.stringify(r.rows),
    );
    const finale = await asUser("anon", "select to_char(starts_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD') d from public.timeline_events where key = 'final_exhibition'");
    assert(finale.rows[0].d === "2026-12-27", JSON.stringify(finale.rows));
    const faq = await asUser("anon", "select count(*)::int n from public.faqs where question = 'What are the competition rounds and dates?'");
    assert(faq.rows[0].n === 1, "rounds FAQ");
    const ev = await asUser("anon", "select count(*)::int n from public.past_events");
    assert(ev.rows[0].n === 7, `events ${ev.rows[0].n}`);
    await expectError(asUser(m2, "insert into public.past_events (slug, title) values ('x-event', 'X')"), /row-level security|permission denied/);
    const contacts = await asUser("anon", "select jsonb_array_length(student_contacts) n, student_contacts->0->>'name' first from public.event_settings");
    assert(contacts.rows[0].n === 5 && contacts.rows[0].first === "Sakshi Rothe", JSON.stringify(contacts.rows[0]));
    const brand = await asUser("anon", "select event_title, event_subtitle from public.event_settings");
    assert(brand.rows[0].event_title === "IEEE INNOVATE 2K26" && brand.rows[0].event_subtitle.startsWith("Section-Level"), JSON.stringify(brand.rows[0]));
    const domains = await asUser("anon", "select count(*)::int n from public.competition_categories where is_active and slug in ('agriculture-agritech','open-innovation','water-resource-management')");
    const allDomains = await asUser("anon", "select count(*)::int n from public.competition_categories where is_active and slug <> 'smart-systems'");
    assert(domains.rows[0].n === 3 && allDomains.rows[0].n === 12, `domains ${allDomains.rows[0].n}`);
    const stage = await asUser("anon", "select current_stage from public.event_settings");
    assert(stage.rows[0].current_stage === 0, "stage");
  });

  console.log(results.join("\n"));
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
