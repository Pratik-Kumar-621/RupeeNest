"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Icon } from "../../components/app-icon";
import { AccountModal, TransactionModal } from "../../components/finance-forms";
import { useFinance, type Transaction, type TransactionInput } from "../../components/finance-context";
import { ConfirmModal } from "../../components/modal";
import { formatMoney, formatMonth, getDateKey, monthKey } from "../../components/finance-utils";
import { EmptyState, ErrorState, LoadState, PageHeading, TransactionItem } from "../../components/workspace-ui";
import { TransactionViewTabs } from "../../components/transaction-view-tabs";

export default function TransactionsPage() {
  const {
    transactions,
    accounts,
    categories,
    preferences,
    loading,
    error,
    refreshing,
    loadingMoreTransactions,
    hasMoreTransactions,
    refresh,
    loadMoreTransactions,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    createAccount,
  } = useFinance();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [accountFilter, setAccountFilter] = useState("ALL");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const [openTransactionAfterAccount, setOpenTransactionAfterAccount] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);

  useEffect(() => {
    if (openTransactionAfterAccount && accounts.length) {
      setOpenTransactionAfterAccount(false);
      setEditing(null);
      setDialogOpen(true);
    }
  }, [accounts.length, openTransactionAfterAccount]);

  const openNewTransaction = useCallback(() => {
    setEditing(null);
    if (accounts.length === 0) {
      setOpenTransactionAfterAccount(true);
      setAccountDialogOpen(true);
      return;
    }
    setDialogOpen(true);
  }, [accounts.length]);

  const currentMonthTransactions = useMemo(() => {
    const key = monthKey(new Date(), preferences.timezone);
    return transactions.filter((transaction) => getDateKey(transaction.transactionDate, preferences.timezone).startsWith(key));
  }, [transactions, preferences.timezone]);
  const monthSpend = currentMonthTransactions.filter((item) => item.type === "EXPENSE" && item.currency === preferences.baseCurrency).reduce((total, item) => total + Number(item.amount), 0);
  const monthIncome = currentMonthTransactions.filter((item) => item.type === "INCOME" && item.currency === preferences.baseCurrency).reduce((total, item) => total + Number(item.amount), 0);
  const filteredTransactions = useMemo(() => transactions.filter((transaction) => {
    const query = search.trim().toLowerCase();
    const account = accounts.find((item) => item.id === transaction.accountId);
    const category = categories.find((item) => item.id === transaction.categoryId);
    const matchesSearch = !query || [transaction.merchant, transaction.description, transaction.notes, account?.name, category?.name]
      .some((part) => part?.toLowerCase().includes(query));
    return matchesSearch && (typeFilter === "ALL" || transaction.type === typeFilter) &&
      (accountFilter === "ALL" || transaction.accountId === accountFilter || transaction.destinationAccountId === accountFilter);
  }), [transactions, search, typeFilter, accountFilter, accounts, categories]);

  const closeTransaction = useCallback(() => setDialogOpen(false), []);
  const closeAccount = useCallback(() => setAccountDialogOpen(false), []);

  async function saveTransaction(input: TransactionInput) {
    if (editing) await updateTransaction(editing.id, input);
    else await createTransaction(input);
  }

  async function confirmDelete() {
    if (!deleting) return;
    await deleteTransaction(deleting.id);
    setDeleting(null);
  }

  return (
    <motion.div initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: "easeOut" }}>
      <PageHeading
        title="Transactions"
        description="Search and organize the money moments adding up in your day-to-day."
        action={<button className="buttonPrimary" type="button" onClick={openNewTransaction}><Icon name="plus" size={16} /> Add transaction</button>}
      />

      {loading ? <LoadState label="Gathering your transactions…" /> : error ? <ErrorState message={error} onRetry={() => void refresh()} /> : (
        <>
          <section className="transactionSummaryGrid" aria-label="This month at a glance">
            <article className="transactionSummaryCard panelShell">
              <span className="summaryCardIcon summaryIncome"><Icon name="trend" size={17} /></span>
              <div><p>Income this month</p><strong>{formatMoney(monthIncome, preferences.baseCurrency, preferences.locale)}</strong><span>{formatMonth(new Date(), preferences)}</span></div>
            </article>
            <article className="transactionSummaryCard panelShell">
              <span className="summaryCardIcon summaryExpense"><Icon name="transactions" size={17} /></span>
              <div><p>Spent this month</p><strong>{formatMoney(monthSpend, preferences.baseCurrency, preferences.locale)}</strong><span>{formatMonth(new Date(), preferences)}</span></div>
            </article>
            <article className="transactionSummaryCard panelShell">
              <span className="summaryCardIcon summaryNeutral"><Icon name="clock" size={17} /></span>
              <div><p>Recorded activity</p><strong>{transactions.length}</strong><span>transactions loaded</span></div>
            </article>
          </section>

          <section className="transactionWorkspace panelShell">
            <div className="workspaceToolbar">
              <TransactionViewTabs active="list" />
              {refreshing && <span className="refreshLabel"><span className="refreshDot" /> Updating</span>}
            </div>

            <div className="transactionFilters">
              <label className="searchControl">
                <Icon name="sparkle" size={15} />
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search transactions" aria-label="Search transactions" />
                {search && <button type="button" aria-label="Clear search" onClick={() => setSearch("")}>×</button>}
              </label>
              <select className="filterSelect" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} aria-label="Filter by transaction type">
                <option value="ALL">All activity</option><option value="EXPENSE">Expenses</option><option value="INCOME">Income</option><option value="TRANSFER">Transfers</option>
              </select>
              <select className="filterSelect" value={accountFilter} onChange={(event) => setAccountFilter(event.target.value)} aria-label="Filter by account">
                <option value="ALL">All accounts</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
              </select>
            </div>

            {filteredTransactions.length ? (
              <div className="transactionList">
                <div className="transactionListHeader"><span>ACTIVITY</span><span>DATE</span><span>AMOUNT</span><span /></div>
                {filteredTransactions.map((transaction, index) => (
                  <motion.div key={transaction.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.16, delay: Math.min(index * 0.015, 0.12) }}>
                    <TransactionItem
                      transaction={transaction}
                      onEdit={(item) => { setEditing(item); setDialogOpen(true); }}
                      onDelete={setDeleting}
                    />
                  </motion.div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={transactions.length ? "sparkle" : "transactions"}
                title={transactions.length ? "No matching transactions" : "Your timeline starts here"}
                description={transactions.length ? "Try a different search or change the filters." : "Add a transaction to start seeing your money story take shape."}
                action={!transactions.length && <button className="buttonSecondary buttonSmall" type="button" onClick={openNewTransaction}><Icon name="plus" size={14} /> Add first transaction</button>}
              />
            )}
            {hasMoreTransactions && <div className="loadMoreWrap"><button className="buttonSecondary buttonSmall" type="button" disabled={loadingMoreTransactions} onClick={() => void loadMoreTransactions()}>{loadingMoreTransactions ? "Loading more…" : "Load older transactions"}</button></div>}
          </section>
        </>
      )}

      <TransactionModal
        open={dialogOpen}
        transaction={editing}
        onClose={closeTransaction}
        onSave={saveTransaction}
        onAddAccount={() => { setOpenTransactionAfterAccount(true); setDialogOpen(false); setAccountDialogOpen(true); }}
      />
      <AccountModal open={accountDialogOpen} onClose={closeAccount} onSave={createAccount} />
      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete this transaction?"
        description={`“${deleting?.merchant || deleting?.description || "This transaction"}” will be removed from your history. This cannot be undone.`}
        confirmText="Delete transaction"
        destructive
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </motion.div>
  );
}
