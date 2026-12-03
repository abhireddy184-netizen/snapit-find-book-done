import React from 'react'
import { Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
import { Content, EmailFooter, EmailHero, EmailShell, HeroP, brand } from './brand'

import { CONTACT_EMAIL } from '@/lib/brand'

export const INTERNAL_LEAD_RECIPIENT = CONTACT_EMAIL

export type LeadType = 'provider' | 'subscriber' | 'early_access' | 'account' | 'booking' | 'profile_complete' | 'order'

interface Props {
  leadType?: LeadType
  name?: string | null
  email?: string | null
  phone?: string | null
  businessName?: string | null
  service?: string | null
  city?: string | null
  state?: string | null
  zip?: string | null
  location?: string | null
  source?: string | null
  note?: string | null
  submittedAt?: string | null
  reactivated?: boolean
  yearsExperience?: number | null
  attribution?: Record<string, string | null | undefined> | null
  adminUrl?: string | null
}

const TYPE_LABEL: Record<LeadType, string> = {
  provider: 'Pro lead (Join as a Pro)',
  subscriber: 'Newsletter subscriber',
  early_access: 'Customer early access',
  account: 'New account',
  booking: 'Booking request',
  order: 'New service order (card saved, needs a pro)',
  profile_complete: 'Pro business profile completed — needs manual review',
}

export function leadPlace(d: Props): string {
  const cs = [d.city, d.state].filter(Boolean).join(', ')
  return cs || d.zip || d.location || 'Unknown location'
}

const InternalLeadEmail = (props: Props) => {
  const type = props.leadType ?? 'subscriber'
  const rows: Array<[string, string | null | undefined]> = [
    ['Lead type', TYPE_LABEL[type] + (props.reactivated ? ' (reactivated)' : '')],
    ['Name', props.name],
    ['Email', props.email],
    ['Phone', props.phone],
    [type === 'booking' ? 'Pro' : 'Business', props.businessName],
    ['Service / category', props.service],
    ['City / State', [props.city, props.state].filter(Boolean).join(', ') || null],
    ['ZIP', props.zip],
    ['Location entered', props.location],
    ['Years of experience', props.yearsExperience != null ? String(props.yearsExperience) : null],
    ['Source', props.source],
    ...Object.entries(props.attribution ?? {}).map(([k, v]) => [k, v] as [string, string | null | undefined]),
    ['Note', props.note],
    ['Admin review (sign-in required)', props.adminUrl],
    ['Submitted', props.submittedAt ? new Date(props.submittedAt).toUTCString() : null],
  ]
  return (
    <EmailShell preview={`New GetPros lead: ${props.email ?? 'unknown'}`}>
      <EmailHero badge="INTERNAL" title="New GetPros lead">
        <HeroP>Internal notification — reply to this email to contact the lead directly.</HeroP>
      </EmailHero>
      <Content>
        <Section style={{ border: `1px solid ${brand.line}`, borderRadius: '12px', padding: '8px 16px', margin: '0 0 24px' }}>
          {rows
            .filter(([, v]) => v != null && String(v).trim() !== '')
            .map(([k, v]) => (
              <Text key={k} style={{ margin: '8px 0', fontSize: '14px', color: brand.body }}>
                <strong style={{ color: brand.ink }}>{k}:</strong> {String(v)}
              </Text>
            ))}
        </Section>
      </Content>
      <EmailFooter reason="Internal GetPros operations notification." />
    </EmailShell>
  )
}

export const template = {
  component: InternalLeadEmail,
  to: INTERNAL_LEAD_RECIPIENT,
  displayName: 'Internal: new lead notification',
  subject: (d: Record<string, any>) => {
    const p = d as Props
    if (p.leadType === 'provider') return `New GetPros Pro lead — ${p.service ?? 'Unknown category'} — ${leadPlace(p)}`
    if (p.leadType === 'early_access') return `New GetPros early-access lead — ${p.service ?? 'Unknown service'} — ${leadPlace(p)}`
    if (p.leadType === 'order') return `New GetPros order — ${p.service ?? 'Service'} — ${p.zip ?? ''} — ${p.email ?? 'unknown'}`
    if (p.leadType === 'booking') return `New GetPros booking request — ${p.service ?? 'Service'} — ${p.email ?? 'unknown'}`
    if (p.leadType === 'profile_complete') return `GetPros Pro profile ready for review — ${p.businessName ?? 'Pro'} — ${p.service ?? ''} ${p.zip ?? ''}`.trim()
    if (p.leadType === 'account') return `New GetPros ${p.service ?? 'account'} — ${p.email ?? 'unknown'}`
    return `New GetPros subscriber — ${p.email ?? 'unknown'}`
  },
  previewData: {
    leadType: 'provider',
    name: 'Jamie Rivera',
    email: 'jamie@example.com',
    phone: '(555) 010-2030',
    businessName: 'Rivera Plumbing',
    service: 'Plumbing',
    city: 'Katy',
    state: 'TX',
    zip: '77494',
    source: 'provider_interest',
    submittedAt: '2026-09-28T06:00:00Z',
  },
} satisfies TemplateEntry
