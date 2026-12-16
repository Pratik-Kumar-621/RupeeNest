import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertCurrencyCode,
  assertPositiveAmount,
  assertRecurringOccurrenceAllowed,
  assertTransactionWriteAllowed,
  type TransactionValidationInput,
} from "./validation.js";

const userId = "user-1";
const ownAccount = { id: "account-1", userId, currency: "INR" };
const otherAccount = { id: "account-2", userId, currency: "INR" };

function validTransaction(overrides: Partial<TransactionValidationInput> = {}): TransactionValidationInput {
  return {
    authenticatedUserId: userId,
    type: "EXPENSE",
    amount: "125.50",
    currency: "INR",
    account: ownAccount,
    ...overrides,
  };
}

describe("financial input validation", () => {
  it("accepts positive exact decimal amounts and rejects invalid precision or sign", () => {
    assert.doesNotThrow(() => assertPositiveAmount("0.0001"));
    assert.doesNotThrow(() => assertPositiveAmount("999999999999999.9999"));
    assert.throws(() => assertPositiveAmount("0"));
    assert.throws(() => assertPositiveAmount("-1.00"));
    assert.throws(() => assertPositiveAmount("1.00001"));
    assert.throws(() => assertPositiveAmount("1e3"));
  });

  it("accepts a recognized ISO currency code and rejects malformed codes", () => {
    assert.doesNotThrow(() => assertCurrencyCode("INR"));
    assert.throws(() => assertCurrencyCode("inr"));
    assert.throws(() => assertCurrencyCode("IN"));
  });

  it("accepts income and expense records without a destination account", () => {
    assert.doesNotThrow(() => assertTransactionWriteAllowed(validTransaction({ type: "EXPENSE" })));
    assert.doesNotThrow(() => assertTransactionWriteAllowed(validTransaction({
      type: "INCOME",
      category: { userId: null, isSystem: true, type: "INCOME" },
    })));
    assert.throws(() => assertTransactionWriteAllowed(validTransaction({ destinationAccount: otherAccount })));
  });

  it("accepts transfers only between distinct accounts owned by the authenticated user", () => {
    assert.doesNotThrow(() => assertTransactionWriteAllowed(validTransaction({
      type: "TRANSFER",
      destinationAccount: otherAccount,
    })));
    assert.throws(() => assertTransactionWriteAllowed(validTransaction({
      type: "TRANSFER",
      destinationAccount: ownAccount,
    })));
    assert.throws(() => assertTransactionWriteAllowed(validTransaction({
      type: "TRANSFER",
      destinationAccount: { ...otherAccount, userId: "user-2" },
    })));
  });

  it("requires conversion details for cross-currency transfers", () => {
    assert.throws(() => assertTransactionWriteAllowed(validTransaction({
      type: "TRANSFER",
      destinationAccount: { ...otherAccount, currency: "USD" },
    })));
    assert.doesNotThrow(() => assertTransactionWriteAllowed(validTransaction({
      type: "TRANSFER",
      destinationAccount: { ...otherAccount, currency: "USD" },
      exchangeRate: "0.01250000",
      convertedAmount: "1.56",
      convertedCurrency: "USD",
    })));
  });

  it("requires converted account-currency values for foreign income and expense records", () => {
    assert.throws(() => assertTransactionWriteAllowed(validTransaction({ currency: "USD" })));
    assert.doesNotThrow(() => assertTransactionWriteAllowed(validTransaction({
      currency: "USD",
      exchangeRate: "83.25000000",
      convertedAmount: "832.50",
      convertedCurrency: "INR",
    })));
    assert.throws(() => assertTransactionWriteAllowed(validTransaction({
      currency: "USD",
      exchangeRate: "83.25000000",
      convertedAmount: "832.50",
      convertedCurrency: "USD",
    })));
  });

  it("rejects accounts and categories outside the authenticated user's scope", () => {
    assert.throws(() => assertTransactionWriteAllowed(validTransaction({
      account: { ...ownAccount, userId: "user-2" },
    })));
    assert.throws(() => assertTransactionWriteAllowed(validTransaction({
      category: { userId: "user-2", isSystem: false, type: "EXPENSE" },
    })));
    assert.throws(() => assertTransactionWriteAllowed(validTransaction({
      category: { userId: userId, isSystem: false, type: "INCOME" },
    })));
  });

  it("validates recurring occurrence ownership, due time, active state, and end date", () => {
    const dueAt = new Date("2026-12-17T10:00:00.000Z");
    const rule = {
      authenticatedUserId: userId,
      ruleUserId: userId,
      isActive: true,
      nextDueAt: dueAt,
      endDate: new Date("2027-01-01T00:00:00.000Z"),
      scheduledOccurrenceAt: dueAt,
    };
    assert.doesNotThrow(() => assertRecurringOccurrenceAllowed(rule));
    assert.throws(() => assertRecurringOccurrenceAllowed({ ...rule, ruleUserId: "user-2" }));
    assert.throws(() => assertRecurringOccurrenceAllowed({ ...rule, isActive: false }));
    assert.throws(() => assertRecurringOccurrenceAllowed({
      ...rule,
      scheduledOccurrenceAt: new Date("2026-12-18T10:00:00.000Z"),
    }));
    assert.throws(() => assertRecurringOccurrenceAllowed({
      ...rule,
      endDate: new Date("2026-12-16T00:00:00.000Z"),
    }));
  });
});
