"use client";

import { useCallback, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Icon } from "../../components/app-icon";
import { BudgetModal } from "../../components/finance-forms";
import { useFinance, type Budget, type BudgetInput } from "../../components/finance-context";
import { ConfirmModal } from "../../components/modal";
import { formatMoney } from "../../components/finance-utils";
import { EmptyState, ErrorState, LoadState, PageHeading } from "../../components/workspace-ui";

const periodLabels: Record<Budget["period"], string> = {
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  YEARLY: "Yearly",
  CUSTOM: "Custom period",
};

export default function BudgetsPage() {
  const { budgets, categories, budgetProgress, preferences, loading, error, refresh, createBudget, updateBudget, deleteBudget } = useFinance();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [deleting, setDeleting] = useState<Budget | null>(null);

  const currency = preferences.baseCurrency;
  const overview = useMemo(() => {
    const relevant = budgets.filter((budget) => budget.currency === currency);
    return {
      allocated: relevant.reduce((sum, budget) => sum + Number(budget.amount), 0),
      spent: relevant.reduce((sum, budget) => sum + Number(budgetProgress[budget.id]?.spentAmount ?? 0), 0),
      count: budgets.length,
    };
  }, [budgets, budgetProgress, currency]);

  const closeDialog = useCallback(() => setDialogOpen(false), []);

  async function saveBudget(input: BudgetInput) {
    if (editing) await updateBudget(editing.id, input);
    else await createBudget(input);
  }

  async function confirmDelete() {
    if (!deleting) return;
    await deleteBudget(deleting.id);
    setDeleting(null);
  }

  function startEdit(budget: Budget) {
    setEditing(budget);
    setDialogOpen(true);
  }

  function startCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  return (
    <motion.div initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: "easeOut" }}>
      <PageHeading
        title="Budgets"
        description="Make space for the things you care about. Set a steady limit and see how your spending is tracking."
        action={<button className="buttonPrimary" type="button" onClick={startCreate}><Icon name="plus" size={16} /> Create budget</button>}
      />

      {loading ? <LoadState label="Checking your budget plan…" /> : error ? <ErrorState message={error} onRetry={() => void refresh()} /> : (
        <>
          <section className="budgetOverviewGrid" aria-label="Budget summary">
            <article className="budgetOverviewCard panelShell">
              <span className="budgetOverviewIcon budgetIconLeaf"><Icon name="budgets" size={18} /></span>
              <div><p>Active plan total</p><strong>{formatMoney(overview.allocated, currency, preferences.locale)}</strong><span>{overview.count} active {overview.count === 1 ? "budget" : "budgets"} in {currency}</span></div>
            </article>
            <article className="budgetOverviewCard panelShell">
              <span className="budgetOverviewIcon budgetIconSand"><Icon name="transactions" size={18} /></span>
              <div><p>Tracked so far</p><strong>{formatMoney(overview.spent, currency, preferences.locale)}</strong><span>Across your active budgets</span></div>
            </article>
            <article className="budgetOverviewCard budgetTipCard panelShell">
              <span className="budgetOverviewIcon budgetIconMint"><Icon name="sparkle" size={18} /></span>
              <div><p>A gentle reminder</p><strong>{overview.allocated > 0 ? formatMoney(Math.max(overview.allocated - overview.spent, 0), currency, preferences.locale) : "Start with one goal"}</strong><span>{overview.allocated > 0 ? "left across your budget plan" : "A small plan can make a big difference."}</span></div>
            </article>
          </section>

          <section className="budgetSection">
            <div className="sectionHeader">
              <div><h2 className="sectionTitle">Your plan</h2><p className="sectionDescription">Budget progress updates as your transactions come in.</p></div>
              {budgets.length > 0 && <button className="buttonSecondary buttonSmall" type="button" onClick={startCreate}><Icon name="plus" size={14} /> Add budget</button>}
            </div>

            {budgets.length ? (
              <div className="budgetCardGrid">
                {budgets.map((budget, index) => {
                  const progress = budgetProgress[budget.id];
                  const used = progress?.percentageUsed ?? 0;
                  const safeProgress = Math.min(Math.max(used, 0), 100);
                  const category = categories.find((item) => item.id === budget.categoryId);
                  const status = progress?.isExceeded ? "Over limit" : used >= 80 ? "Close to limit" : "On track";
                  const statusClass = progress?.isExceeded ? "budgetStatusOver" : used >= 80 ? "budgetStatusNear" : "budgetStatusGood";
                  return (
                    <motion.article
                      key={budget.id}
                      className="budgetCard panelShell"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: Math.min(index * 0.04, 0.16) }}
                    >
                      <div className="budgetCardTop">
                        <span className="budgetCategoryMark"><Icon name={category?.icon === "food" ? "sparkle" : category?.type === "INCOME" ? "trend" : "wallet"} size={17} /></span>
                        <div className="budgetCardActions">
                          <button className="rowAction" type="button" onClick={() => startEdit(budget)} aria-label={`Edit ${budget.name}`} title="Edit"><Icon name="sparkle" size={15} /></button>
                          <button className="rowAction rowActionDanger" type="button" onClick={() => setDeleting(budget)} aria-label={`Delete ${budget.name}`} title="Delete"><span aria-hidden="true">×</span></button>
                        </div>
                      </div>
                      <div className="budgetNameRow"><div><h3>{budget.name}</h3><p>{category?.name ?? "All categories"} <span>·</span> {periodLabels[budget.period]}</p></div><span className={`budgetStatus ${statusClass}`}>{status}</span></div>
                      <div className="budgetAmountRow"><strong>{formatMoney(progress?.spentAmount ?? "0", budget.currency, preferences.locale)} <span>spent</span></strong><span>of {formatMoney(budget.amount, budget.currency, preferences.locale)}</span></div>
                      <div className="budgetProgressTrack" role="progressbar" aria-label={`${budget.name} progress`} aria-valuenow={Math.round(safeProgress)} aria-valuemin={0} aria-valuemax={100}>
                        <motion.span className={progress?.isExceeded ? "budgetProgressFill progressOver" : "budgetProgressFill"} initial={{ scaleX: 0 }} animate={{ scaleX: safeProgress / 100 }} transition={{ duration: 0.5, ease: "easeOut" }} />
                      </div>
                      <div className="budgetFootnote"><span>{Math.round(used)}% used</span><span>{formatMoney(progress?.remainingAmount ?? budget.amount, budget.currency, preferences.locale)} remaining</span></div>
                    </motion.article>
                  );
                })}
              </div>
            ) : (
              <div className="panelShell budgetEmptyPanel">
                <EmptyState
                  icon="budgets"
                  title="No budgets yet"
                  description="Choose one spending category and give it a comfortable limit. You can adjust the plan whenever life changes."
                  action={<button className="buttonPrimary buttonSmall" type="button" onClick={startCreate}><Icon name="plus" size={14} /> Create your first budget</button>}
                />
              </div>
            )}
          </section>

          <section className="budgetGuide panelShell">
            <span className="budgetGuideIcon"><Icon name="sparkle" size={18} /></span>
            <div><h2>Budgets are a guide, not a scorecard.</h2><p>Give yourself a little room to adjust. A thoughtful plan is the one you can live with.</p></div>
          </section>
        </>
      )}

      <BudgetModal open={dialogOpen} budget={editing} onClose={closeDialog} onSave={saveBudget} />
      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete this budget?"
        description={`“${deleting?.name ?? "This budget"}” and its progress will be removed. Your transaction history will stay as it is.`}
        confirmText="Delete budget"
        destructive
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </motion.div>
  );
}
