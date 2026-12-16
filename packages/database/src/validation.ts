export type FinancialAccountContext = {
  id: string;
  userId: string;
  currency: string;
};

export type FinancialCategoryContext = {
  userId: string | null;
  isSystem: boolean;
  type: "INCOME" | "EXPENSE";
};

export type TransactionValidationInput = {
  /** Internal User.id resolved after the backend verifies the Firebase token. */
  authenticatedUserId: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: string;
  currency: string;
  account: FinancialAccountContext;
  destinationAccount?: FinancialAccountContext | null;
  category?: FinancialCategoryContext | null;
  exchangeRate?: string | null;
  convertedAmount?: string | null;
  convertedCurrency?: string | null;
};

const amountPattern = /^(?:0|[1-9]\d{0,14})(?:\.\d{1,4})?$/;
const ratePattern = /^(?:0|[1-9]\d{0,10})(?:\.\d{1,8})?$/;

function positiveDecimal(value: string, pattern: RegExp): boolean {
  if (!pattern.test(value)) return false;
  return BigInt(value.replace(".", "")) > 0n;
}

export function assertPositiveAmount(amount: string): void {
  if (!positiveDecimal(amount, amountPattern)) {
    throw new Error("Amount must be a positive decimal with at most 15 integer and 4 fractional digits");
  }
}

export function assertCurrencyCode(currency: string): void {
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new Error("Currency must be an uppercase ISO 4217 code");
  }

  const supportedValuesOf = (Intl as typeof Intl & {
    supportedValuesOf?: (key: "currency") => string[];
  }).supportedValuesOf;
  if (supportedValuesOf && !supportedValuesOf("currency").includes(currency)) {
    throw new Error(`Unsupported ISO 4217 currency code: ${currency}`);
  }
}

export function assertTransactionWriteAllowed(input: TransactionValidationInput): void {
  assertPositiveAmount(input.amount);
  assertCurrencyCode(input.currency);
  assertCurrencyCode(input.account.currency);

  if (input.account.userId !== input.authenticatedUserId) {
    throw new Error("Source account does not belong to the authenticated user");
  }

  const category = input.category ?? null;
  if (category) {
    const isVisibleToUser = category.isSystem && category.userId === null;
    const isOwnedByUser = !category.isSystem && category.userId === input.authenticatedUserId;
    if (!isVisibleToUser && !isOwnedByUser) {
      throw new Error("Category does not belong to the authenticated user or the system");
    }
    if (input.type === "TRANSFER" || category.type !== input.type) {
      throw new Error("Category type must match the transaction type");
    }
  }

  const destination = input.destinationAccount ?? null;
  if (destination) assertCurrencyCode(destination.currency);
  if (input.type === "TRANSFER" && input.currency !== input.account.currency) {
    throw new Error("A transfer amount must use the source account currency");
  }
  const hasConversion = input.exchangeRate != null
    || input.convertedAmount != null
    || input.convertedCurrency != null;
  if (hasConversion) {
    if (input.exchangeRate == null || !positiveDecimal(input.exchangeRate, ratePattern)) {
      throw new Error("Exchange rate must be a positive decimal");
    }
    if (input.convertedAmount == null) {
      throw new Error("Converted amount is required when conversion details are supplied");
    }
    assertPositiveAmount(input.convertedAmount);
    if (!input.convertedCurrency) {
      throw new Error("Converted currency is required when conversion details are supplied");
    }
    assertCurrencyCode(input.convertedCurrency);
  }

  if (input.type === "TRANSFER") {
    if (!destination) throw new Error("A transfer requires a destination account");
    if (destination.id === input.account.id) {
      throw new Error("A transfer source and destination must be different accounts");
    }
    if (destination.userId !== input.authenticatedUserId) {
      throw new Error("Destination account does not belong to the authenticated user");
    }
    if (category) throw new Error("A transfer cannot have an income or expense category");

    if (input.account.currency !== destination.currency && !hasConversion) {
      throw new Error("A transfer between different currencies requires conversion details");
    }
    if (hasConversion) {
      if (input.convertedCurrency !== destination.currency) {
        throw new Error("Converted currency must match the destination account currency");
      }
    }
  } else if (destination) {
    throw new Error("Income and expense transactions cannot have a destination account");
  } else if (input.currency !== input.account.currency && !hasConversion) {
    throw new Error("A transaction in a different currency requires its account-currency amount");
  } else if (hasConversion && input.convertedCurrency !== input.account.currency) {
    throw new Error("Converted currency must match the source account currency");
  }
}

export function assertRecurringOccurrenceAllowed(input: {
  authenticatedUserId: string;
  ruleUserId: string;
  isActive: boolean;
  nextDueAt: Date;
  endDate: Date | null;
  scheduledOccurrenceAt: Date;
}): void {
  if (input.ruleUserId !== input.authenticatedUserId) {
    throw new Error("Recurring transaction does not belong to the authenticated user");
  }
  if (!input.isActive) throw new Error("Recurring transaction is inactive");
  if (input.scheduledOccurrenceAt.getTime() !== input.nextDueAt.getTime()) {
    throw new Error("Scheduled occurrence must match the recurring transaction next due date");
  }
  if (input.endDate && input.scheduledOccurrenceAt.getTime() > input.endDate.getTime()) {
    throw new Error("Scheduled occurrence is after the recurring transaction end date");
  }
}
