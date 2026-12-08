import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { can, canManageProject, requireAccess } from "@/lib/auth";
import { sql } from "@/lib/db";
import type { AccountDoc } from "@/lib/models";
import { Icon } from "@/components/Icon";
import { CopyLink } from "@/components/ProjectPeople";
import { ProjectAccountsTable } from "@/components/ProjectAccountsTable";

export const metadata: Metadata = { title: "Accounts" };

// A project's linked social accounts, with a way to connect more.
export default async function ProjectAccountsPage({ params }: { params: Promise<{ pid: string }> }) {
  await connection();
  const { pid: code } = await params;
  const { user, id: pid } = await requireAccess("project", code);
  const [[project], accounts, canManage] = await Promise.all([
    sql<{ name: string; connectToken: string }[]>`select name, connect_token from projects where id = ${pid}`,
    sql<(AccountDoc & { accountType: string })[]>`select * from accounts where project_id = ${pid}`,
    canManageProject(user, pid),
  ]);
  const shareUrl = project.connectToken ? `${process.env.APP_URL}/api/auth/instagram?p=${project.connectToken}` : "";

  return (
    <div className="shell">
      <div className="crumbs">
        <Link href="/projects">Projects</Link> <Icon name="chevronRight" size={14} /> <Link href={`/projects/${code}`}>{project.name}</Link> <Icon name="chevronRight" size={14} /> <span>Accounts</span>
      </div>
      <div className="page-head">
        <div>
          <h1>Accounts</h1>
          <p className="page-sub">{accounts.length} account{accounts.length === 1 ? "" : "s"} linked to {project.name}</p>
        </div>
        <div className="page-actions">
          {canManage && shareUrl && <CopyLink url={shareUrl} />}
          {can(user, "connect") && <a className="btn" href={`/api/auth/instagram?project=${code}`}><Icon name="plus" size={16} />Connect Instagram</a>}
        </div>
      </div>
      <ProjectAccountsTable accounts={accounts} empty={
        <div className="empty">
          <span className="empty-ico"><Icon name="instagram" size={24} /></span>
          <b>No accounts linked yet</b>
          <span className="muted">Use “Connect Instagram”, or send the account owner the connect link.</span>
        </div>
      } />
    </div>
  );
}

export const instant = false;
