import React from 'react'
import type { TemplateEntry } from './registry'
import { Content, CtaButton, EmailFooter, EmailHero, EmailShell, HelpLine, HeroP, Kicker, P, SITE_URL } from './brand'

interface Props {
  name?: string
  acceptUrl?: string
  email?: string
}

const Email = ({ name, acceptUrl = `${SITE_URL}/admin/register`, email }: Props) => (
  <EmailShell preview="You've been invited to join the GetPros.ai team as an Operations Admin.">
    <EmailHero badge="ADMIN INVITATION" title="Join the GetPros team">
      <HeroP>{name?.trim() ? `Hi ${name.trim()}, you've` : "You've"} been invited to help run GetPros.ai as an Operations Admin.</HeroP>
    </EmailHero>
    <Content>
      <Kicker>How to accept</Kicker>
      <P>
        Create your account{email ? <> with <strong>{email}</strong></> : null} (or sign in if you already have one),
        confirm your email address, then sign in at the admin sign-in page. Access is only granted to this exact,
        confirmed email address.
      </P>
      <CtaButton href={acceptUrl}>Accept invitation</CtaButton>
      <P>Already have a GetPros account with this email? Sign in at {SITE_URL}/admin/login.</P>
      <HelpLine />
      <P>The GetPros Team</P>
    </Content>
    <EmailFooter reason="You're receiving this because the GetPros.ai Super Admin invited this email address to the admin team. If you weren't expecting it, you can ignore this email." />
  </EmailShell>
)

export const template = {
  component: Email,
  subject: "You're invited to the GetPros.ai admin team",
  displayName: 'Admin invitation',
  previewData: { name: 'Nikhil', email: 'nikhil@example.com', acceptUrl: `${SITE_URL}/admin/register?email=nikhil%40example.com` },
} satisfies TemplateEntry
