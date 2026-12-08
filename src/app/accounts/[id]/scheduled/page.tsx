import Link from "next/link";
import { requirePermission, requireUser } from "@/lib/auth";
import { connection } from "next/server";
import { sql } from "@/lib/db";
import type { ScheduledPostDoc } from "@/lib/models";
import { CancelScheduledButton } from "@/components/CancelScheduledButton";
import { decodeHash } from "@/lib/hash";
import { Icon } from "@/components/Icon";

export default async function ScheduledPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  requirePermission(await requireUser(), "publish");
  const aid = decodeHash("accounts", id); // id in the URL is the account's code
  const rows = aid
    ? await sql<ScheduledPostDoc[]>`
        select * from scheduled_posts where account_id = ${aid} and status <> 'cancelled'
        order by publish_at desc limit 100`
    : [];

  return (
    <>
      <div className="page-head">
        <h1>Scheduled posts & reels</h1>
        <div className="spacer" />
        <Link className="btn" href={`/accounts/${id}/create`}>Schedule new</Link>
      </div>
      <div className="card" style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>Media</th><th>Type</th><th>Caption</th><th>Publish at</th><th>Status</th><th /></tr></thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id}>
                <td>
                  {s.mediaType === "IMAGE"
                    ? <img className="thumb" src={s.mediaUrl} alt="" />
                    : <a href={s.mediaUrl} target="_blank" rel="noreferrer" style={{ color: "var(--accent)" }}>Video</a>}
                </td>
                <td>{s.mediaType === "REELS" ? "Reel" : "Post"}</td>
                <td style={{ maxWidth: 280 }}>{s.caption || <span className="muted">(no caption)</span>}</td>
                <td>{s.publishAt.toLocaleString()}</td>
                <td>
                  <span className={`badge ${s.status}`}>{s.status}</span>
                  {s.error && <div className="muted" style={{ marginTop: 4 }}>{s.error}</div>}
                </td>
                <td>{s.status === "pending" && <CancelScheduledButton id={s.hash} />}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={6}>
                <div className="empty">
                  <span className="empty-ico"><Icon name="calendar" size={24} /></span>
                  <b>Nothing scheduled</b>
                  <span className="muted">Pick a date and time when you create a post, and it shows up here until it goes out.</span>
                </div>
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

export const instant = false;
