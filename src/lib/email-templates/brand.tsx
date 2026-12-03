import React from 'react'
import { Body, Button, Column, Container, Head, Heading, Html, Img, Link, Preview, Row, Section, Text } from '@react-email/components'
import { CONTACT_EMAIL, PROVIDER_TUTORIAL_VIDEO_URL, SITE_URL as BRAND_SITE_URL } from '@/lib/brand'
import plumbingImg from '@/assets/email/gp-service-plumbing.jpg.asset.json'
import beautyImg from '@/assets/email/gp-service-beauty.jpg.asset.json'
import cleaningImg from '@/assets/email/gp-service-cleaning.jpg.asset.json'
import electricalImg from '@/assets/email/gp-service-electrical.jpg.asset.json'
import lawnImg from '@/assets/email/gp-service-lawn.jpg.asset.json'
import handymanImg from '@/assets/email/gp-service-handyman.jpg.asset.json'
import hvacImg from '@/assets/email/gp-service-hvac.jpg.asset.json'
import paintingImg from '@/assets/email/gp-service-painting.jpg.asset.json'
import pestImg from '@/assets/email/gp-service-pest.jpg.asset.json'
import collageImg from '@/assets/email/gp-services-collage.png.asset.json'

/**
 * Shared GetPros email design system (dark hero + light body + dark share/footer).
 * Email-only tokens live here; src/lib/brand.ts colours style the website and stay untouched.
 */

export const SITE_URL = BRAND_SITE_URL
export const SUPPORT_EMAIL = CONTACT_EMAIL
export const INSTAGRAM_URL = 'https://instagram.com/getprosai'
export const PRO_SHARE_URL = 'https://getpros.ai/register?role=provider'
export const CUSTOMER_SHARE_URL = 'https://getpros.ai'

export const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"

export const tokens = {
  navy: '#070B14',
  navy2: '#0B1220',
  navySection: '#0C1424',
  teal: '#0FA3B1',
  tealDeep: '#0B7F7A',
  tealLight: '#3EEFDA',
  gold: '#E2C58A',
  goldDeep: '#C9A36A',
  text: '#F7FAFC',
  textBody: '#D5DEEA',
  textMuted: '#A8B6C8',
  ink: '#0B1220',
  inkBody: '#475569',
  inkMuted: '#64748B',
  line: '#E6EBF1',
}

/** Kept for templates that read these names. */
export const brand = {
  ink: tokens.ink,
  body: tokens.inkBody,
  muted: tokens.inkMuted,
  primary: tokens.teal,
  secondary: tokens.navy2,
  line: tokens.line,
  surface: '#F5F8FB',
}

export const emailStyles = {
  main: { backgroundColor: '#ffffff', fontFamily: FONT, color: tokens.ink, margin: 0, padding: '16px 0' } as const,
  container: {
    maxWidth: '600px',
    width: '100%',
    margin: '0 auto',
    padding: 0,
    borderRadius: '20px',
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    border: `1px solid ${tokens.line}`,
  } as const,
  heading: { fontSize: '22px', lineHeight: '1.3', margin: '6px 0 10px', color: tokens.ink, fontWeight: 800 } as const,
  paragraph: { fontSize: '15px', lineHeight: '1.65', color: tokens.inkBody, margin: '0 0 14px' } as const,
  button: {
    display: 'inline-block',
    backgroundColor: tokens.teal,
    color: '#ffffff',
    textDecoration: 'none',
    padding: '16px 40px',
    borderRadius: '999px',
    border: `1px solid ${tokens.gold}`,
    fontWeight: 700 as const,
    fontSize: '15px',
    lineHeight: '1.2',
  } as const,
  hr: { border: 'none', borderTop: `1px solid ${tokens.line}`, margin: '28px 0 0' } as const,
  small: { fontSize: '12px', lineHeight: '1.7', color: tokens.inkMuted, margin: '0 0 6px' } as const,
}

