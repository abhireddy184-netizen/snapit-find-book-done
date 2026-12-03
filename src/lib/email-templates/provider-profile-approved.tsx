import React from 'react'
import { Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
import {
  Content, CtaButton, Divider, EmailFooter, EmailHero, EmailShell, H2, HelpLine, HeroCard, HeroP,
  Kicker, P, SITE_URL, ServicesShowcase, ShareBlock, tokens,
} from './brand'

interface Props {
  businessName?: string
  siteUrl?: string
}

const Email = ({ businessName, siteUrl = SITE_URL }: Props) => {
  const biz = businessName?.trim()
  return (
    <EmailShell preview="Your GetPros provider profile has been approved by our team.">
      <EmailHero siteUrl={siteUrl} badge="PROFILE APPROVED" title="You're in." 
        extra={biz ? (
          <HeroCard>
            <Text style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#ffffff' }}>{biz}</Text>
            <Text style={{ margin: '2px 0 0', fontSize: '12px', color: tokens.textMuted }}>
              Verified GetPros provider · <span style={{ color: tokens.tealLight, fontWeight: 700 }}>✓ APPROVED</span>
            </Text>
          </HeroCard>
        ) : null}>
        <HeroP>
          {biz ? <>Your profile for <strong style={{ color: '#ffffff' }}>{biz}</strong> has been approved. </> : null}
          The GetPros team has reviewed and approved your provider business profile.
        </HeroP>
      </EmailHero>
      <Content>
        <P>Thank you for joining GetPros.</P>
        <Kicker>Your next step</Kicker>
        <H2>Add your price and weekly hours</H2>
        <P>
          Sign in to your provider dashboard to keep your services, service area and availability up to date,
          and finish payout setup if you haven&apos;t already. We&apos;ll notify you when services become available in your area.
        </P>
        <CtaButton href={`${siteUrl}/provider-dashboard`}>Add your price and weekly hours</CtaButton>
        <HelpLine />
        <P>The GetPros Team</P>
      </Content>
      <Divider />
      <ServicesShowcase siteUrl={siteUrl} />
      <ShareBlock audience="pro" />
      <EmailFooter
        siteUrl={siteUrl}
        reason="You're receiving this because a GetPros admin approved your provider profile on GetPros.ai. This approval reflects our team's review of your profile details."
      />
    </EmailShell>
  )
}

export const template = {
  component: Email,
  subject: 'Your Profile Is Approved',
  displayName: 'Provider profile approved',
  previewData: { businessName: 'KYNGSTON SERVICES', siteUrl: SITE_URL },
} satisfies TemplateEntry
