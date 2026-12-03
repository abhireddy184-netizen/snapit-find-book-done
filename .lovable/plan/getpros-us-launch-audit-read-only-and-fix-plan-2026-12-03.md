# GetPros US launch audit (read-only) and fix plan

## How this was checked
- Code inspection: repo at commit 29a1ed0.
- Read-only database queries: provider, payout, order and document counts.
- Publish settings: live site published 2026-12-03 16:45 UTC, no unpublished changes, so the live site matches the editor.
- Not run this turn: browser tests, sign-in flows, Stripe live calls, email delivery and the deep security scan. Findings below without "runtime" are from code inspection only.

## Findings, ordered by severity

### Critical: launch blockers
1. **No Pro can be paid, so no booking can complete.** The database shows 3 verified Pros accepting bookings and 0 payout-ready Stripe accounts. The booking payout trigger blocks bookings with these Pros. Fix: OPUKRINC and the other Pros finish Stripe Connect onboarding. This is not a code change.
2. **The first-3-jobs 100% offer is not built.** `src/lib/pricing.ts:2` sets `PLATFORM_FEE_PERCENT = 15` with no per-Pro job count. Pros are promised 100% publicly. Fix: count each Pro's completed bookings and take a 0% fee on jobs 1 to 3 for offers before Dec 31, 2026. Add tests.
3. **Orders are never charged.** `src/lib/orders.functions.ts` only saves the card with a SetupIntent. There is no step to assign a Pro, create a booking or capture payment. Runtime: 1 order is placed but unassigned. Fix: add an admin "Assign Pro" action that creates a booking from the order, then charge after completion through the existing payment flow.
4. **Stripe is in test mode.** This is noted from earlier sessions and was not re-checked this turn. Fix: switch to live keys before launch.

### High
5. **6 provider documents are waiting for admin review** (runtime query). Fix: review them in the admin page.
6. **The order page is English only.** `src/routes/order.tsx` has no Spanish text, but signup is bilingual. Fix: move its text into a copy file keyed by language.
7. **The profile role guard from migration 0028 needs a runtime test of Google Pro signup.** Google signup updates role from the browser, and the new trigger allows customer to provider. Fix: run a disposable sign-up test to confirm.

### Medium
8. **British spelling.** `src/routes/index.tsx:81` uses "licences" (should be "licenses"). `src/routes/legal.tsx:99` uses "colour" (should be "color"). `src/routes/snap.tsx:819` uses "centre", but only in a code comment. Fix: change the visible text.
9. **`/order` is missing from `public/sitemap.xml`,** which lists 271 URLs. Fix: add it, or confirm it is meant to stay out of search.
10. **Full-height layouts use `min-h-screen`** in `AppShell.tsx:24`, `__root.tsx:68`, `auth.callback.tsx:84` and `reset-password.tsx:121-122`. These can jump on iPhone Safari. Fix: use `min-h-dvh`.
11. **The scheduling buffer test fails** (expected 1140, got 1110). This has been seen since earlier sessions. Fix: find the buffer cutoff off-by-30 and fix it.

### Low
12. **The Figma redesign phases (home, services, nav) were never visually checked signed in** after phases 2 and 3. Fix: take browser screenshots at 320, 768 and 1280 px.

## Unavailable or not verified
- Inbox delivery of approval and welcome emails. Only "accepted" logs exist.
- The deep security scan and dependency scan have not been refreshed.
- Real-device GPS permission.

## Fix order (build mode)
1. Spelling, `min-h-dvh` and the sitemap entry (quick).
2. Founding Pros 0% fee for the first 3 jobs, with tests.
3. Admin "Assign Pro" step: order to booking, then charge after the job.
4. Spanish text for the order page.
5. Fix the scheduling test; run the security scan, browser checks and a Google Pro signup test.
6. Owner tasks: Stripe live keys, Pro payout onboarding, document reviews.
