# Copy and UX audit: public pages and dashboards (read-only, revision 3bb3718)

"Observed" means the text was read in the source at this revision. "Recommendation" is the proposed fix. Nothing was rendered in a browser for this audit.

## Previous critical findings, rechecked
- Spelling fixed in 3bb3718 ("licenses", "color", "centered"). The remaining British spellings ("colour", "catalogue", "behaviour", "analysed") are only in code comments, except one visible line in src/legacy/PlanPage.tsx:805 ("service catalogue"). That page is a legacy file and not a current route.
- The fee waiver for the first 3 jobs is now built into the app, so "Keep 100% of first 3 jobs" is no longer an unsupported claim. The Pro-facing copy still contradicts it (P1 below).

## P1: fix before launch

1. **The chat assistant contradicts the offer.**
   - Observed: src/lib/support-chat.server.ts:13 says "pros keep 85% of every job. Do not state any other fee or percentage." Line 41 says "you keep 85% of every job". src/lib/pulse-copy.ts:83 and 87 say "keep 85% of every job". The Spanish versions are at lines 49, 135 and 139.
   - Recommendation: "You keep 100% of your first 3 jobs (through Dec 31, 2026), then 85% of every job." Allow this in the AI instructions, and add the same in Spanish.

2. **The Spanish Pro signup tagline is out of date.**
   - Observed: src/lib/pro-signup-copy.ts:101 says "No pagas por clientes potenciales. Quédate con el 85% de cada trabajo." The English version at line 57 already has the 100%/85% line.
   - Recommendation: "Quédate con el 100% de tus primeros 3 trabajos. Después, el 85%."

3. **The "Become a Pro" button has three different names.**
   - Observed: the header says "Become a Pro" (AppShell.tsx:110). The footer says "Become a Professional" (SiteFooter.tsx:29). The hero, the Pro section and the chat say "Join as a Pro" (HomeHeroCarousel.tsx:38, index.tsx:282, pulse-copy.ts:104). The chat chip says "💼 Become a Pro" (pulse-copy.ts:73).
   - Recommendation: use "Join as a Pro" for every button. Keep "Become a Pro" only as a section heading. Change the footer to "Join as a Pro".

4. **"Why GetPros" opens a signup form.**
   - Observed: HomeHeroCarousel.tsx:38 and SiteFooter.tsx:30 link "Why GetPros" to /provider-interest. That page shows the same signup form (ProSignup), per AGENTS.md.
   - Recommendation: rename the link to "Pro sign-up details" or point it to the "Become a Pro" section on the home page. Also remove the duplicate entry from the footer.

5. **Licensed beauty pros is an unsupported claim.**
   - Observed: HomeHeroCarousel.tsx:31 says "Haircuts, color, nails, makeup and massage from licensed pros who come to you." No verified beauty pro has licensing evidence. Tiffany Palmer Salon has no documents.
   - Recommendation: "Haircuts, color, nails, makeup and massage from approved pros who come to you."

## P2: important

6. **"Booked in minutes" and "near you" overpromise while coverage is thin** (3 verified Pros).
   - Observed: HomeHeroCarousel.tsx:21 "booked in minutes". ProsOnTheMove.tsx:243 "Matched in minutes, near you". ProsOnTheMove.tsx:171 "Beauty Pro nearby".
   - Recommendation: "Order in minutes", and "We match you with an approved pro".

7. **"Vetted" is used loosely.**
   - Observed: HomeStory.tsx:254 "Vetted cleaning teams". HomeHeroCarousel.tsx:22 "vetted local pros". services.$category.$service.tsx:30 (meta description) "a vetted local professional".
   - Recommendation: say "approved" or "reviewed by GetPros", which matches the manual review.

8. **The Snap page promises an instant estimate.**
   - Observed: snap.tsx:77 and 81 (share text) say "Get an instant diagnosis, estimate and matched pros". Scans stream and can take a while.
   - Recommendation: "Snap a photo. GP identifies the problem and suggests the right service."

9. **Guests see a Profile tab that opens the login page.**
   - Observed: AppShell.tsx:290 shows the label "Profile" for signed-out visitors, but it goes to /login.
   - Recommendation: label it "Log in" for guests.

10. **Two navigation areas are both named "Mobile".**
    - Observed: AppShell.tsx:206 (the menu sheet) and AppShell.tsx:309 (the bottom bar). Screen readers announce two identical "Mobile navigation" areas.
    - Recommendation: name them "Menu" and "Main" (or "Tab bar").

11. **The Pro section on the home page doesn't mention the offer.**
    - Observed: index.tsx:276 and 278 list "No lead fees" but not 100%/85%. The hero slide and banner do mention it, so the page is inconsistent.
    - Recommendation: add a chip "100% of first 3 jobs".

## P3: polish

12. **Footer link name.** SiteFooter.tsx:31 "Partner sign in" should be "Pro log in", to match "Pro" everywhere else.
13. **Inconsistent capital letters on buttons.** "Explore Services", "Book Beauty" and "Book Auto" (HomeHeroCarousel.tsx:32 and 35) use title case, while the rest of the site uses "Order now" and "All services". Pick sentence case.
14. **Offer end date written two ways.** "Offer ends Dec 31, 2026" (HomeHeroCarousel.tsx:37) and "Offer valid through December 31, 2026" (PromoBanner.tsx:166). Use one, for example "Ends December 31, 2026".
15. **Inconsistent spacing.** book.tsx:577 "No pro listed nearby yet" is fine, but snap.tsx:1434 "available nearby" should be "available in your area", for consistency with the no-"nearby" rule.

## Not checked
- Rendered layouts at 320, 768 and 1280 px, and real screen-reader output (no browser run this turn).
- Admin and provider dashboard copy beyond the strings above. Their pages are signed-in only and weren't rendered.
- Stale copy in emails.

## Fix order (build mode)
1. P1 items 1–5: copy edits in support-chat.server.ts, pulse-copy.ts, pro-signup-copy.ts, AppShell, SiteFooter and HomeHeroCarousel. Update the support-chat tests.
2. P2 items 6–11.
3. P3 polish, then check the pages in a browser at 320, 768 and 1280 px.
