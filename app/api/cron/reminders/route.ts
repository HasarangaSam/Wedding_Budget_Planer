import { isCronRequest } from "@/lib/cron-auth";
import { runReminderJob } from "@/lib/reminders/job";

export const maxDuration = 60;

/** Daily reminder emails. Vercel Cron calls this at 02:00 UTC (07:30 in Colombo). */
export async function GET(request: Request) {
  if (!isCronRequest(request)) return new Response("Unauthorized", { status: 401 });
  const report = await runReminderJob(new Date());
  console.info("[cron reminders]", JSON.stringify(report)); // counts only, no names or addresses
  return Response.json(report);
}
