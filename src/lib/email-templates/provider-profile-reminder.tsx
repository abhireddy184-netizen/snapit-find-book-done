import React from 'react'
import { Link, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
import {
  Content, CtaButton, Divider, EmailFooter, EmailHero, EmailShell, EmailVideoSlot, H2, HeroP, InfoCard, Kicker, P,
  SITE_URL, SUPPORT_EMAIL, ServicesShowcase, ShareBlock, Steps, tokens,
} from './brand'

/**
 * Pro welcome (right after signup) and 24h/48h reminders — one bilingual
 * English + US Spanish email. Service photos come from the shared
 * email showcase, referenced by absolute HTTPS URLs.
 */

interface Props {
  name?: string
  siteUrl?: string
  variant?: 'welcome' | 'reminder'
}

const copy = {
  en: {
    welcomeHeading: (n?: string) => (n ? `Welcome to GetPros, ${n}` : 'Welcome to GetPros'),
    reminderHeading: (n?: string) => (n ? `${n}, your GetPros profile is almost done` : 'Your GetPros profile is almost done'),
    welcomeIntro: 'Your Pro account is ready. Finish your setup and send your profile for review.',
    reminderIntro: "A friendly reminder: your profile hasn't been sent for review yet.",
    status: 'Status: setup not submitted yet',
    stepsTitle: 'Your next steps',
    steps: [
      'Add your services, service city, ZIP code, travel radius and business details.',
      'No credential uploads are required for basic profile review. You may optionally upload business registration, liability insurance or a trade license privately in setup. Service-specific license and insurance requirements still apply before doing that work.',
      "Submit your profile. Our team reviews it. You can't be listed or booked until GetPros approves you.",
      'After approval, set up payouts before you take paid bookings.',
    ],
    draft: 'You can save a draft and come back anytime.',
    safety: "Sign in with your Pro account to continue. Never send documents by email, and don't upload government photo IDs.",
  },
  es: {
    welcomeHeading: (n?: string) => (n ? `Te damos la bienvenida a GetPros, ${n}` : 'Te damos la bienvenida a GetPros'),
    reminderHeading: (n?: string) => (n ? `${n}, tu perfil de GetPros está casi listo` : 'Tu perfil de GetPros está casi listo'),
    welcomeIntro: 'Tu cuenta Pro está lista. Termina tu registro y envía tu perfil para revisión.',
    reminderIntro: 'Un recordatorio amistoso: tu perfil aún no se ha enviado para revisión.',
    status: 'Estado: registro aún no enviado',
    stepsTitle: 'Tus próximos pasos',
    steps: [
      'Agrega tus servicios, ciudad, código postal, distancia que cubres y los datos de tu negocio.',
      'No necesitas subir credenciales para la revisión de tu perfil básico. Si quieres, puedes subir el registro de tu negocio, tu seguro de responsabilidad civil o tu licencia de oficio de forma privada. Los requisitos de licencia y seguro de cada servicio siguen vigentes antes de realizar ese trabajo.',
      'Envía tu perfil. Nuestro equipo lo revisará. No podrás aparecer en el sitio ni recibir reservas hasta que GetPros te apruebe.',
      'Después de la aprobación, configura tus pagos antes de aceptar trabajos pagados.',
    ],
    draft: 'Puedes guardar un borrador y volver cuando quieras.',
    safety: 'Inicia sesión con tu cuenta Pro para continuar. Nunca envíes documentos por correo electrónico ni subas identificaciones oficiales con foto.',
  },
}

const Email = ({ name, siteUrl = SITE_URL, variant = 'welcome' }: Props) => {
  const reminder = variant === 'reminder'
  const setupUrl = `${siteUrl}/provider-setup`
  const en = copy.en
  const es = copy.es
  return (
    <EmailShell
      preview={reminder
        ? 'Finish your GetPros Pro profile · Termina tu perfil Pro en GetPros'
        : 'Your GetPros Pro account is ready · Tu cuenta Pro de GetPros está lista'}
    >
      <EmailHero
        siteUrl={siteUrl}
        badge={reminder ? 'ALMOST THERE · CASI LISTO' : 'PRO ACCOUNT · CUENTA PRO'}
        badgeTone={reminder ? 'gold' : 'teal'}
        title={reminder ? en.reminderHeading(name) : en.welcomeHeading(name)}
      >
        <Text lang="es" style={{ margin: '0 0 12px', fontSize: '17px', lineHeight: '1.4', fontWeight: 600, color: tokens.tealLight }}>
          {reminder ? es.reminderHeading(name) : es.welcomeHeading(name)}
        </Text>
        <HeroP>{reminder ? en.reminderIntro : en.welcomeIntro}</HeroP>
        <HeroP><span lang="es">{reminder ? es.reminderIntro : es.welcomeIntro}</span></HeroP>
      </EmailHero>
      <Content>
        <InfoCard>
          <Text style={statusText}>{en.status}</Text>
          <Text lang="es" style={{ ...statusText, fontWeight: 600 }}>{es.status}</Text>
        </InfoCard>
        <Kicker>Your checklist</Kicker>
        <H2>{en.stepsTitle}</H2>
        <Steps items={en.steps.map((b) => ({ body: b }))} />
        <P style={{ fontSize: '14px' }}>{en.draft}</P>
        <CtaButton href={setupUrl}>Complete Your Setup · Completa tu registro →</CtaButton>
        <Section lang="es" style={{ borderTop: `1px solid ${tokens.line}`, paddingTop: '20px', marginTop: '10px' }}>
          <Kicker>Español</Kicker>
          <H2>{es.stepsTitle}</H2>
          <Steps items={es.steps.map((b) => ({ body: b }))} />
          <P style={{ fontSize: '14px' }}>{es.draft}</P>
        </Section>
        <InfoCard accent="gold">
          <Text style={safetyText}>{en.safety}</Text>
          <Text lang="es" style={{ ...safetyText, marginTop: '8px' }}>{es.safety}</Text>
        </InfoCard>
        <EmailVideoSlot />
        <Text lang="es" style={{ margin: '0 0 22px', fontSize: '12px', lineHeight: '1.7', color: tokens.inkMuted }}>
          ¿Necesitas ayuda? Responde a este correo o escribe a{' '}
          <Link href={`mailto:${SUPPORT_EMAIL}`} style={{ color: tokens.teal }}>{SUPPORT_EMAIL}</Link>.
        </Text>
      </Content>
      <Divider />
      <ServicesShowcase
        siteUrl={siteUrl}
        title="Customers are waiting for pros like you"
        intro="GetPros is built around 226+ home & personal services. Finish setup and you'll be part of it. · Termina tu registro y forma parte de GetPros."
      />
      <ShareBlock audience="pro" />
      <EmailFooter
        siteUrl={siteUrl}
        reason="You're receiving this because you created a provider account on GetPros.ai. · Recibes este correo porque creaste una cuenta de profesional en GetPros.ai."
      />
    </EmailShell>
  )
}

export const template = {
  component: Email,
  subject: (d: Record<string, any>) =>
    d['variant'] === 'reminder'
      ? 'Reminder: finish your GetPros provider profile · Termina tu perfil en GetPros'
      : 'Complete your GetPros provider profile · Completa tu perfil en GetPros',
  displayName: 'Provider profile reminder',
  previewData: { name: 'Alex', siteUrl: SITE_URL },
} satisfies TemplateEntry

const statusText = { margin: 0, fontSize: '14px', lineHeight: '1.5', color: tokens.ink, fontWeight: 700 } as const
const safetyText = { margin: 0, fontSize: '13px', lineHeight: '1.55', color: tokens.inkBody } as const
