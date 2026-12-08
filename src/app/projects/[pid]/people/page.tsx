import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { canManageProject, isSuper, requireAccess } from "@/lib/auth";
import { sql } from "@/lib/db";
import { Icon } from "@/components/Icon";
import { ProjectPeople, type Candidate, type Member } from "@/components/ProjectPeople";

export const metadata: Metadata = { title: "People with access" };

// Who can open this project, and adding or removing people. Not shown to users.
export default async function ProjectPeoplePage({ params }: { params: Promise<{ pid: string }> }) {
  await connection();
  const { pid: code } = await params;
  const { user, id: pid } = await requireAccess("project", code);
  if (user.role === "user") notFound();
  const [[project], canManage] = await Promise.all([
    sql<{ name: string; ownerId: number | null; ownerName: string | null }[]>`
      select p.name, p.owner_id, (select coalesce(nullif(u.name, ''), u.email) from users u where u.id = p.owner_id) as owner_name
      from projects p where p.id = ${pid}`,
    canManageProject(user, pid),
  ]);

  const [members, candidates] = await Promise.all([
    sql<Member[]>`
      select u.hash as user_id, u.name, u.email, u.designation, u.role as user_role, m.role as member_role
      from project_members m join users u on u.id = m.user_id
      where m.project_id = ${pid} order by m.role, u.name`,
    // Who can be added: users only. A super admin sees everyone who fits the project's workspace
    // (the owner's team or people created by super admins); an owner sees their own team.
    !canManage ? Promise.resolve([] as Candidate[]) : isSuper(user)
      ? sql<Candidate[]>`
          select u.hash as id, u.name, u.email, u.designation, u.role from users u left join users c on c.id = u.created_by
          where u.active and u.role = 'user'
            and not exists (select 1 from project_members m where m.project_id = ${pid} and m.user_id = u.id)
            and (${project.ownerId}::int is null or c.role is distinct from 'admin' or u.created_by = ${project.ownerId})
          order by u.name`
      : sql<Candidate[]>`
          select distinct u.hash as id, u.name, u.email, u.designation, u.role from users u
          where u.active and u.role = 'user'
            and not exists (select 1 from project_members m where m.project_id = ${pid} and m.user_id = u.id)
            and u.created_by = ${user.id}
          order by u.name`,
  ]);

  return (
    <div className="shell">
      <div className="crumbs">
        <Link href="/projects">Projects</Link> <Icon name="chevronRight" size={14} /> <Link href={`/projects/${code}`}>{project.name}</Link> <Icon name="chevronRight" size={14} /> <span>People with access</span>
      </div>
      <ProjectPeople projectId={code} members={members} candidates={candidates} canManage={canManage}
        meId={user.hash} ownerName={project.ownerName} />
    </div>
  );
}

export const instant = false;
