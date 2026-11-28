-- =====================================================================
-- Initial configuration. No dates, prizes, sponsors or eligibility claims
-- are invented: those remain empty until the organizing committee enters them.
-- =====================================================================
insert into public.event_settings (id) values (1) on conflict (id) do nothing;

insert into public.process_steps (step_no, title, description, icon) values
  (1, 'Create Your Account', 'Sign up with your institutional email address and verify it.', 'UserPlus'),
  (2, 'Build Your Four-Member Team', 'The Team Leader creates the team and invites exactly three members.', 'Users'),
  (3, 'Complete Individual Verification', 'Every innovator verifies their email and uploads institutional proof.', 'ShieldCheck'),
  (4, 'Register Your Project', 'Describe the problem, your solution and the technology behind it.', 'ClipboardList'),
  (5, 'Submit Project Details', 'Upload the abstract, presentation, report and prototype media.', 'Upload'),
  (6, 'Screening and Evaluation', 'Expert jury members evaluate submissions against published criteria.', 'Scale'),
  (7, 'Shortlisting', 'Top projects are shortlisted for the final round.', 'ListChecks'),
  (8, 'Final Exhibition and Innovation Pitch', 'Finalists demonstrate prototypes and pitch to the jury.', 'Presentation'),
  (9, 'Results Announcement', 'Official results are published on the platform.', 'Trophy');

insert into public.timeline_events (key, title, description, sort_order) values
  ('registration_opening', 'Registration Opens', 'Team registration and invitations begin.', 1),
  ('registration_closing', 'Registration Closes', 'Last date to complete four-member team registration.', 2),
  ('verification_deadline', 'Verification Deadline', 'All four members must complete individual verification.', 3),
  ('submission_deadline', 'Project Submission Deadline', 'Final project details and documents are due.', 4),
  ('screening', 'Screening', 'Jury evaluation of submitted projects.', 5),
  ('shortlist', 'Shortlist Announcement', 'Shortlisted teams are announced.', 6),
  ('final_exhibition', 'Final Exhibition', 'Prototype demonstration at the venue.', 7),
  ('innovation_pitch', 'Innovation Pitch', 'Finalists pitch to the expert jury.', 8),
  ('winners', 'Winner Announcement', 'Official results are published.', 9);

insert into public.competition_rounds (name, description, sort_order) values
  ('Screening Round', 'Evaluation of submitted project documentation.', 1),
  ('Final Exhibition & Innovation Pitch', 'Live prototype demonstration and pitch.', 2);

-- Suggested initial weights from the competition brief (editable by administrators).
insert into public.evaluation_criteria (name, description, weight, max_score, sort_order) values
  ('Innovation and Originality', 'Novelty of the idea and approach.', 20, 10, 1),
  ('Problem Identification', 'Clarity and relevance of the problem being solved.', 15, 10, 2),
  ('Technical Implementation', 'Engineering depth, quality and soundness of the solution.', 20, 10, 3),
  ('Feasibility', 'Practicality of building and deploying the solution.', 15, 10, 4),
  ('Practical Impact', 'Social or industrial impact of the solution.', 10, 10, 5),
  ('Scalability', 'Potential to scale beyond the prototype.', 10, 10, 6),
  ('Presentation and Pitch', 'Clarity, structure and persuasiveness of the pitch.', 10, 10, 7);

insert into public.faqs (question, answer, sort_order) values
  ('Who can participate?', 'Eligibility will be announced by the organizing committee. Please check the Rules page and announcements.', 1),
  ('What is the team size?', 'Every team must have exactly four student innovators: one Team Leader and three Team Members.', 2),
  ('Is individual participation allowed?', 'No. Registrations are accepted only for complete, verified four-member teams.', 3),
  ('Can students from different departments participate?', 'This will be confirmed by the organizing committee in the official rules.', 4),
  ('Can students from different institutions participate?', 'This will be confirmed by the organizing committee in the official rules.', 5),
  ('Who can be the team leader?', 'The participant who creates the team automatically becomes the Team Leader and manages the team.', 6),
  ('What documents are required?', 'Each participant uploads a student ID card or other approved institutional proof (PDF, JPG or PNG). Project documents are listed on the Competition page.', 7),
  ('How does verification work?', 'Every member verifies their own email address and uploads institutional proof, which a verification officer reviews manually. Email verification and institutional verification are tracked separately.', 8),
  ('Can team members be changed?', 'The Team Leader can replace members before the configured deadline. After that, changes require approval from the organizers. Every change is recorded in an audit log.', 9),
  ('How do we submit a project?', 'Once the team registration is submitted, the Team Leader completes the project form and uploads documents from the dashboard, then submits the project.', 10),
  ('How will evaluation take place?', 'Assigned expert jury members score each project against the published evaluation criteria and weights.', 11),
  ('How will results be announced?', 'Results are published on the official Results page and announced to participants by email and in-platform notifications.', 12);

