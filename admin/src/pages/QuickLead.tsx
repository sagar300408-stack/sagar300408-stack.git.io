import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Building2,
  Tag,
  FileText,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Plus,
  ChevronDown,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { classifyDbError } from '../lib/dbErrors';
import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  EMPTY_LEAD_FORM,
  LEAD_STATUS_CONFIG,
  validateLeadForm,
  createLead,
} from '../lib/leads';
import type {
  Lead,
  LeadFormData,
  LeadSource,
  LeadStatus,
  LeadValidationErrors,
} from '../lib/leads';

function SectionHeader({
  badge,
  title,
  subtitle,
  icon: Icon,
}: {
  badge: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}) {
  return (
    <div className="flex items-start gap-3 mb-5">
      <div className="w-8 h-8 rounded-lg bg-[#244235]/10 text-[#244235] flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#244235] bg-[#244235]/10 px-2 py-0.5 rounded-md">
            Section {badge}
          </span>
          <h2 className="text-base font-semibold text-gray-900">{title}</h2>
        </div>
        <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
      </div>
    </div>
  );
}

const INPUT_CLASS =
  'w-full min-h-[48px] px-4 py-3 bg-white border border-gray-200 rounded-xl text-base text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#244235] focus:ring-2 focus:ring-[#244235]/15 transition-all disabled:bg-gray-50 disabled:text-gray-500';

const INPUT_ERROR_CLASS =
  'w-full min-h-[48px] px-4 py-3 bg-white border border-red-400 rounded-xl text-base text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/15 transition-all disabled:bg-gray-50';

