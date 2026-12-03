import React from 'react'
import type { TemplateEntry } from './registry'
import {
  Content, CtaButton, Divider, EmailFooter, EmailHero, EmailShell, H2, HelpLine, HeroP, Kicker, P, SITE_URL,
  ServicesShowcase, ShareBlock, Steps,
} from './brand'

interface Props {
  siteUrl?: string
}

const Email = ({ siteUrl = SITE_URL }: Props) => (
  <EmailShell preview="Show it. We'll handle the rest.">
    <EmailHero siteUrl={siteUrl} badge="WELCOME TO GETPROS" title="Show it. We'll handle the rest.">
      <HeroP>
        Thanks for joining GetPros. We&apos;ll keep you updated on launches, new services and important GetPros updates.
      </HeroP>
    </EmailHero>
    <Content>
      <Kicker>How it works</Kicker>
      <H2>Get help in three simple steps</H2>
      <Steps items={[
        { title: 'Show GP the problem', body: 'Snap a photo or describe what you need.' },
        { title: 'GP finds the right service', body: 'We match your request across 226+ home & personal services.' },
        { title: 'We handle the rest', body: "We'll let you know as pros open up in your area." },
      ]} />
      <CtaButton href={`${siteUrl}/snap`}>Request your first service</CtaButton>
      <HelpLine />
    </Content>
    <Divider />
    <ServicesShowcase siteUrl={siteUrl} kicker="Explore" title="Everything your home needs" intro="From plumbing to beauty, browse services across every category." />
    <ShareBlock audience="customer" />
    <EmailFooter siteUrl={siteUrl} marketing reason="You're receiving this because you subscribed on GetPros.ai." />
  </EmailShell>
)

export const template = {
  component: Email,
  subject: 'Welcome to GetPros 👋',
  displayName: 'Newsletter welcome',
  previewData: { siteUrl: SITE_URL },
} satisfies TemplateEntry
