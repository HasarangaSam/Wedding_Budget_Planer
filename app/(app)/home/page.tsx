import { redirect } from "next/navigation";
import { getMyWeddings } from "@/lib/data/wedding";
import { requireUser } from "@/lib/session";

/** After sign-in: open the newest wedding, or start onboarding. */
export default async function HomeRedirect() {
  const user = await requireUser();
  const [first] = await getMyWeddings(user.id);
  redirect(first ? `/w/${String(first.weddingId)}` : "/onboarding");
}
