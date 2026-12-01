import { Crown, UserPlus } from "lucide-react";
import { EmailBadge, InstitutionBadge, InvitationStatusBadge } from "@/components/ui/status";
import { Table, Td, Th } from "@/components/ui/misc";
import type { Invitation, TeamMemberView } from "@/lib/types";

/** The per-member verification overview (Team Leader + up to three members) shown to team members and staff. */
export function MemberVerificationTable({
  members, invitations, actions, maxSlots = 4, minSlots = 2,
}: {
  members: TeamMemberView[]; invitations: Invitation[]; maxSlots?: number; minSlots?: number;
  actions?: (slot: number, member: TeamMemberView | null, invitation: Invitation | null) => React.ReactNode;
}) {
  // Always list filled/invited slots; open slots are shown up to the maximum team size.
  const slots = [1, 2, 3, 4].filter((s) => s <= maxSlots || members.some((m) => m.slot === s) || invitations.some((i) => i.slot === s && i.status === "pending"));
  return (
    <Table>
      <thead>
        <tr><Th>Participant</Th><Th>Role</Th><Th>Email</Th><Th>Institution ID</Th>{actions ? <Th className="text-right">Actions</Th> : null}</tr>
      </thead>
      <tbody>
        {slots.map((slot) => {
          const member = members.find((m) => m.slot === slot) ?? null;
          const invitation = member ? null : invitations.find((i) => i.slot === slot && i.status === "pending") ?? null;
          return (
            <tr key={slot}>
              <Td>
                {member ? (
                  <div>
                    <p className="font-semibold text-ink">{member.profile?.full_name ?? member.email}</p>
                    <p className="text-xs text-muted">{member.email}</p>
                  </div>
                ) : invitation ? (
                  <div>
                    <p className="font-semibold text-ink">{invitation.full_name}</p>
                    <p className="text-xs text-muted">{invitation.email} · invited</p>
                  </div>
                ) : (
                  <p className="flex items-center gap-2 text-muted"><UserPlus className="size-4" /> {slot <= minSlots ? "Open slot (required)" : "Open slot (optional)"}</p>
                )}
              </Td>
              <Td>
                {slot === 1 ? (
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-orange-700"><Crown className="size-4" /> Leader</span>
                ) : (
                  <span className="text-sm">Member {slot}</span>
                )}
              </Td>
              <Td>{member ? <EmailBadge verified={member.verification?.email_status === "verified"} /> : invitation ? <InvitationStatusBadge status="pending" /> : "—"}</Td>
              <Td>{member ? <InstitutionBadge status={member.verification?.institution_status} /> : "—"}</Td>
              {actions ? <Td className="text-right">{actions(slot, member, invitation)}</Td> : null}
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}
