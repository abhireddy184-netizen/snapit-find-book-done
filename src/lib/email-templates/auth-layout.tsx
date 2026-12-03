import React from 'react'
import { Text } from '@react-email/components'
import { Content, CtaButton, EmailFooter, EmailHero, EmailShell, SITE_URL, emailStyles } from './brand'

/** Shared GetPros layout for every auth email: dark hero header, teal+gold CTA, dark footer. */
export function AuthLayout({
  preview, title, children, cta, note,
}: {
  preview: string
  title: string
  children: React.ReactNode
  cta?: { href: string; label: string }
  note?: string
}) {
  return (
    <EmailShell preview={preview}>
      <EmailHero siteUrl={SITE_URL} title={title} />
      <Content>
        {children}
        {cta ? <CtaButton href={cta.href}>{cta.label}</CtaButton> : null}
        {note ? <Text style={{ ...emailStyles.small, margin: '18px 0 22px' }}>{note}</Text> : null}
      </Content>
      <EmailFooter siteUrl={SITE_URL} />
    </EmailShell>
  )
}

export const P = ({ children }: { children: React.ReactNode }) => (
  <Text style={emailStyles.paragraph}>{children}</Text>
)
