import { TeamView } from "@/components/ui";
import { VENDOR_TEAM } from "@/lib/demo-data";

export default function VendorTeam() {
  return (
    <TeamView
      role="vendor"
      title="Company team"
      intro="Who works on your bids at Vendor A, and what each person may do."
      members={VENDOR_TEAM.members}
      roles={VENDOR_TEAM.roles}
    />
  );
}
