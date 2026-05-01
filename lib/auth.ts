import { getServerSession } from "next-auth";
import { authOptions } from "./authOptions";

export async function getSession() {
  return getServerSession(authOptions);
}

export async function requireAuth() {
  const session = await getSession();
  const user = session?.user as { id?: string; email?: string; name?: string } | undefined;
  if (!user?.id) throw new Error("Unauthorized");
  return user as { id: string; email: string; name?: string };
}
