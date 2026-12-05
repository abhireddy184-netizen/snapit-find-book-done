# GetPros.ai security hardening — 2026-12-05

## Release status
Not published. This is a substantial hardening pass, **not a production-ready certification**. Database migrations 0035–0037 were applied to the shared Lovable Cloud database and therefore affect the published app too; frontend/server edits remain unpublished. No real users were approved, no existing service prices automatically approved, no charges/refunds/payout calls performed and no real emails sent intentionally. Temporary accounts only were used; the temporary admin role was explicitly removed.

**Compatibility warning:** new booking payment setup now requires an admin-approved category price. Existing proposed prices are retained but are not automatically trusted. Admins can approve prices on the existing provider review page once frontend changes are published. Existing locked booking prices and Stripe capture/refund/commission logic remain unchanged. The published older server code will not consume the new approved-price column until publication; do not treat this as a live payment fix yet.

## Audit coverage
Reviewed public/storage RLS inventory, all 35 public tables' RLS-enabled state, relevant grants, installed provider/booking guards, setup and auth flow, paid AI actions, subscription/lead actions, schedule/media helpers, Stripe helpers, launch gates and admin actions. A separate read-only reviewer inspected remaining order/booking/setup/payout/admin endpoints. All public application tables inspected had RLS enabled. This is source/schema review, not exhaustive penetration testing of every endpoint or external service.

Starting-version deep scan: 27 findings. Final basic database scan: no issues. Final production dependency scan: no known vulnerabilities in 63 dependencies. Deep scan ran against the saved starting revision, **not this final code**; a post-change deep scan is still required. No scanner finding was silently ignored or declared resolved merely from code edits.

## Implemented changes and evidence

| Area | Change | Evidence/status |
|---|---|---|
| Paid photo, voice, plan and verification | Auth middleware plus current account validation before paid use | Actual photo/voice requests replayed without bearer were rejected by RPC error; transport can be HTTP 200 with serialized Unauthorized. Signed-in photo returned bathroom-sink plumbing, pipe repair, faucet replacement, drain clearing and leak detection. Voice retained typed words and transcribed the sink leak. Planner/verification unsigned behavior inspected, not independently runtime exercised. |
| Public support | Guests receive free bilingual FAQ only; submitted messages must be user-role only | Public FAQ UI exercised; assistant/system/tool roles rejected by new tests. Paid signed-in support not independently exercised. |
| AI limits | Atomic HMAC-keyed user/IP/global quotas, fail closed | Unit tests verify all reservations and denial on failure. Server-only RPC permission tested directly. Live high-concurrency saturation not tested. |
| Payloads | Photo URL/MIME/signature/base64/size validation; bounded question/text/audio payloads | Malformed, disguised HTML/SVG, remote URL, oversized and forged-history tests passed. Audio encoding/MIME allowlist enforced; full codec/duration validation remains outstanding. |
| Provider approval | Trigger protects INSERT and UPDATE, ownership immutable; unapproved drafts forced offline | Real Pro forged approved INSERT and UPDATE rejected 403; legitimate unverified draft saved and remained nonaccepting. Unverified draft default deliberately retained to preserve resumable setup; pending starts on explicit submission. |
| Approved prices | Add approved fields, private requests, admin review/reject RPCs and audit; category-only approved lookup | Real Pro approval/protected edit rejected; admin approved 8000 cents; later provider proposed 100 cents while approved amount remained 8000. Another customer could not edit. No real Stripe payment executed. |
| Staff roles | Cross-user has_role returns false except admins/service; role changes audited | Customer probing temporary admin membership returned false; admin own membership worked; same admin session lost approval/private audit access immediately after role removal. |
| Jobs and quotes | New jobs cannot claim completion/verification; Pro cannot accept own quote; verification persists server-side from owned stored photos and completed booking | Direct forged customer job INSERT/UPDATE and provider quote acceptance rejected; customer acceptance passed. Full completed-job/photo-verification E2E not run. |
| Schedules | Busy RPC owner/admin/server-only; customer endpoint returns available starts instead | Direct other-customer busy RPC rejected 403. Real eligible-slot E2E unavailable without payout-ready fixture. |
| Registrations | Public direct inserts revoked; public responses don't reveal duplicate/delivery state; hashed submission quotas | Anonymous/customer private reads denied/empty. Private duplicate lookup remains intentionally backend-only; generic responses do not prove absence of timing side channels. No real lead submissions/emails used to test dedupe. |
| Subscription consent | Previously opted-out address requires authenticated confirmed-email ownership before resubscribe; generic response | Code review only for resubscribe; real preference-change E2E intentionally not run. |
| Account alerts | Current caller must match requested account; unconfirmed visitors get generic no-op, hourly backfill preserved | Code review; no actual owner email sent. |
| Files | Existing buckets private, 10 MB limits; document PDF/JPEG/PNG/WebP, job image-only; cancelled-job row access removed | Installed bucket settings inspected; existing 45 DB guard tests passed. App now downloads with current RLS instead of minting reusable signed links; sensitive app document opens audited. See residual signed-link caveat below. |
| Redirects/headers | Safe same-origin redirect normalization; payout return host allowlist; nosniff/referrer/HSTS added; existing CSRF and report-only CSP preserved | Redirect tests passed, including backslash/encoded slash/control characters; no OAuth or Stripe onboarding live call. Production response headers not verified after deployment because unpublished. |
| Dependencies | Updated Zod and vulnerable transitive source-map, browserslist, yaml, serialization, baseline mapping packages | Final production dependency scan returned no vulnerabilities. |

