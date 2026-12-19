"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { useAuth } from "../../components/auth-provider";
import { Icon } from "../../components/app-icon";
import { AccountModal, TransactionModal } from "../../components/finance-forms";
import { useFinance, type TransactionInput } from "../../components/finance-context";
import { formatMoney, getDateKey, monthKey } from "../../components/finance-utils";
import { fetchCurrentUser } from "@/store/actions/user.actions";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { EmptyState, ErrorState, LoadState, TransactionItem } from "../../components/workspace-ui";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function HomePage() {
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const { profile, status, error: profileError } = useAppSelector((state) => state.user);
  const {
    transactions,
    accounts,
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
  const firstName = (profile?.displayName || user?.displayName)?.trim().split(/\s+/)[0] || "there";
  const currentMonthKey = monthKey(new Date(), preferences.timezone);
  const monthTransactions = useMemo(() => transactions.filter((transaction) =>
    getDateKey(transaction.transactionDate, preferences.timezone).startsWith(currentMonthKey) && transaction.currency === preferences.baseCurrency,
  ), [transactions, preferences.timezone, preferences.baseCurrency, currentMonthKey]);
  const income = monthTransactions.filter((transaction) => transaction.type === "INCOME").reduce((sum, transaction) => sum + Number(transaction.amount), 0);
  const spent = monthTransactions.filter((transaction) => transaction.type === "EXPENSE").reduce((sum, transaction) => sum + Number(transaction.amount), 0);
  const baseCurrencyAccounts = accounts.filter((account) => account.currency === preferences.baseCurrency);
  const netWorth = baseCurrencyAccounts.reduce((sum, account) => sum + Number(account.balance) * (account.isLiability ? -1 : 1), 0);
  const recentTransactions = transactions.slice(0, 5);

  useEffect(() => {
    if (openTransactionAfterAccount && accounts.length) {
      setOpenTransactionAfterAccount(false);
      setTransactionDialogOpen(true);
    }
  }, [accounts.length, openTransactionAfterAccount]);

  function addTransaction() {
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
    <motion.div initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: "easeOut" }}>
      <section className="homeWelcomeRow">
        <div><p className="pageEyebrow">YOUR MONEY SPACE</p><h1>{greeting()}, {firstName}.</h1><p>Small steps add up. Here&apos;s a calmer view of your money today.</p></div>
        <button className="buttonPrimary" type="button" onClick={addTransaction}><Icon name="plus" size={16} /> Add transaction</button>
      </section>

      {status === "loading" && <p className="profileSync" role="status">Loading your profile from RupeeNest…</p>}
      {status === "failed" && <div className="profileError" role="alert"><span>{profileError || "Your profile could not be loaded."}</span><button type="button" onClick={() => void dispatch(fetchCurrentUser())}>Try again</button></div>}

      {loading ? <LoadState label="Putting your overview together…" /> : error ? <ErrorState message={error} onRetry={() => void refresh()} /> : (
        <>
          <section className="homeMetricGrid" aria-label="Money overview">
            <motion.article className="homeMetricCard balanceMetric panelShell" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .2 }}>
              <div className="homeMetricTop"><span>Total balance</span><span className="homeMetricIcon"><Icon name="wallet" size={17} /></span></div>
              <strong>{baseCurrencyAccounts.length ? formatMoney(netWorth, preferences.baseCurrency, preferences.locale) : "—"}</strong><small>{accounts.length ? `${baseCurrencyAccounts.length} ${preferences.baseCurrency} accounts · ${accounts.length} total` : "Add an account to see your total"}</small>
            </motion.article>
            <motion.article className="homeMetricCard panelShell" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .2, delay: .04 }}>
              <div className="homeMetricTop"><span>Income this month</span><span className="homeMetricIcon homeMetricIncome"><Icon name="trend" size={17} /></span></div>
              <strong>{formatMoney(income, preferences.baseCurrency, preferences.locale)}</strong><small>Money coming in</small>
            </motion.article>
            <motion.article className="homeMetricCard panelShell" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .2, delay: .08 }}>
              <div className="homeMetricTop"><span>Spent this month</span><span className="homeMetricIcon homeMetricSpend"><Icon name="transactions" size={17} /></span></div>
              <strong>{formatMoney(spent, preferences.baseCurrency, preferences.locale)}</strong><small>A little more awareness, every day</small>
            </motion.article>
          </section>

          <section className="homeContentGrid">
            <article className="homePanel panelShell">
              <div className="sectionHeader"><div><h2 className="sectionTitle">Recent activity</h2><p className="sectionDescription">A quick look at your latest money movements.</p></div><Link className="smallTextLink" href="/transactions">View all <Icon name="arrow-up-right" size={13} /></Link></div>
              {recentTransactions.length ? <div>{recentTransactions.map((transaction) => <TransactionItem key={transaction.id} transaction={transaction} compact />)}</div> : <EmptyState title="A fresh start" description="Once you add your first transaction, it will show up here." action={<button className="buttonSecondary buttonSmall" type="button" onClick={addTransaction}><Icon name="plus" size={14} /> Add activity</button>} />}
            </article>

            <article className="homePanel homeToolkit panelShell">
              <div className="sectionHeader"><div><h2 className="sectionTitle">Your money toolkit</h2><p className="sectionDescription">A few thoughtful ways to get started.</p></div><span className="toolkitSparkle"><Icon name="sparkle" size={17} /></span></div>
              <div className="toolkitRows">
                <button className="toolkitRow" type="button" onClick={addTransaction}><span className="toolkitIcon"><Icon name="plus" size={16} /></span><span><strong>Track a transaction</strong><small>Start with one small step</small></span><Icon className="toolkitArrow" name="arrow-up-right" size={15} /></button>
                <Link className="toolkitRow" href="/budgets"><span className="toolkitIcon"><Icon name="budgets" size={16} /></span><span><strong>Set a monthly budget</strong><small>Give your goals a little structure</small></span><Icon className="toolkitArrow" name="arrow-up-right" size={15} /></Link>
                <Link className="toolkitRow" href="/analytics"><span className="toolkitIcon"><Icon name="analytics" size={16} /></span><span><strong>Find your patterns</strong><small>See the story in your spending</small></span><Icon className="toolkitArrow" name="arrow-up-right" size={15} /></Link>
              </div>
              <div className="toolkitHint"><Icon name="shield" size={14} /> Your account is protected with Google sign-in.</div>
            </article>
          </section>

          <section className="homeBottomGrid">
            <article className="homePanel panelShell">
              <div className="sectionHeader"><div><h2 className="sectionTitle">Budget check-in</h2><p className="sectionDescription">Keep your goals in view without the pressure.</p></div><Link className="smallTextLink" href="/budgets">All budgets <Icon name="arrow-up-right" size={13} /></Link></div>
              {budgets.length ? <div className="homeBudgetList">{budgets.slice(0, 3).map((budget) => {
                const progress = budgetProgress[budget.id];
                const percent = Math.max(0, Math.min(100, progress?.percentageUsed ?? 0));
                return <div className="homeBudgetRow" key={budget.id}><div className="homeBudgetTop"><strong>{budget.name}</strong><span>{Math.round(progress?.percentageUsed ?? 0)}%</span></div><div className="homeBudgetTrack"><motion.span initial={{ scaleX: 0 }} animate={{ scaleX: percent / 100 }} transition={{ duration: .45 }} /></div><small>{formatMoney(progress?.spentAmount ?? 0, budget.currency, preferences.locale)} of {formatMoney(budget.amount, budget.currency, preferences.locale)}</small></div>;
              })}</div> : <EmptyState icon="budgets" title="No budgets to check in on" description="Make a small plan for the categories that matter to you." action={<Link className="buttonSecondary buttonSmall" href="/budgets">Explore budgets</Link>} />}
            </article>
            <article className="homeAccountCard panelShell">
              <span className="homeAccountMark"><Icon name="wallet" size={17} /></span>
              <p className="pageEyebrow">YOUR ACCOUNTS</p>
              <strong>{accounts.length} connected</strong>
              <span>{accounts.length ? `Balances in ${accounts.map((account) => account.currency).filter((value, index, items) => items.indexOf(value) === index).join(", ")}` : "Add an account to begin tracking"}</span>
              <Link className="smallTextLink" href="/profile">Manage accounts <Icon name="arrow-up-right" size={13} /></Link>
            </article>
          </section>
        </>
      )}

      <TransactionModal open={transactionDialogOpen} onClose={() => setTransactionDialogOpen(false)} onSave={saveTransaction} onAddAccount={() => { setOpenTransactionAfterAccount(true); setTransactionDialogOpen(false); setAccountDialogOpen(true); }} />
      <AccountModal open={accountDialogOpen} onClose={() => setAccountDialogOpen(false)} onSave={createAccount} />
    </motion.div>
  );
}
