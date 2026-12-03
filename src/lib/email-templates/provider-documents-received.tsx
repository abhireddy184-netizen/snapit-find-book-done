import React from 'react'
import type { TemplateEntry } from './registry'
import { Content, CtaButton, EmailFooter, EmailHero, EmailShell, HelpLine, HeroP, P, SITE_URL, ShareBlock } from './brand'

interface Props {
  businessName?: string
  siteUrl?: string
}

const Email = ({ businessName, siteUrl = SITE_URL }: Props) => (
  <EmailShell preview="We've received your documents. The GetPros team will review them.">
    <EmailHero siteUrl={siteUrl} badge="DOCUMENTS RECEIVED" title="We've received your documents">
      <HeroP>Hi {businessName?.trim() || 'there'}, thank you for uploading your documents.</HeroP>
    </EmailHero>
    <Content>
      <P>
        A member of the GetPros team will review them along with your provider profile. Uploading documents does
        not approve your profile on its own — we&apos;ll email you once the review is complete, or if we need anything else.
      </P>
      <P>
        You can check the status of each file, or add a trade license that applies to your work, in your
        dashboard at any time.
      </P>
      <CtaButton href={`${siteUrl}/provider-dashboard?tab=documents`}>View my documents</CtaButton>
      <HelpLine />
      <P>Thank you,<br />The GetPros Team</P>
    </Content>
    <ShareBlock audience="pro" />
    <EmailFooter siteUrl={siteUrl} reason="You're receiving this because you uploaded documents for your GetPros provider profile." />
  </EmailShell>
)

export const template = {
  component: Email,
  subject: "We've received your GetPros provider documents",
  displayName: 'Provider documents received',
  previewData: { businessName: 'KYNGSTON SERVICES', siteUrl: SITE_URL },
} satisfies TemplateEntry