insert into public.email_templates (key, description, subject, body_html) values
  ('account_verified', 'Sent after a participant verifies their email.', 'Welcome to {{event_title}}', '<p>Hi {{name}},</p><p>Your email address is verified and your account is active. You can now create a four-member team or accept a team invitation.</p>'),
  ('team_created', 'Sent to the Team Leader after a team is created.', 'Team {{team_name}} created — Team ID {{team_code}}', '<p>Hi {{name}},</p><p>Your team <strong>{{team_name}}</strong> has been created. Your Team ID is <strong>{{team_code}}</strong>.</p><p>Each invited member must accept their invitation and complete their own verification before you can submit the registration.</p>'),
  ('team_invitation', 'Invitation email sent to a prospective team member (contains the secure invitation link).', 'You are invited to join {{team_name}} — {{event_title}}', '<p>Hi {{name}},</p><p><strong>{{leader_name}}</strong> has invited you to join team <strong>{{team_name}}</strong> ({{team_code}}) as Team Member {{slot}}.</p><p>Open the secure link below to review the team, sign in or create an account with this email address, verify your email and confirm your participation. You will not be added to the team unless you accept.</p><p>This invitation expires on {{expires_at}}.</p>'),
  ('invitation_accepted', 'Sent to the Team Leader when a member accepts.', '{{member_name}} joined {{team_name}}', '<p>Hi {{name}},</p><p><strong>{{member_name}}</strong> accepted the invitation to join <strong>{{team_name}}</strong>.</p>'),
  ('invitation_declined', 'Sent to the Team Leader when an invitation is declined.', '{{member_name}} declined the invitation', '<p>Hi {{name}},</p><p><strong>{{member_name}}</strong> declined the invitation to join <strong>{{team_name}}</strong>. You can invite a replacement from your team dashboard.</p>'),
  ('verification_approved', 'Institutional verification approved.', 'Your institutional identity is verified', '<p>Hi {{name}},</p><p>Your student identity document has been reviewed and <strong>approved</strong>.</p>'),
  ('verification_rejected', 'Institutional verification rejected.', 'Institutional verification was not approved', '<p>Hi {{name}},</p><p>Your student identity document was <strong>not approved</strong>.</p><p>Reason: {{reason}}</p><p>Please upload a valid institutional document from your dashboard.</p>'),
  ('verification_resubmission', 'Resubmission requested by a verification officer.', 'Please resubmit your institutional document', '<p>Hi {{name}},</p><p>A verification officer requested a new institutional document.</p><p>Reason: {{reason}}</p>'),
  ('team_fully_verified', 'All four members verified.', 'Your team is fully verified', '<p>Hi {{name}},</p><p>All four innovators in your team are verified. As Team Leader you can now submit the team registration.</p>'),
  ('registration_submitted', 'Team registration submitted.', 'Registration submitted — {{team_code}}', '<p>Hi {{name}},</p><p>The registration for <strong>{{team_name}}</strong> ({{team_code}}) has been submitted and is awaiting review by the organizing committee.</p>'),
  ('team_approved', 'Team registration approved.', 'Team {{team_name}} approved', '<p>Hi {{name}},</p><p>The registration for <strong>{{team_name}}</strong> ({{team_code}}) has been <strong>approved</strong>.</p><p>{{note}}</p>'),
  ('team_rejected', 'Team registration rejected.', 'Team registration update — {{team_code}}', '<p>Hi {{name}},</p><p>The registration for <strong>{{team_name}}</strong> was not approved.</p><p>Reason: {{note}}</p>'),
  ('correction_requested', 'Organizers requested corrections.', 'Correction required — {{team_code}}', '<p>Hi {{name}},</p><p>The organizing committee requested a correction to the registration for <strong>{{team_name}}</strong>:</p><p>{{note}}</p>'),
  ('project_submitted', 'Project submission confirmation.', 'Project submitted — {{submission_code}}', '<p>Hi {{name}},</p><p>The project <strong>{{project_title}}</strong> was submitted.</p><p>Submission ID: <strong>{{submission_code}}</strong> (version {{version}}).</p>'),
  ('deadline_reminder', 'Automatic reminder 48 hours before a deadline.', 'Reminder: {{deadline_name}} deadline approaching', '<p>Hi {{name}},</p><p>The <strong>{{deadline_name}}</strong> deadline is approaching ({{deadline_at}}).</p><p>{{body}}</p>'),
  ('shortlisted', 'Team shortlisted.', 'Your team has been shortlisted', '<p>Hi {{name}},</p><p>Congratulations! <strong>{{project_title}}</strong> has been moved to <strong>{{stage}}</strong>.</p>'),
  ('results_published', 'Results announced.', 'Results announced — {{event_title}}', '<p>Hi {{name}},</p><p>The official results have been published. Visit the results page to view them.</p>'),
  ('certificate_available', 'Certificate issued.', 'Your certificate is ready — {{certificate_code}}', '<p>Hi {{name}},</p><p>Your certificate <strong>{{certificate_code}}</strong> is available in your dashboard.</p>'),
  ('jury_assignment', 'Project assigned to a jury member.', 'New project assigned for evaluation', '<p>Dear {{name}},</p><p>The project <strong>{{project_title}}</strong> has been assigned to you for evaluation.</p>'),
  ('announcement', 'Announcement broadcast.', '{{announcement_title}}', '<p>Hi {{name}},</p><h2>{{announcement_title}}</h2><div>{{announcement_body}}</div>')
on conflict (key) do nothing;
