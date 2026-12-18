import { z } from 'zod';
import { badInput } from './errors.js';

const supportedCurrencies = new Set((Intl as typeof Intl & { supportedValuesOf?: (key: 'currency') => string[] }).supportedValuesOf?.('currency') ?? []);
const currency = z.string().regex(/^[A-Z]{3}$/, 'Currency must be an uppercase ISO 4217 code')
  .refine((value) => supportedCurrencies.size === 0 || supportedCurrencies.has(value), 'Currency must be a supported ISO 4217 code');
const amount = z.string().regex(/^(?:0|[1-9]\d{0,14})(?:\.\d{1,4})?$/).refine((value) => /[1-9]/.test(value), 'Amount must be positive');
const date = z.union([z.date(), z.iso.datetime()]).transform((value) => value instanceof Date ? value : new Date(value));
const color = z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/).optional().nullable();

function amountUnits(value: string): bigint {
  const [whole = '0', fraction = ''] = value.split('.');
  return BigInt(whole) * 10_000n + BigInt(fraction.padEnd(4, '0'));
}

export const accountInput = z.object({
  name: z.string().trim().min(1).max(100), type: z.enum(['CASH', 'BANK', 'UPI', 'CREDIT_CARD', 'WALLET', 'OTHER']),
  institutionName: z.string().trim().max(120).optional().nullable(), accountNumberLast4: z.string().regex(/^\d{4}$/).optional().nullable(),
  currency, openingBalance: z.string().regex(/^-?(?:0|[1-9]\d{0,14})(?:\.\d{1,4})?$/), creditLimit: amount.optional().nullable(),
  color, icon: z.string().max(80).optional().nullable(), isDefault: z.boolean().optional(), includeInNetWorth: z.boolean().optional(),
});
export const accountUpdate = accountInput.partial();

export const categoryInput = z.object({
  name: z.string().trim().min(1).max(80), type: z.enum(['INCOME', 'EXPENSE']), description: z.string().max(500).optional().nullable(),
  icon: z.string().max(80).optional().nullable(), color, parentId: z.string().uuid().optional().nullable(),
});
export const categoryUpdate = categoryInput.partial();

const transactionBase = z.object({
  accountId: z.string().uuid(), destinationAccountId: z.string().uuid().optional().nullable(), categoryId: z.string().uuid().optional().nullable(),
  type: z.enum(['INCOME', 'EXPENSE', 'TRANSFER']), amount, currency, description: z.string().max(500).optional().nullable(),
  notes: z.string().max(5000).optional().nullable(), merchant: z.string().max(160).optional().nullable(), transactionDate: date,
  exchangeRate: z.string().regex(/^(?:0|[1-9]\d{0,10})(?:\.\d{1,8})?$/).optional().nullable(),
  convertedAmount: amount.optional().nullable(), convertedCurrency: currency.optional().nullable(),
  recurringRuleId: z.string().uuid().optional().nullable(), scheduledOccurrenceAt: date.optional().nullable(),
});
export const transactionInput = transactionBase.superRefine((values, context) => {
  const hasConversion = values.exchangeRate != null || values.convertedAmount != null || values.convertedCurrency != null;
  if (hasConversion && (values.exchangeRate == null || values.convertedAmount == null || values.convertedCurrency == null)) {
    context.addIssue({ code: 'custom', message: 'Exchange rate, converted amount, and converted currency must be provided together' });
  }
  if (values.type === 'TRANSFER' && (!values.destinationAccountId || values.categoryId != null)) {
    context.addIssue({ code: 'custom', message: 'Transfers require a destination account and cannot have a category' });
  }
  if (values.type !== 'TRANSFER' && values.destinationAccountId != null) {
    context.addIssue({ code: 'custom', message: 'Income and expense transactions cannot have a destination account' });
  }
  if ((values.recurringRuleId == null) !== (values.scheduledOccurrenceAt == null)) {
    context.addIssue({ code: 'custom', message: 'A recurring rule and scheduled occurrence must be provided together' });
  }
});
export const transactionUpdate = transactionBase.partial();
const filterAmount = z.string().regex(/^(?:0|[1-9]\d{0,14})(?:\.\d{1,4})?$/);
export const transactionFilter = z.object({
  accountId: z.string().uuid().optional().nullable(),
  categoryId: z.string().uuid().optional().nullable(),
  type: z.enum(['INCOME', 'EXPENSE', 'TRANSFER']).optional().nullable(),
  startDate: date.optional().nullable(),
  endDate: date.optional().nullable(),
  search: z.string().trim().max(200).optional().nullable(),
  minAmount: filterAmount.optional().nullable(),
  maxAmount: filterAmount.optional().nullable(),
  tags: z.array(z.string().uuid()).max(50).optional().nullable(),
  sortBy: z.enum(['transactionDate', 'amount', 'createdAt']).optional().nullable(),
  sortOrder: z.enum(['ASC', 'DESC']).optional().nullable(),
  limit: z.number().int().min(1).max(100).optional().nullable(),
  cursor: z.string().uuid().optional().nullable(),
}).superRefine((filter, context) => {
  if (filter.startDate && filter.endDate && filter.startDate > filter.endDate) {
    context.addIssue({ code: 'custom', path: ['endDate'], message: 'End date must be on or after start date' });
  }
  if (filter.minAmount && filter.maxAmount && amountUnits(filter.minAmount) > amountUnits(filter.maxAmount)) {
    context.addIssue({ code: 'custom', path: ['maxAmount'], message: 'Maximum amount must be greater than or equal to minimum amount' });
  }
});

