# SMC user-experience review (8 Dec 2026)

How SMC feels to the three kinds of people who use it, scored against published dashboard and SaaS
UX guidance and against the tools people compare it with (Sprout Social, Hootsuite, Agorapulse,
Buffer, Later, Metricool). Scores are out of 10.

## What the guidance and the leading tools agree on

1. **Start from the decision, not the data.** A dashboard is a decision-support tool: the first
   screen should say what needs doing now and lead straight to it.
2. **Role-based first screens.** Each role lands on the view for its job; customisation comes later.
3. **4–6 headline numbers at most.** Information overload is the most common dashboard complaint;
   attention falls off sharply after the first few cards. Everything else goes one click deeper
   (progressive disclosure).
4. **Empty states are onboarding.** Say what will appear, why it matters and the one action that
   fills it. A blank panel is where people drop off.
5. **One inbox for everything.** Sprout's Smart Inbox and Agorapulse's inbox are the features
   reviewers call essential: all conversations from all accounts in one list, newest and oldest
   unanswered first.
6. **A visual calendar.** Buffer, Later and Metricool all treat a calendar of scheduled and
   published posts as baseline.
7. **Navigation that never disappears.** Global sections stay reachable from every page; the
   current object (an account) adds a sub-menu rather than replacing the menu.

## Scores before this round

| Area | Score | Why |
|---|---|---|
| First screen, super admin | 6 | Good platform health tiles and "Needs attention", but 10 tiles in two rows and a follower chart that showed a newly synced account as a jump. |
| First screen, admin | 6 | Same page as super admin, scoped to their workspace. Same overload. |
| First screen, user | 7 | Rebuilt around their accounts and to-dos last round. |
| Navigation | 4 | Opening an account replaces the whole menu; Home, Projects and Accounts disappear and the only way out is "back to project". No global inbox or calendar. |
| Inbox / replying | 4 | Messages live inside each account. Someone handling five accounts opens five inboxes to see who is waiting. |
| Publishing & scheduling | 5 | Create post works; scheduled posts are a table per account with no calendar. Scheduling silently did nothing on Vercel until this round. |
| Account analytics | 6 | Thorough, but 10 metric tiles, a day-wise table and many charts compete at the same level. |
| People & access | 7 | Clear roles, multi-project access, per-user activity permissions. |
| Empty states | 5 | Several large empty chart panels with a sentence and no action. |
| Consistency & polish | 6 | Leftover developer text, buttons shown to people who can't use them (fixed last round). |
| **Overall** | **5.6** | Solid features; the experience is organised around the data model (projects → accounts → pages) rather than the jobs people come to do (reply, publish, report). |

## Changes in this round

- **Navigation:** the main menu stays on every page. Inside an account, its own menu appears
  under the main one instead of replacing it.
- **Dashboards:** four headline numbers per role; the rest one click away.
- **Follower chart:** new accounts no longer look like growth.
- **Empty states:** charts that are waiting for history say when it will appear and offer the
  action that helps (sync now, connect an account).

## Sources

- Role-based views, decision-first dashboards, empty states as onboarding:
  https://www.alphonsolabs.com/saas-dashboard-ux-requirements-2026/ ,
  https://www.saasfactor.co/blogs/saas-dashboard-ui , https://userpilot.com/blog/saas-ux-design/
- KPI limits, overload and scanning order: https://uxpilot.ai/blogs/dashboard-design-principles ,
  https://www.domo.com/learn/article/dashboard-design-examples-best-practices ,
  https://interworks.com/blog/2025/03/31/conquering-dashboard-fatigue/
- Inbox as the core of social tools: https://www.capterra.com/p/121447/Sprout-Social/ ,
  https://blog.hootsuite.com/social-inbox-tools/ , https://wbcomdesigns.com/hootsuite-vs-sprout-social-vs-agorapulse/
- Calendars in schedulers: https://buffer.com/resources/buffer-vs-metricool/ ,
  https://resources.rework.com/tools/social-media/later-vs-metricool-vs-buffer