### Files and migrations
- `0035_security_authorization_and_approved_pricing.sql`: security audit log, INSERT/UPDATE approval protection, has_role privacy, approved service prices and private requests, admin approval RPC, registration INSERT revokes, booked-document RLS, owned document-delete helper, atomic quota RPC.
- `0036_security_schedule_and_revocation_guards.sql`: owner/admin busy schedule access, cancelled-job read/update policies, private admin payout reads, price rejection, role-change audit.
- `0037_security_job_and_quote_truth.sql`: job verification/completion and provider quote-decision guards.
- New server/client-safe modules: security-inputs, current-user.server, current-user-middleware, ai-usage-policy, customer-availability.functions, document-access.functions, provider-prices.functions, public-submission-limit.server.
- Updated AI action files, ai-rate-limit.server, account-notify, subscribe, early-access, provider-interest, launch, oauth-intent, payment quote/approved-price helpers, stripe siteOrigin, jobs and provider-documents helpers, start middleware.
- UI preserved except functional sign-in messages, user-only support payload, admin price-review controls, server availability data and server-persisted job verification. Home, hero, navigation design, packages and payment provider untouched.

## Tests
Final suite: **29 files, 252 passed, 6 skipped**. No failing tests. New suites: security-inputs (21), ai-quota-security (3), disposable real-account API authorization (9). Existing database hardening tests: 45 passed; these use temporary fixture copies and are not all full live-RLS tests. Six pre-existing provider-setup DB tests skipped due restricted test permissions.

Browser checks: signed-in real photo-only plumbing analysis, fake-device spoken audio with real transcription, unsigned replay rejection, guest voice sign-in prompt, free FAQ response, no horizontal overflow at 320/390/768/1280. Preview initially failed to load because a server-only module crossed the client boundary; separated middleware and dynamic server import fixed it, then actual UI tests passed. Latest harness build log: build OK.

## Remaining release blockers / limitations
1. Post-change deep scan and full eligible booking/order/Stripe regression with isolated payout-ready fixtures. No dollar movement was performed. Existing payment concurrency/idempotency/refund safeguards need comprehensive E2E before launch.
2. **Immediate file revocation is not absolute:** app no longer creates long-lived remote signed links, but an authorized caller can still use the native Storage signing API directly; already issued links remain valid until expiration. Previously downloaded bytes cannot be recalled. Full server-controlled file proxy plus prevention of direct signing requires further architecture work. Do not mark these scanner findings fixed yet.
3. Daily/monthly limits count requests, not exact billed dollars. Defaults: per user 60/day and 600/month; per IP 120/day and 1200/month; shared 1000/day and 10000/month; existing per-feature 10-minute caps retained. Owner must set an exact monetary spending budget externally; distributed IP/account abuse can exhaust the shared quota. No persistent concurrency lease or cost reconciliation yet.
4. Full audio/video codec/signature/duration parsing, generic HTTP body-size enforcement before deserialization, per-model output limits and gateway SDK migration remain unfinished. Existing successful photo stream has no artificial timeout because aborting can still bill and discard valid output.
5. Hosted login/signup/reset/CAPTCHA/password/session settings and account-enumeration behavior have not been comprehensively read/tested; no auth settings changed. Registration validation and public throttling do not replace hosted auth protections.
6. Full CSP remains report-only except frame protection. HSTS/new headers await published HTTPS verification. No monitoring-alert integration or security log retention/access analytics dashboard added; audit currently covers approval, price, role and app document-open events, not every access attempt/payment event.
7. Availability boolean intentionally remains public so users can learn whether service is offered; it reveals coarse availability, not account IDs/balances. Authenticated provider-IDs helper is no longer anonymous, but inferential payout eligibility may remain. Launch-area boolean RPC remains necessary to booking RLS; removing all area inference would break legitimate availability.
8. True admin rejection/suspension states are not present in existing enum (unverified/pending/verified); no new business statuses introduced. UI price request notices and rejection history need additional UX review; proposed price existing rows are available to admins without automatic backfill.
9. Review generated/demo helper legacy endpoints, full customer job-progress fields and every hidden-record mutation further before production readiness. No fake profiles added to customer-facing UI.

