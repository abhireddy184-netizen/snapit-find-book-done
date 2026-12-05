# Roadmap — GetPros implementation master plan
- [ ] Security hardening: current database/endpoint/dependency audit and evidence report
- [ ] Security hardening: provider verification INSERT/UPDATE, role/privacy/registration/notification protections
- [ ] Security hardening: authenticated paid AI, payload safety, trusted support history, usage limits (custom-limit approval pending)
- [ ] Security hardening: approved pricing and requests, media revocation, headers, isolated backend authorization tests
- [x] Phase 1: security review (RLS, storage limits, shared AI rate limits, trigger RPC revokes); Pro registration paths checked
- [ ] Phase 1 follow-up: signed-in cross-account tests with disposable Customer/Pro/Admin accounts
- [ ] Phase 2–3: Pro dashboard on service_orders, /admin/orders command center, portal login routing
- [ ] Phase 4–5: order lifecycle (respondToServiceOrder, progress, order_status_history), live updates — must not change frozen charge code, which requires status "matched"
- [ ] Phase 6: Priority 2 UI/content fixes
- [ ] Phase 7: SEO, FAQ, Spanish

- [x] Current scoped request: consolidate customer/Pro login and signup pages and Join links; preserve admin and existing auth.
- [x] Current scoped request: add speak-to-analyze input on /snap; recorded spoken audio transcribed through the existing service and analyzed, with cancel/permission fallback and mobile checks.
- [x] Current scoped request: combine bookings and orders under All bookings, Completed, Upcoming, Cancelled; 4 filter tests passed, signed-in existing order/receipt and 320–1280px layouts verified; preview only.
