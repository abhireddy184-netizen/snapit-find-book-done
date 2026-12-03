import React from 'react'
import { Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
import { Content, CtaButton, EmailFooter, EmailHero, EmailShell, HeroP, InfoCard, P, SITE_URL, ShareBlock, Steps, brand } from './brand'

interface Props {
  fullName?: string
  categoryLabel?: string
  city?: string
  state?: string
  siteUrl?: string
}

const Email = ({
  fullName = 'there',
  categoryLabel = 'your trade',
  city,
  state,
  siteUrl = SITE_URL,
}: Props) => (
  <EmailShell preview="We've received your GetPros provider interest registration.">
    <EmailHero siteUrl={siteUrl} badge="INTEREST RECEIVED" title={`Thanks, ${fullName} — we've got your details.`}>
      <HeroP>
        You registered your interest in joining GetPros as a professional for{' '}
        <strong style={{ color: '#ffffff' }}>{categoryLabel}</strong>
        {city ? ` around ${city}${state ? `, ${state}` : ''}` : ''}.
      </HeroP>
    </EmailHero>
    <Content>
      <InfoCard accent="gold">
        <Text style={noticeTitle}>This is not approval or verification yet</Text>
        <Text style={noticeBody}>
          Registering interest simply tells us where to open next. It does not create an
          account, and it does not make you a verified GetPros pro. Verification happens after
          a manual review of a completed business profile.
        </Text>
      </InfoCard>
      <P>
        <strong>Your next step:</strong> create your free provider account with this same
        email address. We&apos;ll carry the details you just gave us straight into your
        business profile so you don&apos;t have to type them twice.
      </P>
      <CtaButton href={`${siteUrl}/register?role=provider`}>Create your provider account</CtaButton>
      <Steps items={[
        { title: 'Register interest ✓' },
        { title: 'Create your provider account' },
        { title: 'Complete your business profile' },
        { title: 'GetPros review' },
      ]} />
    </Content>
    <ShareBlock audience="pro" />
    <EmailFooter
      siteUrl={siteUrl}
      reason="You're receiving this because you registered provider interest on GetPros.ai."
    />
  </EmailShell>
)

export const template = {
  component: Email,
  subject: 'We received your GetPros provider interest',
  displayName: 'Provider interest confirmation',
  previewData: {
    fullName: 'Jamie',
    categoryLabel: 'Plumbing',
    city: 'Frisco',
    state: 'TX',
    siteUrl: SITE_URL,
  },
} satisfies TemplateEntry

const noticeTitle = { fontSize: '13px', fontWeight: 700 as const, color: '#8A6A2F', margin: '0 0 6px' }
const noticeBody = { fontSize: '13px', lineHeight: '1.6', color: brand.body, margin: 0 }