## Starting scan inventory
These are original severities/locations, not a claim they are all fixed:

| Severity | Finding | Source location |
|---|---|---|
| warn | Any signed-in user can see unpublished providers' prices | src/lib/payments.server.ts:16 |
| warn | Anyone can send sign-in users to an outside site | src/routes/auth.callback.tsx:65 |
| error | Anyone can use your AI support chat | src/lib/support-chat.functions.ts:60 |
| error | Any provider can set the amount customers are charged | src/lib/payments.functions.ts:59 |
| warn | Any signed-in customer can fake a completed job | supabase/migrations/20260815054816_613f587a-0f76-45b5-8938-8c0b5e2e54a9.sql:40 |
| warn | Anyone can make the early-access form check existing signups | src/lib/early-access.server.ts:26 |
| warn | Anyone can check where payout-ready providers are available | src/lib/launch.server.ts:48 |
| error | Anyone can get AI voice transcription | src/lib/transcribe-voice.functions.ts:58 |
| warn | Any signed-in user can check a pro's payment readiness | src/lib/payments.server.ts:30 |
| warn | Anyone can see which providers have active payouts | src/lib/provider-eligibility.functions.ts:23 |
| warn | Any provider can fake a customer's quote approval | supabase/migrations/20260815054816_613f587a-0f76-45b5-8938-8c0b5e2e54a9.sql:82 |
| warn | Anyone can trigger another person’s account alert | src/lib/owner-notify.server.ts:61 |
| error | Any signed-in user can pose as an approved provider | supabase/migrations/20260815052611_0b5aa6bb-02e5-4907-b8a9-9fa11ca47173.sql:80 |
| warn | Any signed-in user can inspect provider schedules | security-database-snapshot/539c6df5ba335b1e6c23ab38d0d99fae5faeb64452a478f8b6bd3304faa566f6.sql:1 |
| warn | Former admins can keep viewing provider documents | src/lib/provider-documents.ts:69 |
| warn | Payout return URLs trust the request host | src/lib/payouts.functions.ts:61 |
| warn | Anyone can send sign-in users to an outside site | src/components/getpros/AuthForm.tsx:127 |
| warn | Anyone can check whether an email joined the provider list | src/lib/provider-interest.server.ts:42 |
| error | Anyone can use your photo analysis | src/lib/vision-providers.server.ts:110 |
| warn | Formerly assigned providers can keep opening job photos | src/lib/jobs.ts:87 |
| warn | Any signed-in user can check another account’s staff role | drizzle/migrations/0002_provider_approval_admin.sql:17 |
| warn | Any signed-in user can map active service areas | drizzle/migrations/0033_early_access_service_level_bookings.sql:18 |
| warn | Any signed-in user can map active service areas | drizzle/migrations/0033_early_access_service_level_bookings.sql:35 |
| warn | Anyone can choose the support chat’s speaker | src/lib/support-chat.functions.ts:60 |
| warn | Support chat lets callers assign assistant-message roles | src/lib/support-chat.functions.ts:61 |
| error | Anyone can use your AI task planner | src/lib/plan.functions.ts:101 |
| warn | Anyone can reactivate another person's email subscription | src/lib/subscribe.server.ts:41 |