const budgetBase = z.object({ categoryId: z.string().uuid().optional().nullable(), name: z.string().trim().min(1).max(100), amount,
  currency, period: z.enum(['WEEKLY', 'MONTHLY', 'YEARLY', 'CUSTOM']), startDate: date, endDate: date.optional().nullable(),
  rolloverEnabled: z.boolean().optional(), isActive: z.boolean().optional() });
export const budgetInput = budgetBase.refine((v) => !v.endDate || v.endDate >= v.startDate, 'End date must be on or after start date');
export const budgetUpdate = budgetBase.partial();

const recurringBase = z.object({ accountId: z.string().uuid(), categoryId: z.string().uuid().optional().nullable(),
  type: z.enum(['INCOME', 'EXPENSE']), amount, currency, description: z.string().trim().min(1).max(500),
  frequency: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']), interval: z.number().int().min(1).max(2_147_483_647),
  startDate: date, endDate: date.optional().nullable(), nextDueAt: date, autoCreate: z.boolean().optional(), isActive: z.boolean().optional() });
export const recurringInput = recurringBase.superRefine((v, context) => {
  if (v.endDate && v.endDate < v.startDate) context.addIssue({ code: 'custom', path: ['endDate'], message: 'End date must be on or after start date' });
  if (v.nextDueAt < v.startDate || (v.endDate && v.nextDueAt > v.endDate)) {
    context.addIssue({ code: 'custom', path: ['nextDueAt'], message: 'Next due date must fall within the recurring date range' });
  }
});
export const recurringUpdate = recurringBase.partial();

export const preferenceInput = z.object({ baseCurrency: currency, timezone: z.string().min(1).max(100), locale: z.string().min(2).max(20),
  dateFormat: z.enum(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']), theme: z.enum(['LIGHT', 'DARK', 'SYSTEM']),
  weekStartDay: z.number().int().min(0).max(6), notificationsEnabled: z.boolean(), emailNotificationsEnabled: z.boolean(),
  pushNotificationsEnabled: z.boolean(), budgetAlertsEnabled: z.boolean(), recurringRemindersEnabled: z.boolean(), biometricEnabled: z.boolean() });
export const preferenceUpdate = preferenceInput.partial();
export const preferenceUpdateValidated = preferenceUpdate.superRefine((values, context) => {
  if (values.timezone) {
    try { new Intl.DateTimeFormat('en', { timeZone: values.timezone }); }
    catch { context.addIssue({ code: 'custom', path: ['timezone'], message: 'Timezone must be a valid IANA timezone' }); }
  }
  if (values.locale) {
    try { Intl.getCanonicalLocales(values.locale); }
    catch { context.addIssue({ code: 'custom', path: ['locale'], message: 'Locale must be a valid language tag' }); }
  }
});
export const profileUpdate = z.object({
  displayName: z.string().trim().max(100).optional().nullable(),
  photoUrl: z.string().url().max(2048).optional().nullable(),
  phoneNumber: z.string().regex(/^\+?[1-9]\d{6,14}$/).optional().nullable(),
});
export const tagInput = z.object({ name: z.string().trim().min(1).max(40), color });
export const attachmentInput = z.object({ transactionId: z.string().uuid(), storagePath: z.string().trim().min(1).max(1024),
  fileName: z.string().trim().min(1).max(255), contentType: z.string().regex(/^[\w.+-]+\/[\w.+-]+$/),
  fileSize: z.coerce.bigint().positive().max(9_223_372_036_854_775_807n) });

export function parseInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw badInput(parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; '));
  return parsed.data;
}

export function requirePatch<T extends object>(patch: T): T {
  if (Object.keys(patch).length === 0) throw badInput('Provide at least one field to update');
  return patch;
}
