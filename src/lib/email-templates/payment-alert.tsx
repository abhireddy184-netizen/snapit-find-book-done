import React from 'react'
import type { TemplateEntry } from './registry'
import { Content, CtaButton, EmailFooter, EmailHero, EmailShell, HelpLine, HeroP, SITE_URL, ShareBlock, nbspTime } from './brand'

interface Props {
  service?: string
  when?: string
  siteUrl?: string
}

const Email = ({ service = 'your job', when, siteUrl = SITE_URL }: Props) => (
  <EmailShell preview="The customer's card hold didn't go through">
    <EmailHero siteUrl={siteUrl} badge="PAYMENT ALERT" badgeTone="gold" title="Card hold didn't go through">
      <HeroP>
        We couldn&apos;t place the card hold for {service}{when ? ` on ${nbspTime(when)}` : ''}. We&apos;ve asked the
        customer to update their card and will retry automatically once they do.
      </HeroP>
    </EmailHero>
    <Content>
      <CtaButton href={`${siteUrl}/provider-dashboard`}>Open your dashboard</CtaButton>
      <HelpLine />
    </Content>
    <ShareBlock audience="pro" />
    <EmailFooter siteUrl={siteUrl} reason="You're receiving this because you're the pro on this GetPros booking." />
  </EmailShell>
)

export const template = {
  component: Email,
  subject: 'GetPros: a card hold for your job failed',
  displayName: 'Pro payment alert',
  previewData: { service: 'Faucet repair', when: 'Oct 10, 10:00 AM', siteUrl: SITE_URL },
} satisfies TemplateEntry
