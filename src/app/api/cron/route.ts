import { NextResponse } from "next/server";
import { autoSync, publishDue } from "@/lib/scheduler";

// Called by Vercel Cron (vercel.json) or any external scheduler with
//   Authorization: Bearer <CRON_SECRET>
// Publishes due scheduled posts and refreshes every account that hasn't synced in 6 hours, which
// also records the daily follower snapshot used by the growth charts.
export const maxDuration = 300;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }
  await publishDue();
  await autoSync();
  return NextResponse.json({ ok: true });
}