export default function QuickLead() {
  const { user, systemStatus } = useAuth();
  const orgId = systemStatus?.organization?.id;
  const orgName = systemStatus?.organization?.name;

  const [form, setForm] = useState<LeadFormData>(EMPTY_LEAD_FORM);
  const [fieldErrors, setFieldErrors] = useState<LeadValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedLead, setSubmittedLead] = useState<Lead | null>(null);

  // Synchronous submission lock to prevent accidental double-taps on mobile
  const isSubmittingRef = useRef(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const isDirty =
    form.name !== '' ||
    form.company !== '' ||
    form.email !== '' ||
    form.phone !== '' ||
    form.source !== EMPTY_LEAD_FORM.source ||
    form.status !== EMPTY_LEAD_FORM.status ||
    form.next_action !== '' ||
    form.notes !== '';

  function updateField<K extends keyof LeadFormData>(key: K, value: LeadFormData[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key in fieldErrors) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key as keyof LeadValidationErrors];
        return next;
      });
    }
    if (submitError) {
      setSubmitError(null);
    }
  }

  function handleReset() {
    if (isSubmittingRef.current) return;
    setForm(EMPTY_LEAD_FORM);
    setFieldErrors({});
    setSubmitError(null);
  }

  function handleEnterAnother() {
    setSubmittedLead(null);
    setForm(EMPTY_LEAD_FORM);
    setFieldErrors({});
    setSubmitError(null);
    setTimeout(() => {
      nameInputRef.current?.focus();
    }, 50);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Prevent duplicate submissions from rapid taps
    if (isSubmittingRef.current || submitting) return;

    const errors = validateLeadForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitError('Please review the highlighted fields before submitting.');
      if (errors.name) {
        nameInputRef.current?.focus();
      }
      return;
    }

    if (!orgId) {
      setSubmitError('Organization context is unavailable. Please refresh and try again.');
      return;
    }

    isSubmittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const created = await createLead(orgId, form);
      setForm(EMPTY_LEAD_FORM);
      setFieldErrors({});
      setSubmittedLead(created);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      const classified = classifyDbError(err);
      setSubmitError(classified.message || err?.message || 'Failed to save lead. Please try again.');
    } finally {
      isSubmittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div
      className="min-h-screen bg-[#f6f7f6] flex flex-col"
      style={{ fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }}
    >
      {/* Minimal Top Bar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-gray-200/80">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/logo.png" alt="Originyx" className="h-7 w-7 object-contain flex-shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-900 tracking-tight">Originyx</span>
                <span className="text-[11px] font-medium text-[#244235] bg-[#244235]/10 px-2 py-0.5 rounded-full">
                  Quick Lead
                </span>
              </div>
            </div>
          </div>

          <Link
            to="/leads"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors flex-shrink-0"
          >
            <ArrowLeft size={14} />
            <span>Control Center</span>
          </Link>
        </div>
      </header>

      {/* Main Centered Form Container */}
      <main className="flex-1 w-full max-w-xl mx-auto px-4 pt-5 pb-28 sm:py-8">
        {submittedLead ? (
          /* ── Success Confirmation Screen ───────────────────────────── */
          <div
            role="status"
            aria-live="polite"
            className="bg-white rounded-2xl border border-gray-200/90 shadow-sm overflow-hidden"
          >
            <div className="h-2 bg-[#244235]" />
            <div className="p-6 sm:p-8 text-center">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#244235] flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={28} />
              </div>

              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Lead Saved</h1>
              <p className="text-sm text-gray-500 mt-1.5">
                Successfully added to your Originyx Control Center leads database.
              </p>

              {/* Saved Lead Summary */}
              <div className="mt-6 bg-[#f8faf9] border border-gray-200/80 rounded-xl p-4 text-left space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-base font-semibold text-gray-900 truncate">{submittedLead.name}</p>
                    {submittedLead.company && (
                      <p className="text-sm text-gray-600 truncate">{submittedLead.company}</p>
                    )}
                  </div>
                  <span
                    className={`text-xs font-medium px-2.5 py-1 rounded-lg border flex-shrink-0 ${
                      (LEAD_STATUS_CONFIG[submittedLead.status] || LEAD_STATUS_CONFIG.New).bg
                    } ${(LEAD_STATUS_CONFIG[submittedLead.status] || LEAD_STATUS_CONFIG.New).color}`}
                  >
                    {submittedLead.status}
                  </span>
                </div>

                <div className="pt-2 border-t border-gray-200/70 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                  <span>Source: <strong className="text-gray-700 font-medium">{submittedLead.source}</strong></span>
                  {submittedLead.phone && <span>Phone: <strong className="text-gray-700 font-medium">{submittedLead.phone}</strong></span>}
                  {submittedLead.email && <span>Email: <strong className="text-gray-700 font-medium">{submittedLead.email}</strong></span>}
                </div>
              </div>

              {/* Actions */}
              <div className="mt-7 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleEnterAnother}
                  className="w-full min-h-[52px] px-5 py-3.5 bg-[#244235] text-white rounded-xl font-semibold text-base hover:bg-[#1a3026] active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-sm"
                >
                  <Plus size={18} />
                  <span>Enter Another Lead</span>
                </button>

                <Link
                  to="/leads"
                  className="w-full min-h-[48px] px-5 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl font-medium text-sm hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                >
                  <span>View in Leads</span>
                  <ExternalLink size={15} />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          /* ── Lead Entry Form ──────────────────────────────────────── */
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Title Card */}
            <div className="bg-white rounded-2xl border border-gray-200/90 shadow-xs overflow-hidden">
              <div className="h-2 bg-[#244235]" />
              <div className="p-5 sm:p-6">
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">New Lead</h1>
                <p className="text-sm text-gray-500 mt-1 leading-relaxed">
                  Capture lead details quickly on mobile. Submissions appear immediately in Originyx Control Center.
                </p>
                <div className="mt-4 pt-3.5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                  <span>
                    <span className="text-red-500 font-semibold">*</span> Required field
                  </span>
                  <span className="truncate max-w-full">
                    {orgName ? `${orgName} · ` : ''}
                    {user?.email}
                  </span>
                </div>
              </div>
            </div>

            {/* Global Submission Error */}
            {submitError && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3 text-red-800 shadow-xs"
              >
                <AlertCircle size={18} className="text-red-600 mt-0.5 flex-shrink-0" />
                <div className="text-sm leading-relaxed flex-1">{submitError}</div>
              </div>
            )}

            {/* Section A: Contact Information */}
            <section className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-5 sm:p-6">
              <SectionHeader
                badge="A"
                title="Contact Information"
                subtitle="Primary person to reach out to."
                icon={User}
              />

              <div className="space-y-4">
                <div>
                  <label htmlFor="quick-lead-name" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    id="quick-lead-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    enterKeyHint="next"
                    disabled={submitting}
                    value={form.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? 'quick-lead-name-error' : undefined}
                    className={fieldErrors.name ? INPUT_ERROR_CLASS : INPUT_CLASS}
                  />
                  {fieldErrors.name && (
                    <p id="quick-lead-name-error" className="mt-1.5 text-xs font-medium text-red-600">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="quick-lead-phone" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    id="quick-lead-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    enterKeyHint="next"
                    disabled={submitting}
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="+91 98765 43210"
                    aria-invalid={Boolean(fieldErrors.phone)}
                    aria-describedby={fieldErrors.phone ? 'quick-lead-phone-error' : undefined}
                    className={fieldErrors.phone ? INPUT_ERROR_CLASS : INPUT_CLASS}
                  />
                  {fieldErrors.phone && (
                    <p id="quick-lead-phone-error" className="mt-1.5 text-xs font-medium text-red-600">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="quick-lead-email" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="quick-lead-email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    enterKeyHint="next"
                    disabled={submitting}
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="aarav@company.com"
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? 'quick-lead-email-error' : undefined}
                    className={fieldErrors.email ? INPUT_ERROR_CLASS : INPUT_CLASS}
                  />
                  {fieldErrors.email && (
                    <p id="quick-lead-email-error" className="mt-1.5 text-xs font-medium text-red-600">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Section B: Business Information */}
            <section className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-5 sm:p-6">
              <SectionHeader
                badge="B"
                title="Business Information"
                subtitle="Organization or company details."
                icon={Building2}
              />

              <div>
                <label htmlFor="quick-lead-company" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Company
                </label>
                <input
                  id="quick-lead-company"
                  name="company"
                  type="text"
                  autoComplete="organization"
                  enterKeyHint="next"
                  disabled={submitting}
                  value={form.company}
                  onChange={(e) => updateField('company', e.target.value)}
                  placeholder="e.g. Acme Industries"
                  className={INPUT_CLASS}
                />
              </div>
            </section>

            {/* Section C: Lead Information */}
            <section className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-5 sm:p-6">
              <SectionHeader
                badge="C"
                title="Lead Information"
                subtitle="Acquisition channel and current pipeline stage."
                icon={Tag}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="quick-lead-source" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Lead Source
                  </label>
                  <div className="relative">
                    <select
                      id="quick-lead-source"
                      name="source"
                      disabled={submitting}
                      value={form.source}
                      onChange={(e) => updateField('source', e.target.value as LeadSource)}
                      className={`${INPUT_CLASS} appearance-none pr-10`}
                    >
                      {LEAD_SOURCES.map((src) => (
                        <option key={src} value={src}>
                          {src}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={18}
                      className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="quick-lead-status" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Lead Status
                  </label>
                  <div className="relative">
                    <select
                      id="quick-lead-status"
                      name="status"
                      disabled={submitting}
                      value={form.status}
                      onChange={(e) => updateField('status', e.target.value as LeadStatus)}
                      className={`${INPUT_CLASS} appearance-none pr-10`}
                    >
                      {LEAD_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={18}
                      className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Section D: Additional Information */}
            <section className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-5 sm:p-6">
              <SectionHeader
                badge="D"
                title="Additional Information"
                subtitle="Follow-up plan and context notes."
                icon={FileText}
              />

              <div className="space-y-4">
                <div>
                  <label htmlFor="quick-lead-next-action" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Next Action
                  </label>
                  <input
                    id="quick-lead-next-action"
                    name="next_action"
                    type="text"
                    enterKeyHint="next"
                    disabled={submitting}
                    value={form.next_action}
                    onChange={(e) => updateField('next_action', e.target.value)}
                    placeholder="e.g. Schedule a demo call"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="quick-lead-notes" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Notes
                  </label>
                  <textarea
                    id="quick-lead-notes"
                    name="notes"
                    rows={3}
                    disabled={submitting}
                    value={form.notes}
                    onChange={(e) => updateField('notes', e.target.value)}
                    placeholder="Key requirements, meeting context, or referral notes..."
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-base text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#244235] focus:ring-2 focus:ring-[#244235]/15 transition-all resize-y disabled:bg-gray-50 disabled:text-gray-500"
                  />
                </div>
              </div>
            </section>

            {/* Desktop Action Row */}
            <div className="hidden sm:flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={handleReset}
                disabled={!isDirty || submitting}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium text-gray-600 hover:bg-white hover:text-gray-900 border border-transparent hover:border-gray-200 disabled:opacity-40 disabled:pointer-events-none transition-all"
              >
                <RotateCcw size={15} />
                <span>Clear Form</span>
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="relative overflow-hidden min-h-[52px] px-8 py-3.5 bg-[#244235] text-white rounded-xl font-semibold text-base hover:bg-[#1a3026] active:scale-[0.99] transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm"
              >
                {submitting ? (
                  <>
                    <span className="ox-btn-skeleton" aria-hidden="true"><span className="ox-btn-skeleton__bar" /><span className="ox-btn-skeleton__shimmer" /></span>
                    <span style={{ opacity: 0.15 }}>Submit Lead</span>
                  </>
                ) : (
                  <span>Submit Lead</span>
                )}
              </button>
            </div>

            {/* Sticky One-Handed Mobile Submit Bar */}
            <div className="sm:hidden fixed inset-x-0 bottom-0 z-20 bg-white/95 backdrop-blur border-t border-gray-200 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
              <div className="max-w-xl mx-auto flex items-center gap-2.5">
                {isDirty && !submitting && (
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Clear form"
                    className="min-h-[52px] px-4 rounded-xl border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 active:scale-[0.98] transition-all flex items-center justify-center"
                  >
                    <RotateCcw size={18} />
                  </button>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="relative overflow-hidden flex-1 min-h-[52px] px-5 py-3.5 bg-[#244235] text-white rounded-xl font-semibold text-base hover:bg-[#1a3026] active:scale-[0.99] transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm"
                >
                  {submitting ? (
                    <>
                      <span className="ox-btn-skeleton" aria-hidden="true"><span className="ox-btn-skeleton__bar" /><span className="ox-btn-skeleton__shimmer" /></span>
                      <span style={{ opacity: 0.15 }}>Submit Lead</span>
                    </>
                  ) : (
                    <span>Submit Lead</span>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
