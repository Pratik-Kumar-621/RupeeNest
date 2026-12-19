"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Icon } from "./app-icon";
import { Modal } from "./modal";
import { useFinance, type Account, type Budget, type BudgetInput, type Transaction, type TransactionInput, type TransactionType } from "./finance-context";
import { dateAtTimeZoneNoon, getDateKey, localDateInputValue } from "./finance-utils";
import styles from "./modal.module.css";

function dateValue(value: string | null | undefined, timeZone: string) {
  if (!value) return localDateInputValue();
  return getDateKey(value, timeZone);
}

function currencyOptions() {
  return ["INR", "USD", "EUR", "GBP", "AED", "CAD", "AUD", "SGD"];
}

type TransactionModalProps = {
  open: boolean;
  transaction?: Transaction | null;
  initialDate?: string;
  initialType?: TransactionType;
  onClose: () => void;
  onSave: (input: TransactionInput) => Promise<void>;
  onAddAccount?: () => void;
};

export function TransactionModal({ open, transaction, initialDate, initialType = "EXPENSE", onClose, onSave, onAddAccount }: TransactionModalProps) {
  const { accounts, categories, preferences, saving } = useFinance();
  const [type, setType] = useState<TransactionType>(transaction?.type ?? initialType);
  const [accountId, setAccountId] = useState(transaction?.accountId ?? "");
  const [destinationAccountId, setDestinationAccountId] = useState(transaction?.destinationAccountId ?? "");
  const [categoryId, setCategoryId] = useState(transaction?.categoryId ?? "");
  const [amount, setAmount] = useState(transaction?.amount ?? "");
  const [merchant, setMerchant] = useState(transaction?.merchant ?? "");
  const [description, setDescription] = useState(transaction?.description ?? "");
  const [notes, setNotes] = useState(transaction?.notes ?? "");
  const [transactionDate, setTransactionDate] = useState(dateValue(transaction?.transactionDate, preferences.timezone));
  const [formError, setFormError] = useState<string | null>(null);
  const defaultAccountId = accounts.find((account) => account.isDefault)?.id;
  const firstAccountId = accounts[0]?.id;

  useEffect(() => {
    if (!open) return;
    setType(transaction?.type ?? initialType);
    setAccountId(transaction?.accountId ?? defaultAccountId ?? firstAccountId ?? "");
    setDestinationAccountId(transaction?.destinationAccountId ?? "");
    setCategoryId(transaction?.categoryId ?? "");
    setAmount(transaction?.amount ?? "");
    setMerchant(transaction?.merchant ?? "");
    setDescription(transaction?.description ?? "");
    setNotes(transaction?.notes ?? "");
    setTransactionDate(dateValue(transaction?.transactionDate ?? initialDate, preferences.timezone));
    setFormError(null);
  }, [open, transaction, initialDate, initialType, defaultAccountId, firstAccountId, preferences.timezone]);

  const categoriesForType = useMemo(
    () => categories.filter((category) => category.type === (type === "INCOME" ? "INCOME" : "EXPENSE")),
    [categories, type],
  );
  const sourceAccount = accounts.find((account) => account.id === accountId);
  const destinations = accounts.filter((account) => account.id !== accountId && account.currency === sourceAccount?.currency);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (!sourceAccount) {
      setFormError("Choose an account to continue.");
      return;
    }
    if (type === "TRANSFER" && !destinationAccountId) {
      setFormError("Choose where this transfer is going.");
      return;
    }
    try {
      await onSave({
        accountId,
        destinationAccountId: type === "TRANSFER" ? destinationAccountId : null,
        categoryId: type !== "TRANSFER" && categoryId ? categoryId : null,
        type,
        amount,
        currency: sourceAccount.currency,
        merchant: merchant.trim() || null,
        description: description.trim() || null,
        notes: notes.trim() || null,
        transactionDate: dateAtTimeZoneNoon(transactionDate, preferences.timezone),
      });
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The transaction could not be saved.");
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={transaction ? "Edit transaction" : "Add a transaction"}
      description={transaction ? "Update the details below." : "Capture the money movement while it is fresh."}
      size="large"
    >
      <form onSubmit={(event) => void submit(event)}>
        <div className={styles.formBody}>
          {accounts.length === 0 ? (
            <div className="formNotice">
              <span className="formNoticeIcon"><Icon name="wallet" size={18} /></span>
              <div><strong>Add an account to get started</strong><p>Transactions need a place to come from. You can add a bank, wallet, or cash account in a moment.</p></div>
              {onAddAccount && <button className="inlineAction" type="button" onClick={onAddAccount}>Add account <Icon name="arrow-right" size={13} /></button>}
            </div>
          ) : (
            <div className={styles.formGrid}>
              <div className={`${styles.field} ${styles.fullField}`}>
                <label htmlFor="transaction-kind">Type</label>
                <div className="segmentedControl" role="group" aria-label="Transaction type">
                  {(["EXPENSE", "INCOME", "TRANSFER"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      className={`segmentButton ${type === option ? "segmentActive" : ""}`}
                      onClick={() => { setType(option); setCategoryId(""); }}
                    >
                      {option === "EXPENSE" ? "Expense" : option === "INCOME" ? "Income" : "Transfer"}
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="transaction-amount">Amount</label>
                <div className="amountInputWrap"><span>{sourceAccount?.currency === "INR" ? "₹" : sourceAccount?.currency ?? "₹"}</span><input id="transaction-amount" type="number" inputMode="decimal" step="0.01" min="0.01" placeholder="0.00" value={amount} onChange={(event) => setAmount(event.target.value)} required /></div>
              </div>
              <div className={styles.field}>
                <label htmlFor="transaction-date">Date</label>
                <input id="transaction-date" type="date" value={transactionDate} onChange={(event) => setTransactionDate(event.target.value)} required />
              </div>
              <div className={styles.field}>
                <label htmlFor="transaction-account">{type === "TRANSFER" ? "From account" : "Account"}</label>
                <select id="transaction-account" value={accountId} onChange={(event) => { setAccountId(event.target.value); setDestinationAccountId(""); }} required>
                  <option value="" disabled>Select an account</option>
                  {accounts.map((account) => <option key={account.id} value={account.id}>{account.name} · {account.currency}</option>)}
                </select>
              </div>
              {type === "TRANSFER" ? (
                <div className={styles.field}>
                  <label htmlFor="transaction-destination">To account</label>
                  <select id="transaction-destination" value={destinationAccountId} onChange={(event) => setDestinationAccountId(event.target.value)} required>
                    <option value="" disabled>Select destination</option>
                    {destinations.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
                  </select>
                  {destinations.length ? <span className={styles.hint}>Transfers are available between accounts with the same currency.</span> : <span className={styles.hint}>{`Add another account with ${sourceAccount?.currency ?? "the same currency"} to make a transfer.`} {onAddAccount && <button className="inlineTextButton" type="button" onClick={onAddAccount}>Add account</button>}</span>}
                </div>
              ) : (
                <div className={styles.field}>
                  <label htmlFor="transaction-category">Category <span className="optionalLabel">Optional</span></label>
                  <select id="transaction-category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
                    <option value="">Choose a category</option>
                    {categoriesForType.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </select>
                </div>
              )}
              <div className={styles.field}>
                <label htmlFor="transaction-merchant">Merchant or source <span className="optionalLabel">Optional</span></label>
                <input id="transaction-merchant" value={merchant} onChange={(event) => setMerchant(event.target.value)} placeholder="e.g. Corner café" maxLength={160} />
              </div>
              <div className={styles.field}>
                <label htmlFor="transaction-description">Description <span className="optionalLabel">Optional</span></label>
                <input id="transaction-description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What was this for?" maxLength={500} />
              </div>
              <div className={`${styles.field} ${styles.fullField}`}>
                <label htmlFor="transaction-notes">Notes <span className="optionalLabel">Optional</span></label>
                <textarea id="transaction-notes" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add a little more context" maxLength={5000} />
              </div>
            </div>
          )}
          {formError && <p className="formError" role="alert">{formError}</p>}
        </div>
        <div className={styles.footer}>
          <button className={styles.secondaryButton} type="button" onClick={onClose}>Cancel</button>
          <button className={styles.primaryButton} type="submit" disabled={saving || accounts.length === 0}>
            {saving ? "Saving…" : transaction ? "Save changes" : "Save transaction"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

type BudgetModalProps = {
  open: boolean;
  budget?: Budget | null;
  onClose: () => void;
  onSave: (input: BudgetInput) => Promise<void>;
};

export function BudgetModal({ open, budget, onClose, onSave }: BudgetModalProps) {
  const { categories, preferences, saving } = useFinance();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [period, setPeriod] = useState<Budget["period"]>("MONTHLY");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [rolloverEnabled, setRolloverEnabled] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const [year, month] = getDateKey(new Date(), preferences.timezone).split("-");
    const firstDay = `${year}-${month}-01`;
    setName(budget?.name ?? "");
    setAmount(budget?.amount ?? "");
    setCategoryId(budget?.categoryId ?? "");
    setPeriod(budget?.period ?? "MONTHLY");
    setStartDate(budget?.startDate ? dateValue(budget.startDate, preferences.timezone) : firstDay);
    setEndDate(budget?.endDate ? dateValue(budget.endDate, preferences.timezone) : "");
    if (!budget) setStartDate(firstDay);
    setRolloverEnabled(budget?.rolloverEnabled ?? false);
    setFormError(null);
  }, [open, budget, preferences.timezone]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    try {
      await onSave({
        categoryId: categoryId || null,
        name: name.trim(),
        amount,
        currency: budget?.currency ?? preferences.baseCurrency,
        period,
        startDate: dateAtTimeZoneNoon(startDate, preferences.timezone),
        endDate: period === "CUSTOM" && endDate ? dateAtTimeZoneNoon(endDate, preferences.timezone) : null,
        rolloverEnabled,
      });
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The budget could not be saved.");
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={budget ? "Edit budget" : "Create a budget"} description="Give a category a comfortable limit over a period that works for you." size="medium">
      <form onSubmit={(event) => void submit(event)}>
        <div className={styles.formBody}>
          <div className={styles.formGrid}>
            <div className={`${styles.field} ${styles.fullField}`}>
              <label htmlFor="budget-name">Budget name</label>
              <input id="budget-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Eating out" maxLength={100} required />
            </div>
            <div className={styles.field}>
              <label htmlFor="budget-amount">Limit ({budget?.currency ?? preferences.baseCurrency})</label>
              <input id="budget-amount" type="number" inputMode="decimal" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" required />
            </div>
            <div className={styles.field}>
              <label htmlFor="budget-period">Period</label>
              <select id="budget-period" value={period} onChange={(event) => setPeriod(event.target.value as Budget["period"])}>
                <option value="WEEKLY">Weekly</option><option value="MONTHLY">Monthly</option><option value="YEARLY">Yearly</option><option value="CUSTOM">Custom dates</option>
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="budget-category">Category <span className="optionalLabel">Optional</span></label>
              <select id="budget-category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
                <option value="">All spending</option>
                {categories.filter((category) => category.type === "EXPENSE").map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="budget-start">Starts on</label>
              <input id="budget-start" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required />
            </div>
            {period === "CUSTOM" && (
              <div className={styles.field}>
                <label htmlFor="budget-end">Ends on</label>
                <input id="budget-end" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} min={startDate} />
              </div>
            )}
            <label className={`${styles.checkRow} ${styles.fullField}`}>
              <input type="checkbox" checked={rolloverEnabled} onChange={(event) => setRolloverEnabled(event.target.checked)} />
              Let unused budget roll into the next period
            </label>
          </div>
          {formError && <p className="formError" role="alert">{formError}</p>}
        </div>
        <div className={styles.footer}>
          <button className={styles.secondaryButton} type="button" onClick={onClose}>Cancel</button>
          <button className={styles.primaryButton} type="submit" disabled={saving}>{saving ? "Saving…" : budget ? "Save changes" : "Create budget"}</button>
        </div>
      </form>
    </Modal>
  );
}

type AccountModalProps = {
  open: boolean;
  onClose: () => void;
  onSave: (input: Record<string, unknown>) => Promise<void>;
};

export function AccountModal({ open, onClose, onSave }: AccountModalProps) {
  const { accounts, preferences, saving } = useFinance();
  const [name, setName] = useState("");
  const [type, setType] = useState<Account["type"]>("BANK");
  const [institutionName, setInstitutionName] = useState("");
  const [currency, setCurrency] = useState(preferences.baseCurrency);
  const [openingBalance, setOpeningBalance] = useState("0");
  const [creditLimit, setCreditLimit] = useState("");
  const [last4, setLast4] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName("");
    setType("BANK");
    setInstitutionName("");
    setCurrency(preferences.baseCurrency);
    setOpeningBalance("0");
    setCreditLimit("");
    setLast4("");
    setIsDefault(accounts.length === 0);
    setFormError(null);
  }, [open, accounts.length, preferences.baseCurrency]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (last4 && !/^\d{4}$/.test(last4)) {
      setFormError("Enter the last four digits, or leave this blank.");
      return;
    }
    try {
      await onSave({
        name: name.trim(),
        type,
        institutionName: institutionName.trim() || null,
        accountNumberLast4: last4 || null,
        currency,
        openingBalance,
        creditLimit: type === "CREDIT_CARD" && creditLimit ? creditLimit : null,
        color: "#75936a",
        icon: type.toLowerCase(),
        isDefault,
        includeInNetWorth: true,
      });
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The account could not be saved.");
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add an account" description="Bring your everyday accounts into one clear view." size="medium">
      <form onSubmit={(event) => void submit(event)}>
        <div className={styles.formBody}>
          <div className={styles.formGrid}>
            <div className={`${styles.field} ${styles.fullField}`}>
              <label htmlFor="account-name">Account name</label>
              <input id="account-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Everyday savings" maxLength={100} required />
            </div>
            <div className={styles.field}>
              <label htmlFor="account-type">Type</label>
              <select id="account-type" value={type} onChange={(event) => setType(event.target.value as Account["type"])}>
                <option value="BANK">Bank account</option><option value="CASH">Cash</option><option value="UPI">UPI</option><option value="WALLET">Wallet</option><option value="CREDIT_CARD">Credit card</option><option value="OTHER">Other</option>
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="account-currency">Currency</label>
              <select id="account-currency" value={currency} onChange={(event) => setCurrency(event.target.value)}>
                {currencyOptions().map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="account-institution">Bank or provider <span className="optionalLabel">Optional</span></label>
              <input id="account-institution" value={institutionName} onChange={(event) => setInstitutionName(event.target.value)} placeholder="e.g. HDFC Bank" maxLength={120} />
            </div>
            <div className={styles.field}>
              <label htmlFor="account-opening">Current balance</label>
              <input id="account-opening" type="number" inputMode="decimal" step="0.01" value={openingBalance} onChange={(event) => setOpeningBalance(event.target.value)} required />
            </div>
            {type === "CREDIT_CARD" && (
              <div className={styles.field}>
                <label htmlFor="account-limit">Credit limit <span className="optionalLabel">Optional</span></label>
                <input id="account-limit" type="number" inputMode="decimal" step="0.01" min="0" value={creditLimit} onChange={(event) => setCreditLimit(event.target.value)} placeholder="0.00" />
              </div>
            )}
            <div className={styles.field}>
              <label htmlFor="account-last4">Last 4 digits <span className="optionalLabel">Optional</span></label>
              <input id="account-last4" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} value={last4} onChange={(event) => setLast4(event.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="••••" />
            </div>
            <label className={`${styles.checkRow} ${styles.fullField}`}>
              <input type="checkbox" checked={isDefault} onChange={(event) => setIsDefault(event.target.checked)} />
              Use this as my default account
            </label>
          </div>
          {formError && <p className="formError" role="alert">{formError}</p>}
        </div>
        <div className={styles.footer}>
          <button className={styles.secondaryButton} type="button" onClick={onClose}>Cancel</button>
          <button className={styles.primaryButton} type="submit" disabled={saving}>{saving ? "Saving…" : "Add account"}</button>
        </div>
      </form>
    </Modal>
  );
}

type CategoryModalProps = {
  open: boolean;
  onClose: () => void;
  onSave: (input: Record<string, unknown>) => Promise<void>;
};

export function CategoryModal({ open, onClose, onSave }: CategoryModalProps) {
  const { saving } = useFinance();
  const [name, setName] = useState("");
  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName("");
    setType("EXPENSE");
    setDescription("");
    setFormError(null);
  }, [open]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await onSave({ name: name.trim(), type, description: description.trim() || null, icon: "sparkle", color: "#829b68" });
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The category could not be saved.");
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add a category" description="Create a label that makes your activity easier to understand." size="medium">
      <form onSubmit={(event) => void submit(event)}>
        <div className={styles.formBody}>
          <div className={styles.formGrid}>
            <div className={`${styles.field} ${styles.fullField}`}>
              <label htmlFor="category-name">Category name</label>
              <input id="category-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Pet care" maxLength={80} required />
            </div>
            <div className={`${styles.field} ${styles.fullField}`}>
              <label htmlFor="category-type">Type</label>
              <select id="category-type" value={type} onChange={(event) => setType(event.target.value as "INCOME" | "EXPENSE")}><option value="EXPENSE">Expense</option><option value="INCOME">Income</option></select>
            </div>
            <div className={`${styles.field} ${styles.fullField}`}>
              <label htmlFor="category-description">Description <span className="optionalLabel">Optional</span></label>
              <input id="category-description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="A little note about this category" maxLength={500} />
            </div>
          </div>
          {formError && <p className="formError" role="alert">{formError}</p>}
        </div>
        <div className={styles.footer}>
          <button className={styles.secondaryButton} type="button" onClick={onClose}>Cancel</button>
          <button className={styles.primaryButton} type="submit" disabled={saving}>{saving ? "Saving…" : "Add category"}</button>
        </div>
      </form>
    </Modal>
  );
}
