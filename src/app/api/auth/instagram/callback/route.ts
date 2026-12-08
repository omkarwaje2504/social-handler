import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { type FoundAccount, RECONNECT_COOKIE, finish, refreshExisting, saveAccounts, savePending } from "@/lib/connect";
import { sql } from "@/lib/db";

const GRAPH = `https://graph.facebook.com/${process.env.IG_GRAPH_VERSION || "v23.0"}`;
const app = () => process.env.APP_URL!;

// Step 2: exchange the code, find Instagram accounts linked to the user's Pages, store and sync them.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const jar = await cookies();

  if (!code || !state || state !== jar.get("ig_oauth_state")?.value) {
    return finish({ error: "oauth_state" });
  }
  jar.delete("ig_oauth_state");

  const redirectUri = `${app()}/api/auth/instagram/callback`;

  // Short-lived user token
  const short = new URL(`${GRAPH}/oauth/access_token`);
  short.search = new URLSearchParams({
    client_id: process.env.META_APP_ID ?? "",
    client_secret: process.env.META_APP_SECRET ?? "",
    redirect_uri: redirectUri,
    code,
  }).toString();
  const shortRes = await fetch(short).then((r) => r.json());
  if (!shortRes.access_token) {
    console.error("token exchange failed", shortRes);
    return finish({ error: "token" });
  }

  // Long-lived user token (~60 days)
  const long = new URL(`${GRAPH}/oauth/access_token`);
  long.search = new URLSearchParams({
    grant_type: "fb_exchange_token",
    client_id: process.env.META_APP_ID ?? "",
    client_secret: process.env.META_APP_SECRET ?? "",
    fb_exchange_token: shortRes.access_token,
  }).toString();
  const longRes = await fetch(long).then((r) => r.json());
  const userToken: string = longRes.access_token ?? shortRes.access_token;

  // Pages you manage, each with its linked Instagram account
  const pages = new URL(`${GRAPH}/me/accounts`);
  pages.search = new URLSearchParams({
    fields: "id,name,access_token,instagram_business_account{id,username,name,profile_picture_url}",
    access_token: userToken,
  }).toString();
  const pagesRes = await fetch(pages).then((r) => r.json());
  if (pagesRes.error) console.error("me/accounts failed", pagesRes.error);

  const found: FoundAccount[] = [];

  // 1) Instagram accounts linked to your Facebook Pages
  for (const page of pagesRes.data ?? []) {
    const ig = page.instagram_business_account;
    if (ig?.id)
      found.push({
        igId: ig.id,
        username: ig.username ?? "",
        pageId: page.id,
        token: page.access_token,
        name: ig.name,
        pic: ig.profile_picture_url,
        pageName: page.name,
      });
  }

  // 2) Instagram accounts assigned to your Business portfolios (no Page link needed)
  // Needs business_management; without it (not approved yet) this is skipped and the next step runs.
  if (found.length === 0) {
    const biz = await fetch(
      `${GRAPH}/me/businesses?fields=id,name,instagram_business_accounts{id,username}&access_token=${encodeURIComponent(userToken)}`,
    )
      .then((r) => r.json())
      .catch((e: Error) => ({ error: { message: e.message } }));
    if (biz.error) console.warn("me/businesses skipped:", biz.error.message ?? biz.error);
    for (const b of biz.data ?? []) {
      for (const ig of b.instagram_business_accounts?.data ?? []) {
        found.push({ igId: ig.id, username: ig.username ?? "", pageId: "", token: userToken });
      }
    }
  }

  // 3) Instagram user endpoint with the same token
  if (found.length === 0) {
    const me = await fetch(
      `https://graph.instagram.com/me?fields=user_id,username&access_token=${encodeURIComponent(userToken)}`,
    ).then((r) => r.json());
    if (me.error) console.error("graph.instagram.com/me failed", me.error);
    const igId = me.user_id ?? me.id;
    if (igId) found.push({ igId: String(igId), username: me.username ?? "", pageId: "", token: userToken });
  }

  const unique = [...new Map(found.map((f) => [f.igId, f])).values()];
  if (!unique.length) return finish({ error: "no_instagram_account" });

  // Accounts from this login that are already connected just get fresh tokens (same project, same
  // data). Nothing is asked about them.
  const existing = await refreshExisting(unique, userToken);

  // "Reconnect" on an account page: go back to that account, or say this login can't reach it.
  const reconnect = jar.get(RECONNECT_COOKIE)?.value;
  if (reconnect) {
    jar.delete(RECONNECT_COOKIE);
    const [acc] = await sql<{ igUserId: string; username: string }[]>`select ig_user_id, username from accounts where hash = ${reconnect}`;
    if (acc && existing.has(acc.igUserId)) return finish({ accountId: reconnect, username: acc.username });
    return finish({ error: "wrong_account", username: acc?.username });
  }

  // Only accounts that aren't connected yet are offered: one connects directly, several go to
  // /connect/choose so the person picks which.
  const fresh = unique.filter((f) => !existing.has(f.igId));
  if (!fresh.length) {
    const [first] = existing.values();
    return finish({ accountId: first, username: unique.map((f) => f.username).join(", @") });
  }
  if (fresh.length > 1) {
    await savePending(fresh, userToken);
    return NextResponse.redirect(`${app()}/connect/choose`, 303);
  }

  const linked = await saveAccounts(fresh, userToken);
  if (!linked.length) return finish({ error: "no_instagram_account" });
  return finish({ accountId: linked[0].hash, username: linked[0].username });
}
