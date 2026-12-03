import { prisma } from "@/lib/db/client";
import { currentUser } from "@/lib/auth/current-user";
import { demoModeEnabled } from "@/lib/auth/session";
import { App } from "./_ui/App";

export const dynamic = "force-dynamic";

/** The personas offered under "Acting as", in display order. */
const PICKER_PERSONAS = ["ops.drivedesk", "reviewer.drivedesk", "admin"];

export default async function Home() {
  const user = await currentUser();
  let personas: { persona: string; displayName: string; role: string; publishers: string[] }[] = [];
  if (demoModeEnabled()) {
    try {
      // The "Acting as" picker offers only DriveDesk's two roles and the platform admin. The other seeded
      // accounts (Metro Daily's ops and reviewer, the deal curator) stay in the database for the API's
      // scope and role tests, but aren't offered in the UI. If one is signed in through the API, it is
      // still shown as the current persona so the page reflects who the server thinks you are.
      const visible = new Set([...PICKER_PERSONAS, ...(user ? [user.persona] : [])]);
      personas = (await prisma.user.findMany({ where: { isDemo: true, persona: { in: [...visible] } }, include: { publishers: true }, orderBy: { id: "asc" } })).map((u) => ({
        persona: u.persona,
        displayName: u.displayName,
        role: u.role,
        publishers: u.publishers.map((p) => p.publisherId),
      }));
    } catch {
      personas = [];
    }
  }
  // DriveDesk's two roles first: they are the ones the workflow needs.
  const order = PICKER_PERSONAS;
  personas.sort((a, b) => (order.indexOf(a.persona) + 1 || 9) - (order.indexOf(b.persona) + 1 || 9));
  return <App personas={personas} initialPersona={user?.persona ?? null} demoMode={demoModeEnabled()} />;
}
