import React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
import { EmailFooter, EmailHeader, SITE_URL, emailStyles } from './brand'

interface Props {
  service?: string
  zip?: string
  category?: string
  siteUrl?: string
}

const Email = ({ service = 'your service', zip, category, siteUrl = SITE_URL }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{service} is now available{zip ? ` in ${zip}` : ''} on GetPros</Preview>
    <Body style={emailStyles.main}>
      <Container style={emailStyles.container}>
        <EmailHeader siteUrl={siteUrl} />
        <Heading style={emailStyles.heading}>Good news: it&apos;s here!</Heading>
        <Text style={emailStyles.paragraph}>
          You asked us to let you know when {service} was available{zip ? ` in ZIP ${zip}` : ''}. An approved GetPros pro
          can now take bookings in your area.
        </Text>
        <Button style={emailStyles.button} href={category ? `${siteUrl}/services/${category}` : `${siteUrl}/services`}>
          Book now
        </Button>
        <EmailFooter siteUrl={siteUrl} reason="You're receiving this because you asked GetPros to tell you when this service was available." />
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: 'GetPros is now available in your area',
  displayName: 'Service now available',
  previewData: { service: 'Appliance repair', zip: '92131', category: 'appliances', siteUrl: SITE_URL },
} satisfies TemplateEntry
