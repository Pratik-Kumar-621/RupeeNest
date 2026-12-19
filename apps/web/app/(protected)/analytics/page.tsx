"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Icon } from "../../components/app-icon";
import { useFinance } from "../../components/finance-context";
import { formatMoney, formatMonth, getDateKey, monthKey } from "../../components/finance-utils";
import { EmptyState, ErrorState, LoadState, PageHeading, TransactionItem } from "../../components/workspace-ui";

type MonthTotal = { key: string; date: Date; income: number; expense: number };
const categoryPalette = ["#7e9c68", "#c2d99b", "#d2aa79", "#86a7a1", "#c5b1d8", "#e49a81", "#8aa5cc"];

export default function AnalyticsPage() {
  const { transactions, categories, preferences, loading, error, refresh } = useFinance();
  const [range, setRange] = useState(6);
  const baseCurrency = preferences.baseCurrency;

  const months = useMemo<MonthTotal[]>(() => {
    const [currentYear = 1970, currentMonthNumber = 1] = monthKey(new Date(), preferences.timezone).split("-").map(Number);
    return Array.from({ length: range }, (_, index) => {
      const date = new Date(Date.UTC(currentYear, currentMonthNumber - range + index, 15, 12));
      const key = monthKey(date, "UTC");
      const items = transactions.filter((transaction) => getDateKey(transaction.transactionDate, preferences.timezone).startsWith(key) && transaction.currency === baseCurrency);
      return {
        key,
        date,
        income: items.filter((transaction) => transaction.type === "INCOME").reduce((sum, transaction) => sum + Number(transaction.amount), 0),
        expense: items.filter((transaction) => transaction.type === "EXPENSE").reduce((sum, transaction) => sum + Number(transaction.amount), 0),
      };
    });
  }, [transactions, range, preferences.timezone, baseCurrency]);

  const currentMonth = months[months.length - 1];
  const categorySpending = useMemo(() => {
    const currentKey = monthKey(new Date(), preferences.timezone);
    const [year = 1970, monthNumber = 1] = currentKey.split("-").map(Number);
    const previousKey = monthKey(new Date(Date.UTC(year, monthNumber - 2, 15, 12)), "UTC");
    const sums = new Map<string, number>();
    const priorSums = new Map<string, number>();
    for (const transaction of transactions) {
      if (transaction.type !== "EXPENSE" || transaction.currency !== baseCurrency) continue;
      const key = getDateKey(transaction.transactionDate, preferences.timezone).slice(0, 7);
      const categoryId = transaction.categoryId ?? "uncategorised";
      if (key === currentKey) sums.set(categoryId, (sums.get(categoryId) ?? 0) + Number(transaction.amount));
      if (key === previousKey) priorSums.set(categoryId, (priorSums.get(categoryId) ?? 0) + Number(transaction.amount));
    }
    return [...sums.entries()]
      .map(([categoryId, amount]) => ({
        id: categoryId,
        name: categories.find((category) => category.id === categoryId)?.name ?? (categoryId === "uncategorised" ? "Uncategorised" : "Other"),
        amount,
        previousAmount: priorSums.get(categoryId) ?? 0,
      }))
      .sort((first, second) => second.amount - first.amount);
  }, [transactions, categories, preferences.timezone, baseCurrency]);

  const totals = useMemo(() => ({
    income: months.reduce((sum, month) => sum + month.income, 0),
    expense: months.reduce((sum, month) => sum + month.expense, 0),
    currentIncome: currentMonth?.income ?? 0,
    currentExpense: currentMonth?.expense ?? 0,
  }), [months, currentMonth]);
  const savings = totals.currentIncome - totals.currentExpense;
  const savingsRate = totals.currentIncome > 0 ? Math.max(0, Math.round((savings / totals.currentIncome) * 100)) : 0;
  const maximum = Math.max(1, ...months.map((month) => Math.max(month.income, month.expense)));
  const totalCategorySpending = categorySpending.reduce((sum, category) => sum + category.amount, 0);
  const donutGradient = useMemo(() => {
    if (!totalCategorySpending) return "conic-gradient(#edf1e9 0deg 360deg)";
    let cursor = 0;
    const segments = categorySpending.slice(0, 6).map((category, index) => {
      const next = cursor + (category.amount / totalCategorySpending) * 360;
      const segment = `${categoryPalette[index % categoryPalette.length]} ${cursor}deg ${next}deg`;
      cursor = next;
      return segment;
    });
    if (cursor < 360) segments.push(`#eef2eb ${cursor}deg 360deg`);
    return `conic-gradient(${segments.join(",")})`;
  }, [categorySpending, totalCategorySpending]);

  const leadingCategory = categorySpending[0];
  const recentTransactions = transactions.slice(0, 4);

  return (
    <motion.div initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: "easeOut" }}>
      <PageHeading
        title="Analytics"
        description="Step back and see the patterns in your money. Start with this month, then explore the longer story."
        action={<div className="rangeControl" role="group" aria-label="Chart date range">{[3, 6, 12].map((value) => <button key={value} type="button" aria-pressed={range === value} className={range === value ? "rangeButton rangeButtonActive" : "rangeButton"} onClick={() => setRange(value)}>{value} mo</button>)}</div>}
      />

      {loading ? <LoadState label="Finding the story in your transactions…" /> : error ? <ErrorState message={error} onRetry={() => void refresh()} /> : transactions.length === 0 ? (
        <div className="panelShell analyticsEmptyPanel"><EmptyState icon="analytics" title="Your money patterns will show up here" description="Add a few transactions and this page will begin to reveal the rhythms in your income and spending." action={<Link className="buttonPrimary buttonSmall" href="/transactions"><Icon name="plus" size={14} /> Add a transaction</Link>} /></div>
      ) : (
        <>
          <section className="analyticsSummaryGrid" aria-label="Current month summary">
            <article className="analyticsSummaryCard panelShell"><div className="analyticsSummaryTop"><span>Income this month</span><span className="analyticsSummaryMark markPositive"><Icon name="trend" size={16} /></span></div><strong>{formatMoney(totals.currentIncome, baseCurrency, preferences.locale)}</strong><small>{formatMonth(currentMonth?.date ?? new Date(), preferences)}</small></article>
            <article className="analyticsSummaryCard panelShell"><div className="analyticsSummaryTop"><span>Spent this month</span><span className="analyticsSummaryMark markNeutral"><Icon name="transactions" size={16} /></span></div><strong>{formatMoney(totals.currentExpense, baseCurrency, preferences.locale)}</strong><small>{formatMonth(currentMonth?.date ?? new Date(), preferences)}</small></article>
            <article className="analyticsSummaryCard analyticsSavingsCard panelShell"><div className="analyticsSummaryTop"><span>Saved this month</span><span className="analyticsSummaryMark markPositive"><Icon name="wallet" size={16} /></span></div><strong>{formatMoney(savings, baseCurrency, preferences.locale)}</strong><small>{savingsRate}% of this month&apos;s income</small></article>
          </section>

          <section className="analyticsMainGrid">
            <article className="analyticsPanel panelShell">
              <div className="sectionHeader"><div><h2 className="sectionTitle">Income &amp; spending</h2><p className="sectionDescription">A monthly comparison for the last {range} months.</p></div><div className="chartLegend"><span><i className="legendIncome" /> Income</span><span><i className="legendExpense" /> Spending</span></div></div>
              <div className="monthChart" role="img" aria-label={`Income and spending over the last ${range} months`}>
                <div className="chartYAxis"><span>{formatMoney(maximum, baseCurrency, preferences.locale)}</span><span>{formatMoney(maximum / 2, baseCurrency, preferences.locale)}</span><span>0</span></div>
                <div className="chartColumns">
                  {months.map((month, index) => (
                    <div className="monthColumn" key={month.key}>
                      <div className="monthBarTrack">
                        <motion.span className="monthBar monthBarIncome" initial={{ height: 0 }} animate={{ height: `${Math.max((month.income / maximum) * 100, month.income ? 3 : 0)}%` }} transition={{ duration: .45, delay: index * .035, ease: "easeOut" }} title={`Income ${formatMoney(month.income, baseCurrency, preferences.locale)}`} />
                        <motion.span className="monthBar monthBarExpense" initial={{ height: 0 }} animate={{ height: `${Math.max((month.expense / maximum) * 100, month.expense ? 3 : 0)}%` }} transition={{ duration: .45, delay: index * .035 + .04, ease: "easeOut" }} title={`Spending ${formatMoney(month.expense, baseCurrency, preferences.locale)}`} />
                      </div>
                      <span className="monthColumnLabel">{new Intl.DateTimeFormat(preferences.locale || "en-IN", { month: "short", timeZone: preferences.timezone }).format(month.date)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="chartFooter"><span>{formatMoney(totals.income, baseCurrency, preferences.locale)} income</span><span>{formatMoney(totals.expense, baseCurrency, preferences.locale)} spent</span></div>
            </article>

            <article className="categoryBreakdownPanel panelShell">
              <div className="sectionHeader"><div><h2 className="sectionTitle">Where it goes</h2><p className="sectionDescription">Spending by category this month.</p></div></div>
              {totalCategorySpending ? (
                <>
                  <div className="categoryDonutWrap">
                    <div className="categoryDonut" style={{ background: donutGradient }}><div><strong>{formatMoney(totalCategorySpending, baseCurrency, preferences.locale)}</strong><span>spent</span></div></div>
                  </div>
                  <div className="categorySpendList">
                    {categorySpending.slice(0, 6).map((category, index) => (
                      <div className="categorySpendRow" key={category.id}>
                        <i style={{ background: categoryPalette[index % categoryPalette.length] }} />
                        <span>{category.name}</span>
                        <strong>{formatMoney(category.amount, baseCurrency, preferences.locale)}</strong>
                        <small>{Math.round((category.amount / totalCategorySpending) * 100)}%</small>
                      </div>
                    ))}
                  </div>
                </>
              ) : <EmptyState icon="analytics" title="No spending yet" description="Expense categories will appear here as you track activity." />}
            </article>
          </section>

          <section className="analyticsLowerGrid">
            <article className="insightPanel panelShell">
              <span className="insightSparkle"><Icon name="sparkle" size={18} /></span>
              <p className="pageEyebrow">A SMALL INSIGHT</p>
              {leadingCategory ? <><h2>{leadingCategory.name} is your top spending category this month.</h2><p>You&apos;ve recorded {formatMoney(leadingCategory.amount, baseCurrency, preferences.locale)} here so far. A quick review can help you decide if it still feels right.</p></> : <><h2>You&apos;re building a helpful picture.</h2><p>Once spending is recorded, we&apos;ll call out the categories shaping your month.</p></>}
              <Link href="/transactions">Explore transactions <Icon name="arrow-up-right" size={14} /></Link>
            </article>
            <article className="recentAnalyticsPanel panelShell">
              <div className="sectionHeader"><div><h2 className="sectionTitle">Recent activity</h2><p className="sectionDescription">The latest entries used in your view.</p></div><Link className="smallTextLink" href="/transactions">See all</Link></div>
              {recentTransactions.length ? <div>{recentTransactions.map((transaction) => <TransactionItem key={transaction.id} transaction={transaction} compact />)}</div> : <EmptyState title="No recent entries" description="Your transaction history is ready when you are." />}
            </article>
          </section>
          <p className="analyticsCurrencyNote">Charts include transactions recorded in your base currency ({baseCurrency}).</p>
        </>
      )}
    </motion.div>
  );
}
