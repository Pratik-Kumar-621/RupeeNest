"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { AccountModal, TransactionModal } from "../../components/finance-forms";
import {
  useFinance,
  type Transaction,
  type TransactionInput,
} from "../../components/finance-context";
import { TransactionCalendar } from "../../components/transaction-calendar";
import { TransactionViewTabs } from "../../components/transaction-view-tabs";
import { ConfirmModal } from "../../components/modal";
import {
  ErrorState,
  LoadState,
  PageHeading,
} from "../../components/workspace-ui";

export default function TransactionCalendarPage() {
  const {
    transactions,
    accounts,
    loading,
    error,
    refresh,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    createAccount,
  } = useFinance();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const [openTransactionAfterAccount, setOpenTransactionAfterAccount] =
    useState(false);
  const [transactionDateSeed, setTransactionDateSeed] = useState<
    string | undefined
  >();
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);

  useEffect(() => {
    if (openTransactionAfterAccount && accounts.length) {
      setOpenTransactionAfterAccount(false);
      setEditing(null);
      setDialogOpen(true);
    }
  }, [accounts.length, openTransactionAfterAccount]);

  const openNewTransaction = useCallback(
    (date: string) => {
      setTransactionDateSeed(date);
      setEditing(null);
      if (accounts.length === 0) {
        setOpenTransactionAfterAccount(true);
        setAccountDialogOpen(true);
        return;
      }
      setDialogOpen(true);
    },
    [accounts.length],
  );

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
    <motion.div
      initial={{ opacity: 0, y: 7 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
    >
      <PageHeading
        title="Transaction calendar"
        description="Choose a date to see what came in, what went out, and the details behind it."
      />

      {loading ? (
        <LoadState label="Gathering your calendar…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void refresh()} />
      ) : (
        <section className="transactionWorkspace panelShell">
          <div className="workspaceToolbar">
            <TransactionViewTabs active="calendar" />
          </div>
          <TransactionCalendar
            transactions={transactions}
            onAdd={openNewTransaction}
            onEdit={(transaction) => {
              setEditing(transaction);
              setDialogOpen(true);
            }}
            onDelete={setDeleting}
          />
        </section>
      )}

      <TransactionModal
        open={dialogOpen}
        transaction={editing}
        initialDate={transactionDateSeed}
        onClose={closeTransaction}
        onSave={saveTransaction}
        onAddAccount={() => {
          setOpenTransactionAfterAccount(true);
          setDialogOpen(false);
          setAccountDialogOpen(true);
        }}
      />
      <AccountModal
        open={accountDialogOpen}
        onClose={closeAccount}
        onSave={createAccount}
      />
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
