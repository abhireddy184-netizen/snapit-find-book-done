import React from 'react'
import { Link, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
import {
  Content, CtaButton, Divider, EmailFooter, EmailHero, EmailShell, EmailVideoSlot, H2, HeroP, InfoCard, Kicker, P,
  SITE_URL, SUPPORT_EMAIL, ServicesShowcase, ShareBlock, Steps, tokens,
} from './brand'

interface Props {
  businessName?: string
  siteUrl?: string
  variant?: 'request' | 'reminder'
}

const doc = { margin: '0 0 6px', fontSize: '14px', lineHeight: '1.6', color: tokens.inkBody }

const Email = ({ businessName, siteUrl = SITE_URL, variant = 'request' }: Props) => {
  const link = `${siteUrl}/provider-dashboard?tab=documents`
  const reminder = variant === 'reminder'
  return (
    <EmailShell preview="Please securely upload a few documents in your GetPros provider dashboard.">
      <EmailHero siteUrl={siteUrl} badge={reminder ? 'REMINDER · DOCUMENTS' : 'DOCUMENTS NEEDED'} badgeTone="gold"
        title={reminder ? 'Reminder: documents for your provider profile review' : 'Documents for your provider profile review'}>
        <HeroP>
          Hi {businessName?.trim() || 'there'}, thank you for submitting your GetPros provider profile. To continue our
          review, please upload the documents below that apply to your business.
        </HeroP>
      </EmailHero>
      <Content>
        <Kicker>What we need</Kicker>
        <H2>Documents that apply to your business</H2>
        <InfoCard>
          <Text style={doc}>• Business registration</Text>
          <Text style={doc}>• Liability insurance certificate</Text>
          <Text style={{ ...doc, margin: 0 }}>• Any trade license that applies to the work you offer (for example, electrical work)</Text>
        </InfoCard>
        <Kicker>How to upload</Kicker>
        <Steps items={[
          { body: 'Sign in with your GetPros provider account.' },
          { body: 'Open Dashboard → Documents.' },
          { body: 'Select the document type.' },
          { body: 'Upload a PDF, JPG, PNG or WebP file (up to 10 MB).' },
        ]} />
        <CtaButton href={link}>Securely Upload Documents</CtaButton>
        <EmailVideoSlot />
        <InfoCard accent="gold">
          <Text style={{ ...doc, margin: 0 }}>
            <strong style={{ color: tokens.ink }}>For your security:</strong> please do not reply to this email with documents, and do
            not upload government photo IDs. Files you upload are private to you and the GetPros team and
            never appear on your public profile.
          </Text>
        </InfoCard>
        <P>
          Our team reviews every document and will contact you once the review is complete. Questions?
          Reach us at <Link href={`mailto:${SUPPORT_EMAIL}`} style={{ color: tokens.teal }}>{SUPPORT_EMAIL}</Link>.
        </P>
        <P>Thank you,<br />The GetPros Team</P>
      </Content>
      <Divider />
      <ServicesShowcase siteUrl={siteUrl} title="Customers are waiting for pros like you" />
      <ShareBlock audience="pro" />
      <EmailFooter
        siteUrl={siteUrl}
        reason="You're receiving this because you submitted a provider profile on GetPros.ai and our team requested documents for its review."
      />
    </EmailShell>
  )
}

export const template = {
  component: Email,
  subject: (d: Record<string, any>) =>
    d['variant'] === 'reminder'
      ? 'Reminder: Upload Documents for Your GetPros Provider Profile'
      : 'Action Needed: Upload Documents for Your GetPros Provider Profile',
  displayName: 'Provider documents request',
  previewData: { businessName: 'KYNGSTON SERVICES', siteUrl: SITE_URL },
} satisfies TemplateEntry
