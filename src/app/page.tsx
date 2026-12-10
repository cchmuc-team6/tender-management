import { redirect } from "next/navigation";
import { currentUser, homeOf } from "@/lib/auth";

export const instant = false;

/** One entry for everyone: signed in goes to the role's home, otherwise to sign-in (DECISIONS.md D10). */
export default async function Start() {
  const user = await currentUser();
  redirect(user ? homeOf(user.role) : "/sign-in");
}
