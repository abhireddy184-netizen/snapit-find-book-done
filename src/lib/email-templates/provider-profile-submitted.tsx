import React from 'react'
import type { TemplateEntry } from './registry'
import {
  Content, CtaButton, Divider, EmailFooter, EmailHero, EmailShell, H2, HelpLine, HeroP, Kicker, P, SITE_URL,
  ServicesShowcase, ShareBlock, Steps,
} from './brand'

interface Props {
  businessName?: string
  siteUrl?: string
}

const Email = ({ businessName, siteUrl = SITE_URL }: Props) => (
  <EmailShell preview="We've received your GetPros provider profile and it's pending review.">
    <EmailHero siteUrl={siteUrl} badge="PROFILE SUBMITTED" title="Your provider profile is pending review">
      <HeroP>
        Hi {businessName?.trim() || 'there'}, thank you for submitting your provider profile on GetPros. We&apos;ve
        received your business details and our team is reviewing them.
      </HeroP>
    </EmailHero>
    <Content>
      <Kicker>What happens next</Kicker>
      <H2>Pending verification and approval</H2>
      <Steps items={[
        { title: 'Profile submitted', body: 'We have your business details.' },
        { title: 'GetPros review', body: "We'll contact you once the review is complete. If we need anything else in the meantime, we'll reach out." },
        { title: 'Approval', body: "You'll hear from us as soon as a decision is made." },
      ]} />
      <CtaButton href={`${siteUrl}/provider-dashboard`}>View my dashboard</CtaButton>
      <HelpLine />
      <P>Thank you for joining GetPros.<br />The GetPros Team</P>
    </Content>
    <Divider />
    <ServicesShowcase siteUrl={siteUrl} />
    <ShareBlock audience="pro" />
    <EmailFooter siteUrl={siteUrl} reason="You're receiving this because you submitted a provider business profile on GetPros.ai." />
  </EmailShell>
)

export const template = {
  component: Email,
  subject: 'Thank You for Submitting Your GetPros Provider Profile',
  displayName: 'Provider profile submitted (pending review)',
  previewData: { businessName: 'KYNGSTON SERVICES', siteUrl: SITE_URL },
} satisfies TemplateEntry
