"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Icon } from "../../components/app-icon";
import { AccountModal, TransactionModal } from "../../components/finance-forms";
import { useFinance, type TransactionInput, type TransactionType } from "../../components/finance-context";
import { formatDate, formatMoney, getDateKey, monthKey } from "../../components/finance-utils";
import { fetchCurrentUser } from "@/store/actions/user.actions";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ErrorState, LoadState } from "../../components/workspace-ui";
import styles from "./overview.module.css";

type WeeklySpend = { current: number[]; previous: number[] };

function changeText(current: number, previous: number, monthName: string) {
  if (!previous) return current ? `New activity vs ${monthName}` : `No activity vs ${monthName}`;
  const change = ((current - previous) / previous) * 100;
  const prefix = change > 0 ? "+" : "";
  return `${prefix}${change.toFixed(1)}% vs ${monthName}`;
}

function currencyCompact(value: number, currency: string, locale: string) {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);
  } catch {
    return formatMoney(value, currency, locale);
  }
}

export default function HomePage() {
  const dispatch = useAppDispatch();
  const { status, error: profileError } = useAppSelector((state) => state.user);
  const {
    transactions,
    accounts,
    categories,
    budgets,
    budgetProgress,
    preferences,
    loading,
    error,
    refresh,
    createTransaction,
    createAccount,
  } = useFinance();
  const [transactionDialogOpen, setTransactionDialogOpen] = useState(false);
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const [openTransactionAfterAccount, setOpenTransactionAfterAccount] = useState(false);
  const [transactionType, setTransactionType] = useState<TransactionType>("EXPENSE");
  const [moreOpen, setMoreOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const baseCurrency = preferences.baseCurrency;
  const currentMonthKey = monthKey(new Date(), preferences.timezone);
  const [year = 1970, monthNumber = 1] = currentMonthKey.split("-").map(Number);
  const previousMonthDate = new Date(Date.UTC(year, monthNumber - 2, 15, 12));
  const previousMonthKey = monthKey(previousMonthDate, "UTC");
  const previousMonthLabel = new Intl.DateTimeFormat(preferences.locale, {
    month: "short",
    timeZone: preferences.timezone,
  }).format(previousMonthDate);
  const currentMonthLabel = new Intl.DateTimeFormat(preferences.locale, {
    month: "long",
    year: "numeric",
    timeZone: preferences.timezone,
  }).format(new Date());
  const monthTransactions = useMemo(() => transactions.filter((transaction) =>
    getDateKey(transaction.transactionDate, preferences.timezone).startsWith(currentMonthKey) && transaction.currency === baseCurrency,
  ), [transactions, preferences.timezone, baseCurrency, currentMonthKey]);
  const previousTransactions = useMemo(() => transactions.filter((transaction) =>
    getDateKey(transaction.transactionDate, preferences.timezone).startsWith(previousMonthKey) && transaction.currency === baseCurrency,
  ), [transactions, preferences.timezone, baseCurrency, previousMonthKey]);
  const income = monthTransactions.filter((transaction) => transaction.type === "INCOME").reduce((sum, transaction) => sum + Number(transaction.amount), 0);
  const spent = monthTransactions.filter((transaction) => transaction.type === "EXPENSE").reduce((sum, transaction) => sum + Number(transaction.amount), 0);
  const previousIncome = previousTransactions.filter((transaction) => transaction.type === "INCOME").reduce((sum, transaction) => sum + Number(transaction.amount), 0);
  const previousSpent = previousTransactions.filter((transaction) => transaction.type === "EXPENSE").reduce((sum, transaction) => sum + Number(transaction.amount), 0);
  const baseCurrencyAccounts = accounts.filter((account) => account.currency === baseCurrency);
  const availableBalance = baseCurrencyAccounts.reduce((sum, account) => sum + Number(account.balance) * (account.isLiability ? -1 : 1), 0);
  const recentTransactions = transactions.slice(0, 4);

  const weeklySpend = useMemo<WeeklySpend>(() => {
    const current = [0, 0, 0, 0];
    const previous = [0, 0, 0, 0];
    const currentDays = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    const previousDays = new Date(Date.UTC(year, monthNumber - 1, 0)).getUTCDate();
    for (const transaction of transactions) {
      if (transaction.type !== "EXPENSE" || transaction.currency !== baseCurrency) continue;
      const dateKey = getDateKey(transaction.transactionDate, preferences.timezone);
      const transactionMonth = dateKey.slice(0, 7);
      const day = Number(dateKey.slice(8, 10));
      if (transactionMonth === currentMonthKey) {
        const bucket = Math.min(3, Math.floor(((day - 1) / currentDays) * 4));
        current[bucket] = (current[bucket] ?? 0) + Number(transaction.amount);
      } else if (transactionMonth === previousMonthKey) {
        const bucket = Math.min(3, Math.floor(((day - 1) / previousDays) * 4));
        previous[bucket] = (previous[bucket] ?? 0) + Number(transaction.amount);
      }
    }
    return { current, previous };
  }, [transactions, baseCurrency, preferences.timezone, currentMonthKey, previousMonthKey, year, monthNumber]);

  const monthlyBudgets = budgets.filter((budget) => budget.period === "MONTHLY" && budget.currency === baseCurrency);
  const budgetLimit = monthlyBudgets.reduce((sum, budget) => sum + Number(budget.amount), 0);
  const budgetSpent = monthlyBudgets.reduce((sum, budget) => sum + Number(budgetProgress[budget.id]?.spentAmount ?? 0), 0);
  const budgetRemaining = Math.max(0, budgetLimit - budgetSpent);
  const budgetRatio = budgetLimit > 0 ? Math.max(0, (budgetSpent / budgetLimit) * 100) : 0;
  const budgetPercent = Math.min(100, budgetRatio);
  const budgetExceeded = budgetRatio > 100;
  const chartMaximum = Math.max(1, ...weeklySpend.current, ...weeklySpend.previous);
  const comparisonPercent = previousSpent > 0 ? ((previousSpent - spent) / previousSpent) * 100 : null;
  const comparisonMessage = comparisonPercent === null
    ? "Add a little activity to start your comparison."
    : comparisonPercent > 0
      ? `${comparisonPercent.toFixed(1)}% less than last month`
      : comparisonPercent < 0
        ? `${Math.abs(comparisonPercent).toFixed(1)}% more than last month`
        : "About the same as last month";

  useEffect(() => {
    if (openTransactionAfterAccount && accounts.length) {
      setOpenTransactionAfterAccount(false);
      setTransactionDialogOpen(true);
    }
  }, [accounts.length, openTransactionAfterAccount]);

  useEffect(() => {
    if (!moreOpen) return;
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !moreMenuRef.current?.contains(event.target)) setMoreOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMoreOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [moreOpen]);

  function addTransaction(type: TransactionType = "EXPENSE") {
    setTransactionType(type);
    setMoreOpen(false);
    if (accounts.length === 0) {
      setOpenTransactionAfterAccount(true);
      setAccountDialogOpen(true);
    } else {
      setTransactionDialogOpen(true);
    }
  }

  async function saveTransaction(input: TransactionInput) {
    await createTransaction(input);
  }

  return (
    <motion.div className={styles.overview} initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: "easeOut" }}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>YOUR MONTH AT A GLANCE</p>
          <h1>Monthly overview</h1>
          <p className={styles.subtitle}>Here&apos;s where your money went in {currentMonthLabel.split(" ")[0]}.</p>
        </div>
        <div className={styles.monthBadge}><Icon name="calendar" size={14} /><span>{currentMonthLabel}</span></div>
      </header>

      {status === "loading" && <p className={styles.profileSync} role="status">Loading your profile…</p>}
      {status === "failed" && <div className={styles.profileError} role="alert"><span>{profileError || "Your profile could not be loaded."}</span><button type="button" onClick={() => void dispatch(fetchCurrentUser())}>Try again</button></div>}

      {loading ? <LoadState label="Putting your overview together…" /> : error ? <ErrorState message={error} onRetry={() => void refresh()} /> : (
        <>
          <section className={styles.summaryGrid} aria-label="Monthly totals">
            <motion.article className={`${styles.summaryCard} ${styles.balanceCard}`} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .2 }}>
              <div className={styles.summaryCardTop}><span>Available balance</span><span className={styles.summaryIcon}><Icon name="wallet" size={15} /></span></div>
              <strong>{baseCurrencyAccounts.length ? formatMoney(availableBalance, baseCurrency, preferences.locale) : "—"}</strong>
              <small>{baseCurrencyAccounts.length ? `Across ${baseCurrencyAccounts.length} ${baseCurrency} accounts` : "Add an account to see your balance"}</small>
            </motion.article>
            <motion.article className={styles.summaryCard} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .2, delay: .04 }}>
              <div className={styles.summaryCardTop}><span>Income</span><span className={`${styles.summaryIcon} ${styles.iconIncome}`}><Icon name="trend" size={15} /></span></div>
              <strong>{formatMoney(income, baseCurrency, preferences.locale)}</strong>
              <small className={income >= previousIncome ? styles.positive : styles.negative}>{changeText(income, previousIncome, previousMonthLabel)}</small>
            </motion.article>
            <motion.article className={styles.summaryCard} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .2, delay: .08 }}>
              <div className={styles.summaryCardTop}><span>Expenses</span><span className={`${styles.summaryIcon} ${styles.iconExpense}`}><Icon name="arrow-up-right" size={15} /></span></div>
              <strong>{formatMoney(spent, baseCurrency, preferences.locale)}</strong>
              <small className={spent <= previousSpent ? styles.positive : styles.negative}>{changeText(spent, previousSpent, previousMonthLabel)}</small>
            </motion.article>
          </section>

          <section className={styles.quickActions} aria-label="Quick actions">
            <button className={styles.actionPrimary} type="button" onClick={() => addTransaction("EXPENSE")}><Icon name="plus" size={15} /> Add expense</button>
            <button className={styles.actionSecondary} type="button" onClick={() => addTransaction("INCOME")}><Icon name="arrow-up-right" size={14} /> Add income</button>
            <div className={styles.moreWrap} ref={moreMenuRef}>
              <button className={styles.actionSecondary} type="button" aria-expanded={moreOpen} onClick={() => setMoreOpen((open) => !open)}><span className={styles.moreDots}>···</span> More</button>
              <AnimatePresence>
                {moreOpen && <motion.div className={styles.moreMenu} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: .14 }}>
                  <button type="button" onClick={() => addTransaction("TRANSFER")}><Icon name="arrow-right" size={14} /> Add transfer</button>
                  <Link href="/budgets" onClick={() => setMoreOpen(false)}><Icon name="budgets" size={14} /> Create a budget</Link>
                  <Link href="/analytics" onClick={() => setMoreOpen(false)}><Icon name="analytics" size={14} /> Explore analytics</Link>
                </motion.div>}
              </AnimatePresence>
            </div>
          </section>

          <section className={styles.insightsGrid}>
            <article className={`${styles.panel} ${styles.chartPanel}`}>
              <div className={styles.panelHeader}>
                <div><h2>Spending comparison</h2><p className={comparisonPercent !== null && comparisonPercent > 0 ? styles.positive : styles.muted}>{comparisonMessage}</p></div>
                <div className={styles.chartPeriod}>⌄ <span>By week</span></div>
              </div>
              <div className={styles.chartLegend}><span><i className={styles.legendCurrent} /> {currentMonthLabel.split(" ")[0]}</span><span><i className={styles.legendPrevious} /> {previousMonthLabel}</span></div>
              <div className={styles.chart} role="img" aria-label={`Weekly spending comparison for ${currentMonthLabel} and ${previousMonthLabel}`}>
                <div className={styles.chartYAxis}><span>{currencyCompact(chartMaximum, baseCurrency, preferences.locale)}</span><span>{currencyCompact(chartMaximum / 2, baseCurrency, preferences.locale)}</span><span>{currencyCompact(0, baseCurrency, preferences.locale)}</span></div>
                <div className={styles.chartPlot}>
                  <div className={styles.chartGridLines}><i /><i /><i /></div>
                  {weeklySpend.current.map((amount, index) => (
                    <div className={styles.chartWeek} key={index}>
                      <div className={styles.chartBars}>
                        <motion.span className={styles.barCurrent} initial={{ height: 0 }} animate={{ height: `${Math.max((amount / chartMaximum) * 100, amount ? 3 : 0)}%` }} transition={{ duration: .35, delay: index * .04 }} title={`${currentMonthLabel}: ${formatMoney(amount, baseCurrency, preferences.locale)}`} />
                        <motion.span className={styles.barPrevious} initial={{ height: 0 }} animate={{ height: `${Math.max(((weeklySpend.previous[index] ?? 0) / chartMaximum) * 100, weeklySpend.previous[index] ? 3 : 0)}%` }} transition={{ duration: .35, delay: index * .04 + .03 }} title={`${previousMonthLabel}: ${formatMoney(weeklySpend.previous[index] ?? 0, baseCurrency, preferences.locale)}`} />
                      </div>
                      <span className={styles.weekLabel}>Wk {index + 1}</span>
                    </div>
                  ))}
                </div>
              </div>
            </article>

            <article className={`${styles.panel} ${styles.budgetPanel}`}>
              <div className={styles.budgetHeader}><h2>Monthly budget</h2><Link href="/budgets">View budgets <Icon name="arrow-up-right" size={12} /></Link></div>
              {budgetLimit > 0 ? <>
                <strong className={styles.budgetRemaining}>{formatMoney(budgetRemaining, baseCurrency, preferences.locale)} <span>left</span></strong>
                <p className={styles.budgetTotals}>{formatMoney(budgetSpent, baseCurrency, preferences.locale)} spent of {formatMoney(budgetLimit, baseCurrency, preferences.locale)}</p>
                <div className={styles.budgetProgress} role="progressbar" aria-label="Monthly budget used" aria-valuenow={Math.round(budgetPercent)} aria-valuemin={0} aria-valuemax={100}><motion.span initial={{ scaleX: 0 }} animate={{ scaleX: budgetPercent / 100 }} transition={{ duration: .45, ease: "easeOut" }} /></div>
                <p className={styles.budgetPercent}>{Math.round(budgetPercent)}% of your monthly limit used</p>
                <p className={budgetExceeded ? styles.budgetOver : styles.budgetGood}><span>{budgetExceeded ? "!" : "✓"}</span>{budgetExceeded ? "You’ve gone over your monthly limit." : "You’re under your monthly limit."}</p>
              </> : <div className={styles.budgetEmpty}><p>Give this month a comfortable spending guide.</p><Link href="/budgets">Set a monthly budget <Icon name="arrow-right" size={13} /></Link></div>}
            </article>
          </section>

          <section className={`${styles.panel} ${styles.recentPanel}`}>
            <div className={styles.recentHeader}><h2>Recent transactions</h2><Link href="/transactions">View all <Icon name="arrow-up-right" size={12} /></Link></div>
            {recentTransactions.length ? (
              <div className={styles.tableScroll}>
                <table className={styles.transactionTable}>
                  <thead><tr><th>Transaction</th><th>Category</th><th>Date</th><th>Amount</th></tr></thead>
                  <tbody>{recentTransactions.map((transaction) => {
                    const category = categories.find((item) => item.id === transaction.categoryId);
                    const label = transaction.merchant || transaction.description || (transaction.type === "TRANSFER" ? "Transfer" : "Transaction");
                    const iconName = transaction.type === "INCOME" ? "arrow-up-right" : transaction.type === "TRANSFER" ? "arrow-right" : "wallet";
                    return <tr key={transaction.id}>
                      <td><span className={`${styles.transactionMark} ${transaction.type === "INCOME" ? styles.transactionMarkIncome : ""}`}><Icon name={iconName} size={13} /></span><strong>{label}</strong></td>
                      <td>{category?.name ?? (transaction.type === "INCOME" ? "Income" : transaction.type === "TRANSFER" ? "Transfer" : "Uncategorised")}</td>
                      <td>{formatDate(transaction.transactionDate, preferences)}</td>
                      <td className={transaction.type === "INCOME" ? styles.amountIncome : styles.amountExpense}>{transaction.type === "INCOME" ? "+" : transaction.type === "EXPENSE" ? "−" : ""}{formatMoney(transaction.amount, transaction.currency, preferences.locale)}</td>
                    </tr>;
                  })}</tbody>
                </table>
              </div>
            ) : <div className={styles.emptyRecent}><span><Icon name="transactions" size={17} /></span><strong>No transactions yet</strong><p>Add your first expense or income and it will appear here.</p></div>}
          </section>
        </>
      )}

      <TransactionModal open={transactionDialogOpen} initialType={transactionType} onClose={() => setTransactionDialogOpen(false)} onSave={saveTransaction} onAddAccount={() => { setOpenTransactionAfterAccount(true); setTransactionDialogOpen(false); setAccountDialogOpen(true); }} />
      <AccountModal open={accountDialogOpen} onClose={() => setAccountDialogOpen(false)} onSave={createAccount} />
    </motion.div>
  );
}
