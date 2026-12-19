"use client";

import { Icon } from "./app-icon";
import type { ReactNode } from "react";
import type { Transaction } from "./finance-context";
import { useFinance } from "./finance-context";
import { formatDate, formatMoney } from "./finance-utils";

export function PageHeading({
  eyebrow = "YOUR MONEY SPACE",
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="pageHeading">
      <div>
        <p className="pageEyebrow">{eyebrow}</p>
        <h1 className="pageTitle">{title}</h1>
        <p className="pageDescription">{description}</p>
      </div>
      {action && <div className="pageHeadingAction">{action}</div>}
    </header>
  );
}

export function LoadState({ label = "Loading your money space…" }: { label?: string }) {
  return (
    <div className="loadState" role="status">
      <span className="loadSpinner" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="errorState" role="alert">
      <span className="errorStateIcon">!</span>
      <span>{message}</span>
      <button type="button" onClick={onRetry}>Try again</button>
    </div>
  );
}

export function EmptyState({
  icon = "transactions",
  title,
  description,
  action,
}: {
  icon?: "transactions" | "wallet" | "budgets" | "analytics" | "sparkle";
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="emptyState">
      <span className="emptyStateIcon"><Icon name={icon} size={20} /></span>
      <strong>{title}</strong>
      <p>{description}</p>
      {action && <div className="emptyStateAction">{action}</div>}
    </div>
  );
}

export function TransactionItem({
  transaction,
  onEdit,
  onDelete,
  compact = false,
}: {
  transaction: Transaction;
  onEdit?: (transaction: Transaction) => void;
  onDelete?: (transaction: Transaction) => void;
  compact?: boolean;
}) {
  const { accounts, categories, preferences } = useFinance();
  const account = accounts.find((item) => item.id === transaction.accountId);
  const destination = accounts.find((item) => item.id === transaction.destinationAccountId);
  const category = categories.find((item) => item.id === transaction.categoryId);
  const label = transaction.merchant || transaction.description || (transaction.type === "TRANSFER" ? "Transfer" : "Transaction");
  const detail = transaction.type === "TRANSFER"
    ? `${account?.name ?? "Account"} → ${destination?.name ?? "Account"}`
    : [category?.name, account?.name].filter(Boolean).join(" · ") || account?.name || "Uncategorised";

  return (
    <article className={`transactionItem ${compact ? "transactionItemCompact" : ""}`}>
      <span className={`transactionSymbol transactionSymbol${transaction.type}`} aria-hidden="true">
        {transaction.type === "INCOME" ? "↓" : transaction.type === "TRANSFER" ? "↔" : "↑"}
      </span>
      <div className="transactionMain">
        <strong>{label}</strong>
        <span>{detail}</span>
      </div>
      {!compact && <time className="transactionDate" dateTime={transaction.transactionDate}>{formatDate(transaction.transactionDate, preferences)}</time>}
      <strong className={`transactionAmount transactionAmount${transaction.type}`}>
        {transaction.type === "INCOME" ? "+" : transaction.type === "EXPENSE" ? "−" : ""}
        {formatMoney(transaction.amount, transaction.currency, preferences.locale)}
      </strong>
      {(onEdit || onDelete) && (
        <div className="transactionActions">
          {onEdit && <button type="button" className="rowAction" onClick={() => onEdit(transaction)} aria-label={`Edit ${label}`} title="Edit"><Icon name="sparkle" size={15} /></button>}
          {onDelete && <button type="button" className="rowAction rowActionDanger" onClick={() => onDelete(transaction)} aria-label={`Delete ${label}`} title="Delete"><span aria-hidden="true">×</span></button>}
        </div>
      )}
    </article>
  );
}
