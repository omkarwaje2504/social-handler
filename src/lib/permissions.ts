// What a person with the "user" role may do in the projects they're given. Admins and super admins
// can always do everything. Viewing analytics, posts and profiles is always allowed.
// Shared by the server (checks) and the browser (tick boxes, hidden buttons), so no server imports.

export const PERMISSIONS = ["connect", "publish", "messages", "engage", "manage"] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const PERMISSION_LABEL: Record<Permission, { label: string; hint: string }> = {
  connect: { label: "Add new accounts", hint: "Connect and reconnect Instagram accounts" },
  publish: { label: "Publish & schedule posts", hint: "Create, schedule and cancel posts; edit captions" },
  messages: { label: "Messages inbox", hint: "Read and reply to direct messages" },
  engage: { label: "Comments & automations", hint: "Reply to or delete comments; manage auto-DM rules" },
  manage: { label: "Profile, sync & export", hint: "Edit profile details, refresh data, export project data" },
};

/** Keeps only known permission names (input from a request body). */
export const cleanPermissions = (v: unknown): Permission[] =>
  Array.isArray(v) ? PERMISSIONS.filter((p) => v.includes(p)) : [];

/** May someone with this role and permission list do it? */
export const hasPermission = (role: string, permissions: readonly string[] | null | undefined, p: Permission) =>
  role !== "user" || !!permissions?.includes(p);
