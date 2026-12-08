import Link from "next/link";
import { sql } from "@/lib/db";
import type { AccountDoc } from "@/lib/models";
import { accountTypeOf } from "@/lib/account-types";
import { Icon } from "./Icon";
import { AccountMeta } from "./ProjectPeople";

type Acc = AccountDoc & { accountType: string };
type PerAccount = { accountId: number; posts: number; reels: number; likes: number; comments: number };
type Activity = { accountId: number; dms: number; automations: number; views: string };

// The accounts of a project (or the accounts without one) with their headline numbers.
// `moveTo` is only passed on the "without a project" page, where each account can be moved.
export async function ProjectAccountsTable({ accounts, moveTo, empty }: {
  accounts: Acc[];
  moveTo?: { projectId: string; projects: { id: string; name: string }[] };
  empty: React.ReactNode;
}) {
  const ids = accounts.map((a) => a.id);
  const [perAccount, activity] = ids.length
    ? await Promise.all([
        sql<PerAccount[]>`
          select account_id, count(*)::int as posts, count(*) filter (where media_type = 'REELS')::int as reels,
            coalesce(sum(like_count), 0)::int as likes, coalesce(sum(comments_count), 0)::int as comments
          from posts where not removed_from_app and account_id = any(${ids}::int[]) group by account_id`,
        sql<Activity[]>`
          select a.id as account_id,
            (select count(*)::int from automation_logs l where l.account_id = a.id and l.status = 'sent') as dms,
            (select count(*)::int from automations x where x.account_id = a.id and x.enabled) as automations,
            (select coalesce(sum(coalesce((p.metrics->>'views')::bigint, (p.metrics->>'plays')::bigint, 0)), 0)::bigint
               from posts p where p.account_id = a.id and not p.removed_from_app) as views
          from accounts a where a.id = any(${ids}::int[])`,
      ])
    : [[], []];
  const stats = new Map(perAccount.map((s) => [s.accountId, s]));
  const actById = new Map(activity.map((x) => [x.accountId, x]));

  return (
    <div className="card table-card">
      <div className="table-scroll">
        <table className="perf-table accounts-table sticky-first">
          <thead>
            <tr>
              <th>Account</th><th>Followers</th><th>Posts</th><th>Reels</th><th>Views</th>
              <th>Likes</th><th>Comments</th><th>Auto-DMs</th><th>Synced</th><th></th>
            </tr>
          </thead>
          <tbody>
            {[...accounts]
              .sort((a, b) => (b.followersCount ?? 0) - (a.followersCount ?? 0))
              .map((a) => {
                const s = stats.get(a.id);
                const act = actById.get(a.id);
                const type = accountTypeOf(a.accountType);
                return (
                  <tr key={a.id}>
                    <td>
                      <Link href={`/accounts/${a.hash}`} className="acct-cell">
                        {a.profilePictureUrl ? <img className="avatar" src={a.profilePictureUrl} alt="" /> : <span className="avatar" />}
                        <span>
                          <b><img src={type.icon} alt={type.label} title={type.label} className="type-ico" />@{a.username}</b>
                          {a.name && <span className="muted">{a.name}</span>}
                        </span>
                      </Link>
                    </td>
                    <td>{(a.followersCount ?? 0).toLocaleString()}</td>
                    <td>{((s?.posts ?? 0) - (s?.reels ?? 0)).toLocaleString()}</td>
                    <td>{(s?.reels ?? 0).toLocaleString()}</td>
                    <td>{Number(act?.views ?? 0).toLocaleString()}</td>
                    <td>{(s?.likes ?? 0).toLocaleString()}</td>
                    <td>{(s?.comments ?? 0).toLocaleString()}</td>
                    <td>{(act?.dms ?? 0).toLocaleString()}</td>
                    <td>{a.lastSyncedAt ? a.lastSyncedAt.toLocaleDateString() : "never"}</td>
                    <td>
                      <div className="row" style={{ gap: 6, flexWrap: "nowrap", justifyContent: "flex-end" }}>
                        {moveTo && moveTo.projects.length > 0 && <AccountMeta projectId={moveTo.projectId} accountId={a.hash} projects={moveTo.projects} />}
                        <Link className="btn sm" href={`/accounts/${a.hash}`}>Open</Link>
                        <Link className="btn secondary sm icon-btn" href={`/accounts/${a.hash}/messages`} title="Messages" aria-label="Messages"><Icon name="message" size={16} /></Link>
                        <Link className="btn secondary sm icon-btn" href={`/accounts/${a.hash}/automations`} title={`Automations (${act?.automations ?? 0} active)`} aria-label="Automations"><Icon name="zap" size={16} /></Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            {accounts.length === 0 && (
              <tr><td colSpan={10}>{empty}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
