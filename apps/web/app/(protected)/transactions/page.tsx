"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Icon } from "../../components/app-icon";
import { AccountModal, TransactionModal } from "../../components/finance-forms";
import { useFinance, type Transaction, type TransactionInput } from "../../components/finance-context";
import { ConfirmModal } from "../../components/modal";
import { dateAtTimeZoneNoon, formatKeyDate, formatMoney, formatMonth, getDateKey, monthKey } from "../../components/finance-utils";
import { EmptyState, ErrorState, LoadState, PageHeading, TransactionItem } from "../../components/workspace-ui";

type ViewMode = "list" | "calendar";

function dayListForMonth(month: string, weekStartDay: number, timeZone: string) {
  const [year = 1970, monthNumber = 1] = month.split("-").map(Number);
  const monthIndex = monthNumber - 1;
  const firstWeekday = new Date(Date.UTC(year, monthIndex, 1, 12)).getUTCDay();
  const offset = (firstWeekday - weekStartDay + 7) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0, 12)).getUTCDate();
  const slots = Math.ceil((offset + daysInMonth) / 7) * 7;
  return Array.from({ length: slots }, (_, index) => {
    const day = index - offset + 1;
    const utcDate = new Date(Date.UTC(year, monthIndex, day, 12));
    const key = utcDate.toISOString().slice(0, 10);
    const zonedDate = new Date(dateAtTimeZoneNoon(key, timeZone));
    return { key, day: Number(key.slice(-2)), date: zonedDate, inMonth: day >= 1 && day <= daysInMonth };
  });
}

