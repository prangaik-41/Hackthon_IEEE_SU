import { Badge } from "./badge";
import { DOCUMENT_STATUS, INSTITUTION_STATUS, INVITATION_STATUS, PROJECT_STATUS, TEAM_STATUS } from "@/lib/constants";
import type { DocumentStatus, InstitutionStatus, InvitationStatus, ProjectStatus, TeamStatus } from "@/lib/types";

export function TeamStatusBadge({ status }: { status: TeamStatus }) {
  const s = TEAM_STATUS[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
export function InvitationStatusBadge({ status }: { status: InvitationStatus }) {
  const s = INVITATION_STATUS[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
export function InstitutionBadge({ status }: { status: InstitutionStatus | undefined | null }) {
  const s = INSTITUTION_STATUS[status ?? "not_submitted"];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
export function EmailBadge({ verified }: { verified: boolean }) {
  return <Badge tone={verified ? "green" : "amber"}>{verified ? "Verified" : "Pending"}</Badge>;
}
export function DocumentBadge({ status }: { status: DocumentStatus }) {
  const s = DOCUMENT_STATUS[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const s = PROJECT_STATUS[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
