import React from 'react'
import type { TemplateEntry } from './registry'
import {
  Content, CtaButton, Divider, EmailFooter, EmailHero, EmailShell, HelpLine, HeroP, InfoCard, P, SITE_URL,
  ServicesShowcase, ShareBlock,
} from './brand'

function Email({ businessName, siteUrl = SITE_URL }: { businessName?: string; siteUrl?: string }) {
  return (
    <EmailShell preview="Your profile has been received for GetPros review.">
      <EmailHero siteUrl={siteUrl} badge="UNDER VERIFICATION" title="Your profile is under verification">
        <HeroP>
          Hi {businessName?.trim() || 'there'}, thank you for completing your GetPros profile. We have received your
          submission, and the GetPros team is reviewing it.
        </HeroP>
      </EmailHero>
      <Content>
        <InfoCard accent="gold">
          <P style={{ margin: 0 }}>
            Your profile is not approved yet. We will contact you about the review or if we need further information.
            Submission does not confirm identity, licensing, background checks or approval.
          </P>
        </InfoCard>
        <CtaButton href={`${siteUrl}/provider-dashboard`}>View My Dashboard</CtaButton>
        <HelpLine />
        <P>Please do not reply with documents; upload them securely in your account.</P>
        <P>Thank you,<br />The GetPros Team</P>
      </Content>
      <Divider />
      <ServicesShowcase siteUrl={siteUrl} />
      <ShareBlock audience="pro" />
      <EmailFooter siteUrl={siteUrl} reason="You received this because you submitted your GetPros profile for review." />
    </EmailShell>
  )
}

export const template = { component: Email, subject: 'Your GetPros Profile Is Under Verification', displayName: 'Complete Pro setup submitted', previewData: { businessName: 'Example Services', siteUrl: SITE_URL } } satisfies TemplateEntry
