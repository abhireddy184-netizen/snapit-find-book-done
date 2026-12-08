import type { ComponentType } from 'react'

import { template as welcomeTemplate } from './welcome'
import { template as providerInterestTemplate } from './provider-interest'
import { template as internalLeadTemplate } from './internal-lead'
import { template as paymentAlertTemplate } from './payment-alert'
import { template as providerProfileReminderTemplate } from './provider-profile-reminder'
import { template as providerProfileSubmittedTemplate } from './provider-profile-submitted'
import { template as providerProfileApprovedTemplate } from './provider-profile-approved'
import { template as providerDocumentsRequestTemplate } from './provider-documents-request'
import { template as providerDocumentsReceivedTemplate } from './provider-documents-received'
import { template as providerSetupSubmittedTemplate } from './provider-setup-submitted'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/**
 * Template registry — maps template names to their React Email components.
 * Import and register new templates here after creating them in this directory.
 */
import { template as launchAvailableTemplate } from './launch-available'
import { template as adminInvitationTemplate } from './admin-invitation'

export const TEMPLATES: Record<string, TemplateEntry> = {
  welcome: welcomeTemplate,
  'provider-interest': providerInterestTemplate,
  'internal-lead': internalLeadTemplate,
  'payment-alert': paymentAlertTemplate,
  'provider-profile-reminder': providerProfileReminderTemplate,
  'provider-profile-submitted': providerProfileSubmittedTemplate,
  'provider-profile-approved': providerProfileApprovedTemplate,
  'provider-documents-request': providerDocumentsRequestTemplate,
  'provider-documents-received': providerDocumentsReceivedTemplate,
  'provider-setup-submitted': providerSetupSubmittedTemplate,
  'launch-available': launchAvailableTemplate,
  'admin-invitation': adminInvitationTemplate,
}
