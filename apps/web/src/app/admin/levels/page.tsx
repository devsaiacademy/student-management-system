import { redirect } from "next/navigation";

import { LevelsManager } from "@/components/admin/levels/levels-manager";
import { createTRPCServerCaller } from "@/utils/trpc-server";

export default async function LevelsPage() {
  const trpc = await createTRPCServerCaller();

  const profile = await trpc.auth.getUserProfile();
  if (!profile) {
    redirect("/login?role=parent");
  }

  const [levels, courses] = await Promise.all([
    trpc.levels.list(),
    trpc.courses.list(),
  ]);

  return (
    <LevelsManager
      callerRole={profile.role}
      initialCourses={courses}
      initialLevels={levels}
    />
  );
}