/** Absolute https URL for an asset pointer (email clients need absolute images). */
export const abs = (url: string) => (/^https?:\/\//.test(url) ? url : `${SITE_URL}${url}`)
/** Keep times like "10:00 AM" on one line. */
export const nbspTime = (s: string) => s.replace(/(\d)\s+(AM|PM|am|pm)\b/g, '$1\u00A0$2')

/** Text wordmark: Get (white or navy) Pros (light teal) .ai (gold). */
export function EmailWordmark({ siteUrl = SITE_URL, size = 26, onLight = false }: { siteUrl?: string; size?: number; onLight?: boolean }) {
  return (
    <Link href={siteUrl} style={{ textDecoration: 'none' }}>
      <span style={{ fontFamily: FONT, fontSize: `${size}px`, fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1 }}>
        <span style={{ color: onLight ? tokens.navy2 : '#ffffff' }}>Get</span>
        <span style={{ color: onLight ? tokens.teal : tokens.tealLight }}>Pros</span>
        <span style={{ color: tokens.goldDeep }}>.ai</span>
      </span>
    </Link>
  )
}

const heroBg = {
  backgroundColor: tokens.navy,
  backgroundImage: `linear-gradient(180deg, ${tokens.navy} 0%, ${tokens.navy2} 60%, #0E2A2E 100%)`,
}

/** Compact dark header (wordmark + gold kicker). Templates without a full hero use this. */
export function EmailHeader({ siteUrl = SITE_URL }: { siteUrl?: string }) {
  return (
    <Section style={{ ...heroBg, padding: '30px 24px 26px', textAlign: 'center' }}>
      <EmailWordmark siteUrl={siteUrl} />
      <Text style={kicker}>Show it. We&apos;ll handle the rest.</Text>
    </Section>
  )
}

const kicker = {
  margin: '10px 0 0',
  fontSize: '11px',
  letterSpacing: '0.18em',
  textTransform: 'uppercase' as const,
  color: tokens.gold,
  fontWeight: 600,
}

type BadgeTone = 'teal' | 'gold'

/** Full dark hero: wordmark, kicker, pill badge, H1, supporting copy, optional extra (cards/progress). */
export function EmailHero({
  siteUrl = SITE_URL, badge, badgeTone = 'teal', title, children, extra,
}: {
  siteUrl?: string
  badge?: string
  badgeTone?: BadgeTone
  title: React.ReactNode
  children?: React.ReactNode
  extra?: React.ReactNode
}) {
  const c = badgeTone === 'gold' ? tokens.gold : tokens.tealLight
  return (
    <Section style={{ ...heroBg, padding: '34px 28px 34px', textAlign: 'center' }}>
      <EmailWordmark siteUrl={siteUrl} />
      <Text style={kicker}>Show it. We&apos;ll handle the rest.</Text>
      {badge ? (
        <Text style={{ margin: '24px 0 0' }}>
          <span style={{
            display: 'inline-block', padding: '7px 14px', borderRadius: '999px',
            border: `1px solid ${c}`, backgroundColor: 'rgba(15,163,177,0.12)',
            color: c, fontSize: '11px', fontWeight: 700, letterSpacing: '0.14em',
          }}>
            <span style={{
              display: 'inline-block', width: '16px', height: '16px', lineHeight: '16px', borderRadius: '999px',
              backgroundColor: badgeTone === 'gold' ? tokens.goldDeep : tokens.teal, color: '#ffffff',
              fontSize: '10px', textAlign: 'center', marginRight: '7px',
            }}>{badgeTone === 'gold' ? '!' : '✓'}</span>
            {badge}
          </span>
        </Text>
      ) : null}
      <Heading as="h1" style={{ margin: '18px 0 12px', fontSize: '30px', lineHeight: '1.2', fontWeight: 800, color: tokens.text, letterSpacing: '-0.02em' }}>
        {title}
      </Heading>
      {children}
      {extra}
    </Section>
  )
}

export const HeroP = ({ children }: { children: React.ReactNode }) => (
  <Text style={{ margin: '0 auto 6px', maxWidth: '460px', fontSize: '15px', lineHeight: '1.6', color: tokens.textBody }}>{children}</Text>
)
export const HeroStrong = ({ children }: { children: React.ReactNode }) => (
  <strong style={{ color: '#ffffff' }}>{children}</strong>
)

/** Rounded translucent card inside the hero. */
export function HeroCard({ children }: { children: React.ReactNode }) {
  return (
    <Section style={{ margin: '22px auto 0', maxWidth: '460px', backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(226,197,138,0.28)', borderRadius: '14px', padding: '16px 18px', textAlign: 'left' }}>
      {children}
    </Section>
  )
}

/** Light content area with consistent padding. */
export function Content({ children }: { children: React.ReactNode }) {
  return <Section style={{ padding: '30px 32px 8px', backgroundColor: '#ffffff' }}>{children}</Section>
}

export const Kicker = ({ children }: { children: React.ReactNode }) => (
  <Text style={{ margin: '0 0 6px', fontSize: '11px', letterSpacing: '0.16em', textTransform: 'uppercase', color: tokens.inkMuted, fontWeight: 700 }}>{children}</Text>
)
export const H2 = ({ children }: { children: React.ReactNode }) => (
  <Heading as="h2" style={emailStyles.heading}>{children}</Heading>
)
export const P = ({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) => (
  <Text style={{ ...emailStyles.paragraph, ...style }}>{children}</Text>
)

/** Primary teal + gold-border pill CTA, centred. */
export function CtaButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Section style={{ textAlign: 'center', margin: '8px 0 14px' }}>
      <Button href={href} style={emailStyles.button}>{children}</Button>
    </Section>
  )
}

export function HelpLine() {
  return (
    <Text style={{ ...emailStyles.small, textAlign: 'center', margin: '0 0 8px' }}>
      Questions? We&apos;re here to help at{' '}
      <Link href={`mailto:${SUPPORT_EMAIL}`} style={{ color: tokens.teal, fontWeight: 700, textDecoration: 'none' }}>{SUPPORT_EMAIL}</Link>.
    </Text>
  )
}

/** Light info card with teal/gold hairline. */
export function InfoCard({ children, accent = 'teal' }: { children: React.ReactNode; accent?: 'teal' | 'gold' }) {
  return (
    <Section style={{ backgroundColor: '#F5F8FB', border: `1px solid ${tokens.line}`, borderLeft: `4px solid ${accent === 'gold' ? tokens.goldDeep : tokens.teal}`, borderRadius: '12px', padding: '14px 16px', margin: '6px 0 18px' }}>
      {children}
    </Section>
  )
}

/** Numbered step list with navy circles. */
export function Steps({ items }: { items: Array<{ title?: React.ReactNode; body?: React.ReactNode }> }) {
  return (
    <Section style={{ margin: '4px 0 12px' }}>
      {items.map((s, i) => (
        <Row key={i} style={{ marginBottom: '14px' }}>
          <Column style={{ width: '38px', verticalAlign: 'top' }}>
            <span style={{ display: 'inline-block', width: '26px', height: '26px', lineHeight: '26px', borderRadius: '999px', backgroundColor: tokens.navy2, color: '#ffffff', fontSize: '13px', fontWeight: 700, textAlign: 'center' }}>{i + 1}</span>
          </Column>
          <Column style={{ verticalAlign: 'top' }}>
            {s.title ? <Text style={{ margin: '3px 0 2px', fontSize: '15px', fontWeight: 700, color: tokens.ink }}>{s.title}</Text> : null}
            {s.body ? <Text style={{ margin: s.title ? 0 : '3px 0 0', fontSize: s.title ? '13px' : '15px', lineHeight: '1.6', color: tokens.inkBody }}>{s.body}</Text> : null}
          </Column>
        </Row>
      ))}
    </Section>
  )
}

export function Divider() {
  return <Section style={{ padding: '0 32px' }}><Section style={{ borderTop: `1px solid ${tokens.line}`, margin: '14px 0 0' }} /></Section>
}

const SERVICES = [
  { label: 'Plumbing', img: plumbingImg.url },
  { label: 'Beauty', img: beautyImg.url },
  { label: 'Cleaning', img: cleaningImg.url },
  { label: 'Electrical', img: electricalImg.url },
  { label: 'Lawn Care', img: lawnImg.url },
  { label: 'Handyman', img: handymanImg.url },
  { label: 'HVAC', img: hvacImg.url },
  { label: 'Painting', img: paintingImg.url },
  { label: 'Pest Control', img: pestImg.url },
]

/** "226+ services. One app." banner + 3x3 photo grid + browse link. */
export function ServicesShowcase({
  siteUrl = SITE_URL,
  kicker: k = 'Your marketplace',
  title = 'Customers are looking for pros like you',
  intro = 'GetPros brings people who need home & personal services together with trusted providers across categories.',
}: { siteUrl?: string; kicker?: string; title?: string; intro?: string }) {
  return (
    <>
      <Section style={{ marginTop: '28px' }}>
        <Link href={`${siteUrl}/services`}>
          <Img src={abs(collageImg.url)} width="600" alt="226+ services. One app. Home & personal help, all in one place." style={{ display: 'block', width: '100%', height: 'auto', border: 0 }} />
        </Link>
      </Section>
      <Section style={{ padding: '30px 32px 8px' }}>
        <Kicker>{k}</Kicker>
        <H2>{title}</H2>
        <P>{intro}</P>
        {[0, 3, 6].map((start) => (
          <Row key={start}>
            {SERVICES.slice(start, start + 3).map((s) => (
              <Column key={s.label} style={{ width: '33.33%', padding: '6px', verticalAlign: 'top' }}>
                <Section style={{ border: `1px solid ${tokens.line}`, borderRadius: '12px', overflow: 'hidden', backgroundColor: '#ffffff' }}>
                  <Img src={abs(s.img)} width="164" alt={`${s.label} professional at work`} style={{ display: 'block', width: '100%', height: 'auto', border: 0 }} />
                  <Text style={{ margin: 0, padding: '10px 4px', textAlign: 'center', fontSize: '12px', fontWeight: 700, color: tokens.ink }}>{s.label}</Text>
                </Section>
              </Column>
            ))}
          </Row>
        ))}
        <Text style={{ textAlign: 'center', margin: '18px 0 0' }}>
          <Link href={`${siteUrl}/services`} style={{ color: tokens.tealDeep, fontWeight: 700, fontSize: '14px', textDecoration: 'none' }}>
            Browse all 226+ services →
          </Link>
        </Text>
      </Section>
    </>
  )
}

const SHARE_MSG_PREFIX = "I%27m%20using%20GetPros%20for%20home%20%26%20personal%20services.%20Join%20me%3A%20"
export function shareLinks(url: string) {
  const msg = SHARE_MSG_PREFIX + encodeURIComponent(url)
  return {
    whatsapp: `https://wa.me/?text=${msg}`,
    sms: `sms:?&body=${msg}`,
    email: `mailto:?subject=Try%20GetPros&body=${msg}`,
  }
}

/** Dark share card. audience='pro' shares Pro sign-up; 'customer' shares the marketing site. */
export function ShareBlock({ audience }: { audience: 'pro' | 'customer' }) {
  const url = audience === 'pro' ? PRO_SHARE_URL : CUSTOMER_SHARE_URL
  const l = shareLinks(url)
  const btn = { display: 'inline-block', padding: '11px 18px', borderRadius: '999px', backgroundColor: '#16213A', border: '1px solid rgba(255,255,255,0.12)', color: '#ffffff', fontSize: '13px', fontWeight: 700, textDecoration: 'none', margin: '4px' }
  return (
    <Section style={{ padding: '28px 32px 34px' }}>
      <Section style={{ backgroundColor: tokens.navySection, borderRadius: '18px', padding: '28px 22px', textAlign: 'center', border: '1px solid rgba(226,197,138,0.18)' }}>
        <Text style={{ ...kicker, margin: '0 0 8px', color: tokens.textMuted }}>Share GetPros</Text>
        <Heading as="h2" style={{ margin: '0 0 10px', fontSize: '22px', fontWeight: 800, color: tokens.text }}>Share with friends &amp; family</Heading>
        <Text style={{ margin: '0 auto 18px', maxWidth: '420px', fontSize: '14px', lineHeight: '1.6', color: tokens.textBody }}>
          {audience === 'pro'
            ? 'Know a skilled pro looking for new customers? Invite them to join GetPros.'
            : 'Know someone who could use a hand around the house? Share GetPros with them.'}
        </Text>
        <Text style={{ margin: '0 0 16px', padding: '12px', borderRadius: '10px', border: '1px solid rgba(62,239,218,0.25)', fontFamily: 'Menlo, Consolas, monospace', fontSize: '13px', color: tokens.tealLight, wordBreak: 'break-all' }}>
          <Link href={url} style={{ color: tokens.tealLight, textDecoration: 'none' }}>{url}</Link>
        </Text>
        <Text style={{ margin: 0 }}>
          <Link href={l.whatsapp} style={btn}>WhatsApp</Link>
          <Link href={l.sms} style={btn}>Text message</Link>
          <Link href={l.email} style={btn}>Email</Link>
        </Text>
      </Section>
    </Section>
  )
}

export function EmailFooter({
  siteUrl = SITE_URL,
  /** Subscriber emails explain unsubscribe; transactional emails do not. */
  marketing = false,
  reason,
}: {
  siteUrl?: string
  marketing?: boolean
  reason?: string
}) {
  const s = { margin: '0 0 6px', fontSize: '12px', lineHeight: '1.7', color: tokens.textMuted, textAlign: 'center' as const }
  const a = { color: tokens.tealLight, textDecoration: 'none' }
  return (
    <Section style={{ backgroundColor: tokens.navy, padding: '30px 28px 26px', textAlign: 'center' }}>
      <EmailWordmark siteUrl={siteUrl} size={20} />
      <Text style={{ ...s, margin: '10px 0 12px', color: tokens.textBody }}>AI-powered home &amp; personal services marketplace</Text>
      <Text style={{ ...s, margin: '0 0 18px' }}>
        <Link href={`mailto:${SUPPORT_EMAIL}`} style={a}>{SUPPORT_EMAIL}</Link>
        {'  ·  '}
        <Link href={INSTAGRAM_URL} style={a}>Instagram @getprosai</Link>
      </Text>
      <Section style={{ borderTop: `1px solid ${tokens.goldDeep}`, opacity: 0.6, margin: '0 0 16px' }} />
      {reason ? <Text style={s}>{reason}</Text> : null}
      {marketing ? (
        <Text style={s}>Don&apos;t want these updates? Use the unsubscribe link below to opt out at any time.</Text>
      ) : null}
      <Text style={s}>
        <Link href={`mailto:${SUPPORT_EMAIL}`} style={{ color: tokens.textBody, textDecoration: 'underline' }}>Contact support</Link>
      </Text>
      <Text style={{ ...s, color: '#6B7A90', margin: '8px 0 0' }}>© GetPros.ai. All rights reserved.</Text>
    </Section>
  )
}

/** Html/Body/Container shell shared by every template. */
export function EmailShell({ preview, children, lang = 'en' }: { preview: string; children: React.ReactNode; lang?: string }) {
  return (
    <Html lang={lang} dir="ltr">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={emailStyles.main}>
        <Container style={emailStyles.container}>{children}</Container>
      </Body>
    </Html>
  )
}

/** Optional tutorial-video link. Renders nothing until PROVIDER_TUTORIAL_VIDEO_URL is set. */
export function EmailVideoSlot({ url = PROVIDER_TUTORIAL_VIDEO_URL }: { url?: string }) {
  if (!url || !/^https:\/\//.test(url)) return null
  return (
    <Section style={{ margin: '18px 0' }}>
      <Link href={url} style={{ color: tokens.teal, fontWeight: 700, fontSize: '14px' }}>
        ▶ Watch the 2-minute GetPros setup video
      </Link>
    </Section>
  )
}