function weekDayLabels(startDay: number, locale: string) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(2024, 0, 7 + ((startDay + index) % 7), 12);
    return new Intl.DateTimeFormat(locale || "en-IN", { weekday: "short" }).format(date);
  });
}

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
  const [view, setView] = useState<ViewMode>("list");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [accountFilter, setAccountFilter] = useState("ALL");
  const [month, setMonth] = useState(() => monthKey(new Date(), preferences.timezone));
  const [selectedDay, setSelectedDay] = useState(() => getDateKey(new Date(), preferences.timezone));
  const [dialogOpen, setDialogOpen] = useState(false);
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const [openTransactionAfterAccount, setOpenTransactionAfterAccount] = useState(false);
  const [transactionDateSeed, setTransactionDateSeed] = useState<string | undefined>();
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);

  useEffect(() => {
    setMonth(monthKey(new Date(), preferences.timezone));
    setSelectedDay(getDateKey(new Date(), preferences.timezone));
  }, [preferences.timezone]);

  useEffect(() => {
    if (openTransactionAfterAccount && accounts.length) {
      setOpenTransactionAfterAccount(false);
      setEditing(null);
      setDialogOpen(true);
    }
  }, [accounts.length, openTransactionAfterAccount]);

  const openNewTransaction = useCallback((date?: string) => {
    setTransactionDateSeed(date);
    setEditing(null);
    if (accounts.length === 0) {
      setOpenTransactionAfterAccount(true);
      setAccountDialogOpen(true);
      return;
    }
    setDialogOpen(true);
  }, [accounts.length]);

  const monthTransactions = useMemo(() => {
    return transactions.filter((transaction) => getDateKey(transaction.transactionDate, preferences.timezone).startsWith(month));
  }, [transactions, month, preferences.timezone]);
  const currentMonthTransactions = useMemo(() => {
    const key = monthKey(new Date(), preferences.timezone);
    return transactions.filter((transaction) => getDateKey(transaction.transactionDate, preferences.timezone).startsWith(key));
  }, [transactions, preferences.timezone]);

  const dayBuckets = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const transaction of monthTransactions) {
      const key = getDateKey(transaction.transactionDate, preferences.timezone);
      map.set(key, [...(map.get(key) ?? []), transaction]);
    }
    return map;
  }, [monthTransactions, preferences.timezone]);

  const selectedTransactions = dayBuckets.get(selectedDay) ?? [];
  const filteredTransactions = useMemo(() => transactions.filter((transaction) => {
    const query = search.trim().toLowerCase();
    const account = accounts.find((item) => item.id === transaction.accountId);
    const category = categories.find((item) => item.id === transaction.categoryId);
    const matchesSearch = !query || [transaction.merchant, transaction.description, transaction.notes, account?.name, category?.name]
      .some((part) => part?.toLowerCase().includes(query));
    return matchesSearch && (typeFilter === "ALL" || transaction.type === typeFilter) &&
      (accountFilter === "ALL" || transaction.accountId === accountFilter || transaction.destinationAccountId === accountFilter);
  }), [transactions, search, typeFilter, accountFilter, accounts, categories]);

  const monthSpend = currentMonthTransactions.filter((item) => item.type === "EXPENSE" && item.currency === preferences.baseCurrency).reduce((total, item) => total + Number(item.amount), 0);
  const monthIncome = currentMonthTransactions.filter((item) => item.type === "INCOME" && item.currency === preferences.baseCurrency).reduce((total, item) => total + Number(item.amount), 0);
  const calendarDays = useMemo(() => dayListForMonth(month, preferences.weekStartDay, preferences.timezone), [month, preferences.weekStartDay, preferences.timezone]);
  const monthDate = useMemo(() => new Date(dateAtTimeZoneNoon(`${month}-15`, preferences.timezone)), [month, preferences.timezone]);
  const weekLabels = weekDayLabels(preferences.weekStartDay, preferences.locale);

  const changeMonth = (offset: number) => {
    const [year = 1970, monthNumber = 1] = month.split("-").map(Number);
    const pivotDate = new Date(Date.UTC(year, monthNumber - 1 + offset, 15, 12));
    const next = monthKey(pivotDate, "UTC");
    setMonth(next);
    setSelectedDay(`${next}-01`);
  };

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
        description="See the small money moments adding up. Browse the list or explore activity across the calendar."
        action={<button className="buttonPrimary" type="button" onClick={() => openNewTransaction()}><Icon name="plus" size={16} /> Add transaction</button>}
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
              <div><p>Recorded activity</p><strong>{transactions.length}</strong><span>transactions tracked</span></div>
            </article>
          </section>

          <section className="transactionWorkspace panelShell">
            <div className="workspaceToolbar">
              <div className="viewTabs" role="tablist" aria-label="Transaction view">
                <button type="button" role="tab" aria-selected={view === "list"} className={view === "list" ? "viewTab viewTabActive" : "viewTab"} onClick={() => setView("list")}><Icon name="transactions" size={15} /> List</button>
                <button type="button" role="tab" aria-selected={view === "calendar"} className={view === "calendar" ? "viewTab viewTabActive" : "viewTab"} onClick={() => setView("calendar")}><Icon name="clock" size={15} /> Calendar</button>
              </div>
              {refreshing && <span className="refreshLabel"><span className="refreshDot" /> Updating</span>}
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {view === "list" ? (
                <motion.div key="list" role="tabpanel" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }}>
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
                      action={!transactions.length && <button className="buttonSecondary buttonSmall" type="button" onClick={() => openNewTransaction()}><Icon name="plus" size={14} /> Add first transaction</button>}
                    />
                  )}
                  {hasMoreTransactions && <div className="loadMoreWrap"><button className="buttonSecondary buttonSmall" type="button" disabled={loadingMoreTransactions} onClick={() => void loadMoreTransactions()}>{loadingMoreTransactions ? "Loading more…" : "Load older transactions"}</button></div>}
                </motion.div>
              ) : (
                <motion.div key="calendar" role="tabpanel" className="calendarLayout" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }}>
                  <section className="calendarPanel" aria-label="Transaction calendar">
                    <div className="calendarHeader">
                      <div><h2>{formatMonth(monthDate, preferences)}</h2><p>Select a date to see its activity.</p></div>
                      <div className="calendarNav">
                        <button type="button" aria-label="Previous month" onClick={() => changeMonth(-1)}><span aria-hidden="true">‹</span></button>
                        <button type="button" aria-label="Next month" onClick={() => changeMonth(1)}><span aria-hidden="true">›</span></button>
                      </div>
                    </div>
                    <div className="calendarWeekdays" aria-hidden="true">{weekLabels.map((label, index) => <span key={`${label}-${index}`}>{label}</span>)}</div>
                    <div className="calendarGrid">
                      {calendarDays.map(({ key, day, inMonth }, index) => {
                        const entries = dayBuckets.get(key) ?? [];
                        const income = entries.some((entry) => entry.type === "INCOME");
                        const expense = entries.some((entry) => entry.type === "EXPENSE");
                        const active = key === selectedDay;
                        const today = key === getDateKey(new Date(), preferences.timezone);
                        return (
                          <button
                            key={`${key}-${index}`}
                            className={`calendarDay ${!inMonth ? "calendarDayOutside" : ""} ${active ? "calendarDayActive" : ""} ${today ? "calendarDayToday" : ""}`}
                            type="button"
                            onClick={() => {
                              if (!inMonth) setMonth(key.slice(0, 7));
                              setSelectedDay(key);
                            }}
                            aria-pressed={active}
                            aria-label={`${formatKeyDate(key, preferences, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}${entries.length ? `, ${entries.length} transactions` : ", no transactions"}`}
                          >
                            <span>{day}</span>
                            {!!entries.length && <span className="calendarDayMarks" aria-hidden="true"><i className={income ? "markIncome" : ""} /><i className={expense ? "markExpense" : ""} /></span>}
                          </button>
                        );
                      })}
                    </div>
                    <div className="calendarLegend"><span><i className="markIncome" /> Income</span><span><i className="markExpense" /> Expense</span></div>
                  </section>

                  <aside className="selectedDayPanel">
                    <div className="selectedDayHeader">
                      <div><p className="pageEyebrow">DAY DETAILS</p><h2>{formatKeyDate(selectedDay, preferences, { weekday: "long", day: "numeric", month: "long" })}</h2></div>
                      <button className="buttonQuiet buttonSmall" type="button" onClick={() => openNewTransaction(selectedDay)}><Icon name="plus" size={14} /> Add</button>
                    </div>
                    {selectedTransactions.length ? (
                      <>
                        <div className="selectedDayCounts"><span>{selectedTransactions.length} {selectedTransactions.length === 1 ? "transaction" : "transactions"}</span><strong>{formatMoney(selectedTransactions.filter((item) => item.type === "EXPENSE" && item.currency === preferences.baseCurrency).reduce((sum, item) => sum + Number(item.amount), 0), preferences.baseCurrency, preferences.locale)} spent in {preferences.baseCurrency}</strong></div>
                        <div className="selectedDayList">{selectedTransactions.map((transaction) => <TransactionItem key={transaction.id} transaction={transaction} compact onEdit={(item) => { setEditing(item); setDialogOpen(true); }} onDelete={setDeleting} />)}</div>
                      </>
                    ) : (
                      <EmptyState title="A quiet day" description="There are no transactions on this date. Add activity if something happened." action={<button className="buttonSecondary buttonSmall" type="button" onClick={() => openNewTransaction(selectedDay)}><Icon name="plus" size={14} /> Add transaction</button>} />
                    )}
                    {hasMoreTransactions && <div className="loadMoreWrap"><button className="buttonSecondary buttonSmall" type="button" disabled={loadingMoreTransactions} onClick={() => void loadMoreTransactions()}>{loadingMoreTransactions ? "Loading more…" : "Load older transactions"}</button></div>}
                  </aside>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </>
      )}

      <TransactionModal
        open={dialogOpen}
        transaction={editing}
        initialDate={transactionDateSeed}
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
