import React from 'react'
import type { TemplateEntry } from './registry'
import { Content, CtaButton, EmailFooter, EmailHero, EmailShell, HelpLine, HeroP, SITE_URL, ShareBlock } from './brand'

interface Props {
  service?: string
  zip?: string
  category?: string
  siteUrl?: string
}

const Email = ({ service = 'your service', zip, category, siteUrl = SITE_URL }: Props) => (
  <EmailShell preview={`${service} is now available${zip ? ` in ${zip}` : ''} on GetPros`}>
    <EmailHero siteUrl={siteUrl} badge="NOW AVAILABLE" title="Good news: it's here!">
      <HeroP>
        You asked us to let you know when {service} was available{zip ? ` in ZIP ${zip}` : ''}. An approved GetPros pro
        can now take bookings in your area.
      </HeroP>
    </EmailHero>
    <Content>
      <CtaButton href={category ? `${siteUrl}/services/${category}` : `${siteUrl}/services`}>Book now</CtaButton>
      <HelpLine />
    </Content>
    <ShareBlock audience="customer" />
    <EmailFooter siteUrl={siteUrl} reason="You're receiving this because you asked GetPros to tell you when this service was available." />
  </EmailShell>
)

export const template = {
  component: Email,
  subject: 'GetPros is now available in your area',
  displayName: 'Service now available',
  previewData: { service: 'Appliance repair', zip: '92131', category: 'appliances', siteUrl: SITE_URL },
} satisfies TemplateEntry
