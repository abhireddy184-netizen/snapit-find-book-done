# Roadmap — GetPros implementation master plan
- [x] Current scoped request: regional privacy banner, Meta Pixel and single successful Pro verification Lead event; 17 focused tests, phone/tablet/desktop consent checks and actual PageView request passed; unpublished. Real signup/Lead delivery and Meta receipt remain unverified without a safe email test path and connected Meta account.
- [x] Security hardening: starting-version deep scan, current basic/dependency scans, database/endpoint review and evidence report
- [x] Security hardening: provider verification INSERT/UPDATE, role/privacy/registration/notification protections; disposable-account API checks passed
- [x] Security hardening: authenticated paid AI, payload validation, user-only support history, approved fail-closed atomic usage limits; photo/voice runtime checks passed
- [x] Security hardening: approved pricing/requests, private schedules, job/quote truth guards, authenticated media downloads, headers; 252 tests passed, 6 skipped
- [ ] Security release gate: post-change deep scan, complete payment/booking and completed-job verification E2E with eligible isolated fixtures; no real payout-ready Pro available and no payment calls authorized for this test run
- [ ] Security operations: exact monetary AI spending budget, hosted login/CAPTCHA settings, monitoring alert destination and full CSP enforcement require configuration/review
- [x] Phase 1: security review (RLS, storage limits, shared AI rate limits, trigger RPC revokes); Pro registration paths checked
- [x] Phase 1 follow-up: signed-in disposable Customer/Pro/Admin and anonymous API authorization tests; admin revocation checked with same session
- [ ] Phase 2–3: Pro dashboard on service_orders, /admin/orders command center, portal login routing
- [ ] Phase 4–5: order lifecycle (respondToServiceOrder, progress, order_status_history), live updates — must not change frozen charge code, which requires status "matched"
- [ ] Phase 6: Priority 2 UI/content fixes
- [ ] Phase 7: SEO, FAQ, Spanish

- [x] Current scoped request: consolidate customer/Pro login and signup pages and Join links; preserve admin and existing auth.
- [x] Current scoped request: add speak-to-analyze input on /snap; recorded spoken audio transcribed through the existing service and analyzed, with cancel/permission fallback and mobile checks.
- [x] Current scoped request: combine bookings and orders under All bookings, Completed, Upcoming, Cancelled; 4 filter tests passed, signed-in existing order/receipt and 320–1280px layouts verified; preview only.
- [x] Current scoped request: dedicated Pro shell and navigation, Pro/applicant role routing, customer-page redirects, and no repeat Pro recruitment prompts; disposable customer-to-Pro browser flow, 252 tests, typecheck and 320–1280px layouts passed; preview only.
