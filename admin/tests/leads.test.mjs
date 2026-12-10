import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from '../node_modules/vite/dist/node/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const adminRoot = path.resolve(__dirname, '..');

let vite;
let leadsModule;

test.before(async () => {
  vite = await createServer({
    root: adminRoot,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });
  leadsModule = await vite.ssrLoadModule('/src/lib/leads.ts');
});

test.after(async () => {
  await vite?.close();
});

test('validateLeadForm enforces required name and valid email/phone/enum rules', () => {
  const { validateLeadForm, EMPTY_LEAD_FORM } = leadsModule;

  // Empty form -> name required
  const emptyErrors = validateLeadForm(EMPTY_LEAD_FORM);
  assert.equal(emptyErrors.name, 'Full name is required.');
  assert.equal(emptyErrors.email, undefined);
  assert.equal(emptyErrors.phone, undefined);

  // Whitespace-only name -> invalid
  const blankNameErrors = validateLeadForm({ ...EMPTY_LEAD_FORM, name: '   ' });
  assert.equal(blankNameErrors.name, 'Full name is required.');

  // Invalid email and phone
  const invalidFormatErrors = validateLeadForm({
    ...EMPTY_LEAD_FORM,
    name: 'Aarav Sharma',
    email: 'not-an-email',
    phone: '123',
  });
  assert.equal(invalidFormatErrors.name, undefined);
  assert.equal(invalidFormatErrors.email, 'Please enter a valid email address.');
  assert.equal(invalidFormatErrors.phone, 'Please enter a valid phone number (7–15 digits).');

  // Invalid phone characters
  const invalidPhoneChars = validateLeadForm({
    ...EMPTY_LEAD_FORM,
    name: 'Aarav Sharma',
    phone: '+91 98765 abcde',
  });
  assert.equal(invalidPhoneChars.phone, 'Please enter a valid phone number (7–15 digits).');

  // Valid full lead
  const validErrors = validateLeadForm({
    name: 'Aarav Sharma',
    company: 'Acme Industries',
    email: 'aarav@acme.com',
    phone: '+91 98765 43210',
    source: 'LinkedIn',
    status: 'Qualified',
    next_action: 'Schedule demo',
    notes: 'Met at conference',
  });
  assert.deepEqual(validErrors, {});
});

test('buildLeadPayload trims values and converts empty optional fields to null', () => {
  const { buildLeadPayload, EMPTY_LEAD_FORM } = leadsModule;

  const payload = buildLeadPayload('org-123', {
    ...EMPTY_LEAD_FORM,
    name: '  Priya Nair  ',
    company: '   ',
    email: '  priya@example.in ',
    phone: '',
    source: 'Referral',
    status: 'New',
    next_action: '  Follow up  ',
    notes: '',
  });

  assert.deepEqual(payload, {
    org_id: 'org-123',
    name: 'Priya Nair',
    company: null,
    email: 'priya@example.in',
    phone: null,
    source: 'Referral',
    status: 'New',
    next_action: 'Follow up',
    notes: null,
  });
});

test('createLead inserts into existing leads table with org_id and returns created record', async () => {
  const { createLead, EMPTY_LEAD_FORM } = leadsModule;

  let capturedTable = null;
  let capturedInsert = null;

  const mockSupabase = {
    from(table) {
      capturedTable = table;
      return {
        insert(payload) {
          capturedInsert = payload;
          return {
            select() {
              return {
                async single() {
                  return {
                    data: {
                      id: 'lead-001',
                      ...payload,
                      created_at: '2026-12-10T07:00:00Z',
                      updated_at: '2026-12-10T07:00:00Z',
                    },
                    error: null,
                  };
                },
              };
            },
          };
        },
      };
    },
  };

  const created = await createLead(
    'org-abc',
    {
      ...EMPTY_LEAD_FORM,
      name: '  Rohan Verma ',
      company: 'Verma Logistics',
      email: 'rohan@verma.in',
      phone: '+91 98111 22334',
      source: 'Inbound',
      status: 'Contacted',
      next_action: 'Send proposal',
      notes: 'Interested in AI automation',
    },
    mockSupabase
  );

  assert.equal(capturedTable, 'leads');
  assert.deepEqual(capturedInsert, {
    org_id: 'org-abc',
    name: 'Rohan Verma',
    company: 'Verma Logistics',
    email: 'rohan@verma.in',
    phone: '+91 98111 22334',
    source: 'Inbound',
    status: 'Contacted',
    next_action: 'Send proposal',
    notes: 'Interested in AI automation',
  });
  assert.equal(created.id, 'lead-001');
  assert.equal(created.org_id, 'org-abc');
});

test('createLead rejects missing orgId, invalid fields, and propagates DB errors', async () => {
  const { createLead, EMPTY_LEAD_FORM } = leadsModule;

  await assert.rejects(
    () => createLead('', { ...EMPTY_LEAD_FORM, name: 'Valid Name' }),
    /Organization context is not available/
  );

  await assert.rejects(
    () => createLead('org-1', { ...EMPTY_LEAD_FORM, name: 'Valid Name', email: 'bad-email' }),
    /valid email address/
  );

  const failingSupabase = {
    from() {
      return {
        insert() {
          return {
            select() {
              return {
                async single() {
                  return {
                    data: null,
                    error: { code: '42501', message: 'new row violates row-level security policy for table "leads"' },
                  };
                },
              };
            },
          };
        },
      };
    },
  };

  await assert.rejects(
    () => createLead('org-1', { ...EMPTY_LEAD_FORM, name: 'Valid Name' }, failingSupabase),
    (err) => err.code === '42501'
  );
});
