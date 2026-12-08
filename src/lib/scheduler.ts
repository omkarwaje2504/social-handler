import { sql } from "@/lib/db";
import { publishMedia } from "@/lib/graph";
import type { AccountDoc, ScheduledPostDoc } from "@/lib/models";
import { syncAccount } from "@/lib/sync";

const AUTO_SYNC_HOURS = 6;

/** Publish every scheduled post whose time has come. Each post is claimed atomically. */
export async function publishDue() {
  for (;;) {
    // Claim the next due post; SKIP LOCKED keeps two ticks from publishing the same post.
    const [job] = await sql<ScheduledPostDoc[]>`
      update scheduled_posts set status = 'publishing'
      where id = (
        select id from scheduled_posts
        where status = 'pending' and publish_at <= now()
        order by publish_at limit 1
        for update skip locked
      )
      returning *`;
    if (!job) break;

    const [account] = await sql<AccountDoc[]>`select * from accounts where id = ${job.accountId}`;
    try {
      if (!account) throw new Error("Account no longer connected");
      const igMediaId = await publishMedia({
        igUserId: account.igUserId,
        token: account.accessToken,
        mediaUrl: job.mediaUrl,
        mediaType: job.mediaType,
        caption: job.caption,
      });
      await sql`update scheduled_posts set status = 'published', ig_media_id = ${igMediaId} where id = ${job.id}`;
      await syncAccount(account.id).catch(() => {});
    } catch (e) {
      await sql`update scheduled_posts set status = 'failed', error = ${(e as Error).message} where id = ${job.id}`;
    }
  }
}

/** Keep every account's numbers (and daily snapshots) fresh. limit: at most this many accounts per run. */
export async function autoSync(limit?: number) {
  const cutoff = new Date(Date.now() - AUTO_SYNC_HOURS * 60 * 60 * 1000);
  const stale = await sql<{ id: number }[]>`
    select id from accounts where last_synced_at is null or last_synced_at < ${cutoff}
    order by last_synced_at nulls first ${limit ? sql`limit ${limit}` : sql``}`;
  for (const a of stale) await syncAccount(a.id).catch((e) => console.warn("auto-sync failed", e.message));
}

/**
 * Background work on hosts without a long-running server (Vercel): called after page views, at most
 * once a minute across all servers (a lease row in rate_limits). Publishes due posts and refreshes a
 * couple of stale accounts. The daily cron (/api/cron) is the safety net when nobody is using the app.
 */
export async function runJobsIfDue() {
  const [lease] = await sql`
    insert into rate_limits (key, window_start, count) values ('jobs:tick', now(), 1)
    on conflict (key) do update set window_start = now(), count = rate_limits.count + 1
      where rate_limits.window_start < now() - interval '60 seconds'
    returning key`;
  if (!lease) return; // another request ran the jobs in the last minute
  await publishDue().catch((e) => console.warn("publishDue failed", (e as Error).message));
  await autoSync(2).catch((e) => console.warn("autoSync failed", (e as Error).message));
}

const g = globalThis as unknown as { __shScheduler?: NodeJS.Timeout; __shRunning?: boolean };

export function startScheduler() {
  if (g.__shScheduler) return;
  const tick = async () => {
    if (g.__shRunning) return;
    g.__shRunning = true;
    try {
      await publishDue();
      await autoSync();
    } catch (e) {
      console.warn("scheduler tick failed", (e as Error).message);
    } finally {
      g.__shRunning = false;
    }
  };
  g.__shScheduler = setInterval(tick, 60_000);
  setTimeout(tick, 5_000);
}
