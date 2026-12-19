"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Icon } from "./app-icon";
import { useFinance, type Transaction } from "./finance-context";
import { dateAtTimeZoneNoon, formatKeyDate, formatMoney, formatMonth, getDateKey, monthKey } from "./finance-utils";
import { EmptyState, TransactionItem } from "./workspace-ui";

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
    return { key, day: Number(key.slice(-2)), inMonth: day >= 1 && day <= daysInMonth };
  });
}

function weekDayLabels(startDay: number, locale: string) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(2024, 0, 7 + ((startDay + index) % 7), 12);
    return new Intl.DateTimeFormat(locale || "en-IN", { weekday: "short" }).format(date);
  });
}

export function TransactionCalendar({
  transactions,
  onAdd,
  onEdit,
  onDelete,
}: {
  transactions: Transaction[];
  onAdd: (date: string) => void;
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}) {
  const { preferences, hasMoreTransactions, loadingMoreTransactions, loadMoreTransactions } = useFinance();
  const [month, setMonth] = useState(() => monthKey(new Date(), preferences.timezone));
  const [selectedDay, setSelectedDay] = useState(() => getDateKey(new Date(), preferences.timezone));

  useEffect(() => {
    setMonth(monthKey(new Date(), preferences.timezone));
    setSelectedDay(getDateKey(new Date(), preferences.timezone));
  }, [preferences.timezone]);

  const monthTransactions = useMemo(
    () => transactions.filter((transaction) => getDateKey(transaction.transactionDate, preferences.timezone).startsWith(month)),
    [transactions, month, preferences.timezone],
  );
  const dayBuckets = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const transaction of monthTransactions) {
      const key = getDateKey(transaction.transactionDate, preferences.timezone);
      map.set(key, [...(map.get(key) ?? []), transaction]);
    }
    return map;
  }, [monthTransactions, preferences.timezone]);
  const selectedTransactions = dayBuckets.get(selectedDay) ?? [];
  const days = useMemo(
    () => dayListForMonth(month, preferences.weekStartDay, preferences.timezone),
    [month, preferences.weekStartDay, preferences.timezone],
  );
  const monthDate = useMemo(() => new Date(dateAtTimeZoneNoon(`${month}-15`, preferences.timezone)), [month, preferences.timezone]);
  const weekdayLabels = weekDayLabels(preferences.weekStartDay, preferences.locale);

  function changeMonth(offset: number) {
    const [year = 1970, monthNumber = 1] = month.split("-").map(Number);
    const pivotDate = new Date(Date.UTC(year, monthNumber - 1 + offset, 15, 12));
    const nextMonth = monthKey(pivotDate, "UTC");
    setMonth(nextMonth);
    setSelectedDay(`${nextMonth}-01`);
  }

  return (
    <motion.div className="calendarLayout" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
      <section className="calendarPanel" aria-label="Transaction calendar">
        <div className="calendarHeader">
          <div><h2>{formatMonth(monthDate, preferences)}</h2><p>Select a date to see its activity.</p></div>
          <div className="calendarNav">
            <button type="button" aria-label="Previous month" onClick={() => changeMonth(-1)}><span aria-hidden="true">‹</span></button>
            <button type="button" aria-label="Next month" onClick={() => changeMonth(1)}><span aria-hidden="true">›</span></button>
          </div>
        </div>
        <div className="calendarWeekdays" aria-hidden="true">{weekdayLabels.map((label, index) => <span key={`${label}-${index}`}>{label}</span>)}</div>
        <div className="calendarGrid">
          {days.map(({ key, day, inMonth }, index) => {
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
          <button className="buttonQuiet buttonSmall" type="button" onClick={() => onAdd(selectedDay)}><Icon name="plus" size={14} /> Add</button>
        </div>
        {selectedTransactions.length ? (
          <>
            <div className="selectedDayCounts">
              <span>{selectedTransactions.length} {selectedTransactions.length === 1 ? "transaction" : "transactions"}</span>
              <strong>{formatMoney(selectedTransactions.filter((item) => item.type === "EXPENSE" && item.currency === preferences.baseCurrency).reduce((sum, item) => sum + Number(item.amount), 0), preferences.baseCurrency, preferences.locale)} spent in {preferences.baseCurrency}</strong>
            </div>
            <div className="selectedDayList">{selectedTransactions.map((transaction) => <TransactionItem key={transaction.id} transaction={transaction} compact onEdit={onEdit} onDelete={onDelete} />)}</div>
          </>
        ) : (
          <EmptyState title="A quiet day" description="There are no transactions on this date. Add activity if something happened." action={<button className="buttonSecondary buttonSmall" type="button" onClick={() => onAdd(selectedDay)}><Icon name="plus" size={14} /> Add transaction</button>} />
        )}
        {hasMoreTransactions && <div className="loadMoreWrap"><button className="buttonSecondary buttonSmall" type="button" disabled={loadingMoreTransactions} onClick={() => void loadMoreTransactions()}>{loadingMoreTransactions ? "Loading more…" : "Load older transactions"}</button></div>}
      </aside>
    </motion.div>
  );
}
