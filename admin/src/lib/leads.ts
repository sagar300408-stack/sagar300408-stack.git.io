import type { SupabaseClient } from '@supabase/supabase-js';
import { getOCEClient } from './sdk';

export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Disqualified' | 'Converted';
export type LeadSource = 'Website' | 'LinkedIn' | 'Referral' | 'Cold Outreach' | 'Event' | 'Inbound' | 'Other';

export interface Lead {
  id: string;
  org_id?: string;
  name: string;
  company?: string | null;
  email?: string | null;
  phone?: string | null;
  source: LeadSource;
  status: LeadStatus;
  owner_id?: string | null;
  notes?: string | null;
  next_action?: string | null;
  last_activity?: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeadFormData {
  name: string;
  company: string;
  email: string;
  phone: string;
  source: LeadSource;
  status: LeadStatus;
  notes: string;
  next_action: string;
}

export type LeadValidationErrors = Partial<Record<'name' | 'email' | 'phone' | 'source' | 'status', string>>;

export const LEAD_SOURCES: LeadSource[] = [
  'Website',
  'LinkedIn',
  'Referral',
  'Cold Outreach',
  'Event',
  'Inbound',
  'Other',
];

export const LEAD_STATUSES: LeadStatus[] = [
  'New',
  'Contacted',
  'Qualified',
  'Disqualified',
  'Converted',
];

export const EMPTY_LEAD_FORM: LeadFormData = {
  name: '',
  company: '',
  email: '',
  phone: '',
  source: 'Other',
  status: 'New',
  notes: '',
  next_action: '',
};

export const LEAD_STATUS_CONFIG: Record<LeadStatus, { color: string; bg: string }> = {
  New:          { color: 'text-blue-700',   bg: 'bg-blue-50 border-blue-200' },
  Contacted:    { color: 'text-purple-700', bg: 'bg-purple-50 border-purple-200' },
  Qualified:    { color: 'text-green-700',  bg: 'bg-green-50 border-green-200' },
  Disqualified: { color: 'text-gray-500',   bg: 'bg-gray-50 border-gray-200' },
  Converted:    { color: 'text-[#244235]',  bg: 'bg-emerald-50 border-emerald-200' },
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHAR_PATTERN = /^[+\d\s().-]+$/;

/**
 * Validates lead form inputs against required fields, enum values, email, and phone formats.
 */
export function validateLeadForm(form: LeadFormData): LeadValidationErrors {
  const errors: LeadValidationErrors = {};

  if (!form.name.trim()) {
    errors.name = 'Full name is required.';
  }

  const email = form.email.trim();
  if (email && !EMAIL_PATTERN.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  const phone = form.phone.trim();
  if (phone) {
    const digits = phone.replace(/\D/g, '');
    if (!PHONE_CHAR_PATTERN.test(phone) || digits.length < 7 || digits.length > 15) {
      errors.phone = 'Please enter a valid phone number (7–15 digits).';
    }
  }

  if (!LEAD_SOURCES.includes(form.source)) {
    errors.source = 'Please select a valid lead source.';
  }

  if (!LEAD_STATUSES.includes(form.status)) {
    errors.status = 'Please select a valid lead status.';
  }

  return errors;
}

/**
 * Normalizes form data into the exact payload expected by `public.leads`.
 */
export function buildLeadPayload(orgId: string, form: LeadFormData) {
  return {
    org_id: orgId,
    name: form.name.trim(),
    company: form.company.trim() || null,
    email: form.email.trim() || null,
    phone: form.phone.trim() || null,
    source: form.source,
    status: form.status,
    notes: form.notes.trim() || null,
    next_action: form.next_action.trim() || null,
  };
}

export async function listLeads(
  orgId: string,
  filterStatus?: string,
  supabase: SupabaseClient = getOCEClient().supabase
): Promise<Lead[]> {
  let query = supabase
    .from('leads')
    .select('*')
    .eq('org_id', orgId)
    .order('created_at', { ascending: false });

  if (filterStatus) {
    query = query.eq('status', filterStatus);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data as Lead[]) ?? [];
}

export async function createLead(
  orgId: string,
  form: LeadFormData,
  supabase: SupabaseClient = getOCEClient().supabase
): Promise<Lead> {
  if (!orgId) {
    throw new Error('Organization context is not available. Please reload or sign in again.');
  }
  const errors = validateLeadForm(form);
  const firstError = Object.values(errors)[0];
  if (firstError) {
    throw new Error(firstError);
  }

  const payload = buildLeadPayload(orgId, form);
  const { data, error } = await supabase
    .from('leads')
    .insert(payload)
    .select()
    .single();

  if (error) throw error;
  return data as Lead;
}

export async function updateLead(
  id: string,
  orgId: string,
  form: LeadFormData,
  supabase: SupabaseClient = getOCEClient().supabase
): Promise<Lead> {
  if (!orgId) {
    throw new Error('Organization context is not available. Please reload or sign in again.');
  }
  if (!form.name.trim()) {
    throw new Error('Full name is required.');
  }

  const payload = buildLeadPayload(orgId, form);
  const { data, error } = await supabase
    .from('leads')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('org_id', orgId)
    .select()
    .single();

  if (error) throw error;
  return data as Lead;
}

export async function deleteLead(
  id: string,
  supabase: SupabaseClient = getOCEClient().supabase
): Promise<void> {
  const { error } = await supabase.from('leads').delete().eq('id', id);
  if (error) throw error;
}
