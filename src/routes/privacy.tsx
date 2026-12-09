import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/getpros/AppShell";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — GetPros.ai" },
      { name: "description", content: "How GetPros.ai collects, uses and protects your information." },
      { property: "og:title", content: "Privacy Policy — GetPros.ai" },
      { property: "og:description", content: "How GetPros.ai collects, uses and protects your information." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "Privacy Policy — GetPros.ai" },
      { name: "twitter:description", content: "How GetPros.ai collects, uses and protects your information." },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-black tracking-tight md:text-4xl">Privacy Policy</h1>
        <div className="mt-6 surface-card space-y-3 p-5 text-sm leading-relaxed text-muted-foreground md:p-7">
          <p className="text-xs font-semibold text-foreground/70">Last updated December 9, 2026</p>
          <p>
            We collect only what the service needs — your account details, job details and any photos, video or voice you
            submit.
          </p>
          <h2 className="font-bold text-foreground">Advertising and privacy choices</h2>
          <p>On supported public pages, Meta Pixel shares page visits and successful Pro email verification events with Meta for advertising measurement, optimization and remarketing. Meta may receive the page URL, browser and device information, IP address and advertising cookie identifiers. We do not enable customer matching or send form fields, email addresses, documents, payment information or private account pages to Meta.</p>
          <p>In the EU/EEA, UK, Switzerland, Canada and locations we cannot determine, Meta stays off until you accept advertising. Elsewhere it may run unless you refuse. Global Privacy Control disables optional tracking everywhere. Use Cookie settings on any page to accept or withdraw permission; withdrawal stops future events immediately. Previously blocked registrations are not sent later. We store your choices, timestamp and notice version on your device. Advertising sharing may be treated as sharing under applicable privacy laws.</p>
          <p>
            To request deletion of your account, email{" "}
            <a className="font-semibold text-primary" href="mailto:info@getpros.ai">info@getpros.ai</a>.
            More detail:{" "}
            <Link to="/legal" className="font-semibold text-primary">Privacy, terms & accessibility</Link>.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
