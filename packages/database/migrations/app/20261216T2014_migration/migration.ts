#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/487e0052146650ac3c44eec3098e64095c93e8466db422c89c23a554095bfe00/contract';
import endContract from '../../snapshots/487e0052146650ac3c44eec3098e64095c93e8466db422c89c23a554095bfe00/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'Account',
        columns: [
          col('accountNumberLast4', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('color', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('creditLimit', 'numeric(19,4)', {
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('currency', 'character varying(3)', {
            notNull: true,
            default: lit('INR'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 3 } },
          }),
          col('icon', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('includeInNetWorth', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('institutionName', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('isArchived', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isDefault', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('openingBalance', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Account_type_check_8be541d2',
            sql`"type" IN ('CASH', 'BANK', 'UPI', 'CREDIT_CARD', 'WALLET', 'OTHER')`,
          ),
          checkExpression(
            'ck_account_credit_limit_nonnegative_590a73e5',
            sql`"creditLimit" IS NULL OR "creditLimit" >= 0`,
          ),
          checkExpression('ck_account_currency_code_c6d8a335', sql`currency ~ '^[A-Z]{3}$'`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Budget',
        columns: [
          col('amount', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('categoryId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('currency', 'character varying(3)', {
            notNull: true,
            default: lit('INR'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 3 } },
          }),
          col('endDate', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('period', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('rolloverEnabled', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('startDate', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Budget_period_check_57a05e40',
            sql`"period" IN ('WEEKLY', 'MONTHLY', 'YEARLY', 'CUSTOM')`,
          ),
          checkExpression('ck_budget_amount_positive_2612d8b9', sql`amount > 0`),
          checkExpression('ck_budget_currency_code_c6d8a335', sql`currency ~ '^[A-Z]{3}$'`),
          checkExpression(
            'ck_budget_dates_5299bb00',
            sql`"endDate" IS NULL OR "endDate" >= "startDate"`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Category',
        columns: [
          col('color', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('icon', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isSystem', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('parentId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('systemKey', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('Category_type_check_5d925dfc', sql`"type" IN ('INCOME', 'EXPENSE')`),
          checkExpression(
            'ck_category_system_ownership_c9609612',
            sql`("isSystem" AND "userId" IS NULL AND "systemKey" IS NOT NULL) OR (NOT "isSystem" AND "userId" IS NOT NULL AND "systemKey" IS NULL)`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'RecurringTransaction',
        columns: [
          col('accountId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('amount', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('autoCreate', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('categoryId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('currency', 'character varying(3)', {
            notNull: true,
            default: lit('INR'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 3 } },
          }),
          col('description', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('endDate', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('frequency', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('interval', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('lastGeneratedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('nextDueAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('startDate', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'RecurringTransaction_frequency_check_5213a287',
            sql`"frequency" IN ('DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY')`,
          ),
          checkExpression(
            'RecurringTransaction_type_check_5d925dfc',
            sql`"type" IN ('INCOME', 'EXPENSE')`,
          ),
          checkExpression('ck_recurring_amount_positive_2612d8b9', sql`amount > 0`),
          checkExpression('ck_recurring_currency_code_c6d8a335', sql`currency ~ '^[A-Z]{3}$'`),
          checkExpression(
            'ck_recurring_dates_5299bb00',
            sql`"endDate" IS NULL OR "endDate" >= "startDate"`,
          ),
          checkExpression('ck_recurring_interval_positive_2e9bd3bd', sql`interval >= 1`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Tag',
        columns: [
          col('color', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Transaction',
        columns: [
          col('accountId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('amount', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('categoryId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('convertedAmount', 'numeric(19,4)', {
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('convertedCurrency', 'character varying(3)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 3 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('currency', 'character varying(3)', {
            notNull: true,
            default: lit('INR'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('destinationAccountId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('exchangeRate', 'numeric(19,8)', {
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 8 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('merchant', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('recurringRuleId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('scheduledOccurrenceAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('transactionDate', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Transaction_type_check_89bd79e5',
            sql`"type" IN ('INCOME', 'EXPENSE', 'TRANSFER')`,
          ),
          checkExpression('ck_transaction_amount_positive_2612d8b9', sql`amount > 0`),
          checkExpression(
            'ck_transaction_conversion_fields_2ab0349a',
            sql`("exchangeRate" IS NULL AND "convertedAmount" IS NULL AND "convertedCurrency" IS NULL) OR ("exchangeRate" > 0 AND "convertedAmount" > 0 AND "convertedCurrency" IS NOT NULL)`,
          ),
          checkExpression(
            'ck_transaction_currency_codes_947e987b',
            sql`currency ~ '^[A-Z]{3}$' AND ("convertedCurrency" IS NULL OR "convertedCurrency" ~ '^[A-Z]{3}$')`,
          ),
          checkExpression(
            'ck_transaction_recurring_occurrence_d61f8b6c',
            sql`("recurringRuleId" IS NULL AND "scheduledOccurrenceAt" IS NULL) OR ("recurringRuleId" IS NOT NULL AND "scheduledOccurrenceAt" IS NOT NULL)`,
          ),
          checkExpression(
            'ck_transaction_type_accounts_f9642cd3',
            sql`("type" = 'TRANSFER' AND "destinationAccountId" IS NOT NULL AND "destinationAccountId" <> "accountId" AND "categoryId" IS NULL) OR ("type" IN ('INCOME', 'EXPENSE') AND "destinationAccountId" IS NULL)`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'TransactionAttachment',
        columns: [
          col('contentType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('fileName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('fileSize', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('storagePath', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('transactionId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('ck_attachment_file_size_positive_370fc603', sql`"fileSize" > 0`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'TransactionTag',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('tagId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('transactionId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'User',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('displayName', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('firebaseUid', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('onboardingCompletedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('phoneNumber', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('photoUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'UserPreference',
        columns: [
          col('baseCurrency', 'character varying(3)', {
            notNull: true,
            default: lit('INR'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 3 } },
          }),
          col('biometricEnabled', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('budgetAlertsEnabled', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('dateFormat', 'text', {
            notNull: true,
            default: lit('DD/MM/YYYY'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('emailNotificationsEnabled', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('locale', 'text', {
            notNull: true,
            default: lit('en-IN'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('notificationsEnabled', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('pushNotificationsEnabled', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('recurringRemindersEnabled', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('theme', 'text', {
            notNull: true,
            default: lit('SYSTEM'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('timezone', 'text', {
            notNull: true,
            default: lit('Asia/Kolkata'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('weekStartDay', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'UserPreference_theme_check_2defcf7a',
            sql`"theme" IN ('LIGHT', 'DARK', 'SYSTEM')`,
          ),
          checkExpression(
            'ck_preference_currency_code_6968b1b8',
            sql`"baseCurrency" ~ '^[A-Z]{3}$'`,
          ),
          checkExpression(
            'ck_preference_week_start_day_range_7a981eef',
            sql`"weekStartDay" BETWEEN 0 AND 6`,
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Account',
        constraint: 'Account_id_userId_key',
        columns: ['id', 'userId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Category',
        constraint: 'Category_id_userId_key',
        columns: ['id', 'userId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Category',
        constraint: 'Category_systemKey_key',
        columns: ['systemKey'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'RecurringTransaction',
        constraint: 'RecurringTransaction_id_userId_key',
        columns: ['id', 'userId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Tag',
        constraint: 'Tag_id_userId_key',
        columns: ['id', 'userId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Tag',
        constraint: 'Tag_userId_name_key',
        columns: ['userId', 'name'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Transaction',
        constraint: 'Transaction_id_userId_key',
        columns: ['id', 'userId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Transaction',
        constraint: 'Transaction_recurringRuleId_scheduledOccurrenceAt_key',
        columns: ['recurringRuleId', 'scheduledOccurrenceAt'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'TransactionTag',
        constraint: 'TransactionTag_transactionId_tagId_key',
        columns: ['transactionId', 'tagId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'User',
        constraint: 'User_email_key',
        columns: ['email'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'User',
        constraint: 'User_firebaseUid_key',
        columns: ['firebaseUid'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'UserPreference',
        constraint: 'UserPreference_userId_key',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Account',
        index: 'Account_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Account',
        index: 'Account_userId_isArchived_type_idx_908a40fd',
        columns: ['userId', 'isArchived', 'type'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Account',
        index: 'Account_userId_isDefault_idx_39eed20c',
        columns: ['userId', 'isDefault'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Budget',
        index: 'Budget_categoryId_idx_15c304f2',
        columns: ['categoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Budget',
        index: 'Budget_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Budget',
        index: 'Budget_userId_isActive_startDate_idx_72481305',
        columns: ['userId', 'isActive', 'startDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Category',
        index: 'Category_parentId_idx_6a68f597',
        columns: ['parentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Category',
        index: 'Category_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Category',
        index: 'Category_userId_type_isActive_idx_8e435933',
        columns: ['userId', 'type', 'isActive'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'RecurringTransaction',
        index: 'RecurringTransaction_accountId_userId_idx_95141df2',
        columns: ['accountId', 'userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'RecurringTransaction',
        index: 'RecurringTransaction_categoryId_idx_15c304f2',
        columns: ['categoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'RecurringTransaction',
        index: 'RecurringTransaction_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'RecurringTransaction',
        index: 'RecurringTransaction_userId_isActive_nextDueAt_idx_a1d68672',
        columns: ['userId', 'isActive', 'nextDueAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Tag',
        index: 'Tag_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Transaction',
        index: 'Transaction_accountId_transactionDate_idx_69c50c26',
        columns: ['accountId', 'transactionDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Transaction',
        index: 'Transaction_accountId_userId_idx_95141df2',
        columns: ['accountId', 'userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Transaction',
        index: 'Transaction_categoryId_idx_15c304f2',
        columns: ['categoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Transaction',
        index: 'Transaction_categoryId_transactionDate_idx_4ae7ec8c',
        columns: ['categoryId', 'transactionDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Transaction',
        index: 'Transaction_destinationAccountId_transactionDate_idx_3cfb6888',
        columns: ['destinationAccountId', 'transactionDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Transaction',
        index: 'Transaction_destinationAccountId_userId_idx_b6dbc6db',
        columns: ['destinationAccountId', 'userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Transaction',
        index: 'Transaction_recurringRuleId_userId_idx_00fea307',
        columns: ['recurringRuleId', 'userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Transaction',
        index: 'Transaction_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Transaction',
        index: 'Transaction_userId_transactionDate_idx_93daeb63',
        columns: ['userId', 'transactionDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Transaction',
        index: 'Transaction_userId_type_transactionDate_idx_a1854b92',
        columns: ['userId', 'type', 'transactionDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'TransactionAttachment',
        index: 'TransactionAttachment_transactionId_createdAt_idx_2b3553d5',
        columns: ['transactionId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'TransactionAttachment',
        index: 'TransactionAttachment_transactionId_idx_d3180832',
        columns: ['transactionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'TransactionTag',
        index: 'TransactionTag_tagId_userId_idx_e3625c80',
        columns: ['tagId', 'userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'TransactionTag',
        index: 'TransactionTag_transactionId_userId_idx_fe36e5f4',
        columns: ['transactionId', 'userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'User',
        index: 'User_isActive_idx_77fe3ba1',
        columns: ['isActive'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Account',
        foreignKey: {
          name: 'Account_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Budget',
        foreignKey: {
          name: 'Budget_categoryId_fkey',
          columns: ['categoryId'],
          references: { schema: 'public', table: 'Category', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Budget',
        foreignKey: {
          name: 'Budget_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Category',
        foreignKey: {
          name: 'Category_parentId_fkey',
          columns: ['parentId'],
          references: { schema: 'public', table: 'Category', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Category',
        foreignKey: {
          name: 'Category_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'RecurringTransaction',
        foreignKey: {
          name: 'RecurringTransaction_accountId_userId_fkey',
          columns: ['accountId', 'userId'],
          references: { schema: 'public', table: 'Account', columns: ['id', 'userId'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'RecurringTransaction',
        foreignKey: {
          name: 'RecurringTransaction_categoryId_fkey',
          columns: ['categoryId'],
          references: { schema: 'public', table: 'Category', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'RecurringTransaction',
        foreignKey: {
          name: 'RecurringTransaction_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Tag',
        foreignKey: {
          name: 'Tag_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Transaction',
        foreignKey: {
          name: 'Transaction_accountId_userId_fkey',
          columns: ['accountId', 'userId'],
          references: { schema: 'public', table: 'Account', columns: ['id', 'userId'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Transaction',
        foreignKey: {
          name: 'Transaction_categoryId_fkey',
          columns: ['categoryId'],
          references: { schema: 'public', table: 'Category', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Transaction',
        foreignKey: {
          name: 'Transaction_destinationAccountId_userId_fkey',
          columns: ['destinationAccountId', 'userId'],
          references: { schema: 'public', table: 'Account', columns: ['id', 'userId'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Transaction',
        foreignKey: {
          name: 'Transaction_recurringRuleId_userId_fkey',
          columns: ['recurringRuleId', 'userId'],
          references: {
            schema: 'public',
            table: 'RecurringTransaction',
            columns: ['id', 'userId'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Transaction',
        foreignKey: {
          name: 'Transaction_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'TransactionAttachment',
        foreignKey: {
          name: 'TransactionAttachment_transactionId_fkey',
          columns: ['transactionId'],
          references: { schema: 'public', table: 'Transaction', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'TransactionTag',
        foreignKey: {
          name: 'TransactionTag_tagId_userId_fkey',
          columns: ['tagId', 'userId'],
          references: { schema: 'public', table: 'Tag', columns: ['id', 'userId'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'TransactionTag',
        foreignKey: {
          name: 'TransactionTag_transactionId_userId_fkey',
          columns: ['transactionId', 'userId'],
          references: { schema: 'public', table: 'Transaction', columns: ['id', 'userId'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'UserPreference',
        foreignKey: {
          name: 'UserPreference_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
