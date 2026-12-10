import { TeamView } from "@/components/ui";
import { OWNER_TEAM } from "@/lib/demo-data";

export default function OwnerTeam() {
  return (
    <TeamView
      role="owner"
      title="Team and roles"
      intro="Who works on tenders at Company ABC, and what each person may do."
      members={OWNER_TEAM.members}
      roles={OWNER_TEAM.roles}
    />
  );
}
