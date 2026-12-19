"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { AccountModal, CategoryModal } from "../../components/finance-forms";
import { Icon } from "../../components/app-icon";
import { useFinance, type Account, type UserPreference } from "../../components/finance-context";
import { useAuth } from "../../components/auth-provider";
import { ConfirmModal, Modal } from "../../components/modal";
import { formatMoney } from "../../components/finance-utils";
import { fetchCurrentUser } from "@/store/actions/user.actions";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { EmptyState, ErrorState, LoadState, PageHeading } from "../../components/workspace-ui";
import formStyles from "../../components/modal.module.css";

const accountTypeNames: Record<Account["type"], string> = {
  CASH: "Cash",
  BANK: "Bank account",
  UPI: "UPI",
  CREDIT_CARD: "Credit card",
  WALLET: "Wallet",
  OTHER: "Other",
};

const currencyNames = ["INR", "USD", "EUR", "GBP", "AED", "CAD", "AUD", "SGD"];

function displayInitials(value: string) {
  return value.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "R";
}

function ProfileEditModal({
  open,
  initialName,
  initialPhone,
  onClose,
  onSave,
}: {
  open: boolean;
  initialName: string;
  initialPhone: string;
  onClose: () => void;
  onSave: (input: { displayName: string; phoneNumber: string | null }) => Promise<void>;
}) {
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(initialName);
    setPhone(initialPhone);
    setFormError(null);
  }, [open, initialName, initialPhone]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    try {
      await onSave({ displayName: name.trim(), phoneNumber: phone.trim() || null });
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Your profile could not be updated.");
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Edit your profile" description="Keep the details on your RupeeNest account up to date." size="medium">
      <form onSubmit={(event) => void submit(event)}>
        <div className={formStyles.formBody}>
          <div className={formStyles.formGrid}>
            <div className={`${formStyles.field} ${formStyles.fullField}`}><label htmlFor="profile-name">Name</label><input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required /></div>
            <div className={`${formStyles.field} ${formStyles.fullField}`}><label htmlFor="profile-phone">Phone number <span className="optionalLabel">Optional</span></label><input id="profile-phone" type="tel" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+919876543210" /><span className={formStyles.hint}>Include your country code without spaces, for example +91.</span></div>
          </div>
          {formError && <p className="formError" role="alert">{formError}</p>}
        </div>
        <div className={formStyles.footer}><button className={formStyles.secondaryButton} type="button" onClick={onClose}>Cancel</button><button className={formStyles.primaryButton} type="submit">Save profile</button></div>
      </form>
    </Modal>
  );
}

function PreferencesModal({
  open,
  current,
  onClose,
  onSave,
}: {
  open: boolean;
  current: UserPreference;
  onClose: () => void;
  onSave: (input: Partial<UserPreference>) => Promise<void>;
}) {
  const [value, setValue] = useState(current);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setValue(current);
    setFormError(null);
  }, [open, current]);

  function set<K extends keyof UserPreference>(key: K, next: UserPreference[K]) {
    setValue((previous) => ({ ...previous, [key]: next }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    try {
      await onSave(value);
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Your preferences could not be saved.");
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Your preferences" description="Shape RupeeNest around the way you like to track your money." size="large">
      <form onSubmit={(event) => void submit(event)}>
        <div className={formStyles.formBody}>
          <div className={formStyles.formGrid}>
            <div className={formStyles.field}><label htmlFor="pref-currency">Base currency</label><select id="pref-currency" value={value.baseCurrency} onChange={(event) => set("baseCurrency", event.target.value)}>{currencyNames.map((currency) => <option key={currency} value={currency}>{currency}</option>)}</select></div>
            <div className={formStyles.field}><label htmlFor="pref-locale">Locale</label><select id="pref-locale" value={value.locale} onChange={(event) => set("locale", event.target.value)}><option value="en-IN">English (India)</option><option value="en-US">English (United States)</option><option value="en-GB">English (United Kingdom)</option></select></div>
            <div className={formStyles.field}><label htmlFor="pref-timezone">Time zone</label><input id="pref-timezone" value={value.timezone} onChange={(event) => set("timezone", event.target.value)} placeholder="Asia/Kolkata" required /></div>
            <div className={formStyles.field}><label htmlFor="pref-date-format">Date format</label><select id="pref-date-format" value={value.dateFormat} onChange={(event) => set("dateFormat", event.target.value as UserPreference["dateFormat"])}><option value="DD/MM/YYYY">DD/MM/YYYY</option><option value="MM/DD/YYYY">MM/DD/YYYY</option><option value="YYYY-MM-DD">YYYY-MM-DD</option></select></div>
            <div className={formStyles.field}><label htmlFor="pref-week-start">Week starts on</label><select id="pref-week-start" value={value.weekStartDay} onChange={(event) => set("weekStartDay", Number(event.target.value))}><option value={0}>Sunday</option><option value={1}>Monday</option><option value={6}>Saturday</option></select></div>
            <div className={`${formStyles.field} ${formStyles.fullField}`}>
              <label className="preferencesGroupLabel">Notifications</label>
              <div className="preferenceToggleGrid">
                {([
                  ["notificationsEnabled", "In-app notifications"],
                  ["emailNotificationsEnabled", "Email updates"],
                  ["pushNotificationsEnabled", "Push notifications"],
                  ["budgetAlertsEnabled", "Budget alerts"],
                  ["recurringRemindersEnabled", "Recurring reminders"],
                ] as const).map(([key, label]) => (
                  <label className="toggleRow" key={key}>
                    <span>{label}</span>
                    <input type="checkbox" checked={value[key]} onChange={(event) => set(key, event.target.checked)} />
                  </label>
                ))}
              </div>
            </div>
          </div>
          {formError && <p className="formError" role="alert">{formError}</p>}
        </div>
        <div className={formStyles.footer}><button className={formStyles.secondaryButton} type="button" onClick={onClose}>Cancel</button><button className={formStyles.primaryButton} type="submit">Save preferences</button></div>
      </form>
    </Modal>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const profile = useAppSelector((state) => state.user.profile);
  const profileStatus = useAppSelector((state) => state.user.status);
  const { accounts, categories, preferences, loading, error, refresh, createAccount, archiveAccount, createCategory, updateProfile, updatePreferences } = useFinance();
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [preferencesDialogOpen, setPreferencesDialogOpen] = useState(false);
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [archiving, setArchiving] = useState<Account | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | "EXPENSE" | "INCOME">("ALL");

  const name = profile?.displayName || user?.displayName || "RupeeNest member";
  const email = profile?.email || user?.email || "";
  const customCategories = useMemo(() => categories.filter((category) => !category.isSystem), [categories]);
  const visibleCategories = useMemo(() => categoryFilter === "ALL" ? categories : categories.filter((category) => category.type === categoryFilter), [categories, categoryFilter]);
  const closeProfile = useCallback(() => setProfileDialogOpen(false), []);
  const closePreferences = useCallback(() => setPreferencesDialogOpen(false), []);
  const closeAccount = useCallback(() => setAccountDialogOpen(false), []);
  const closeCategory = useCallback(() => setCategoryDialogOpen(false), []);

  async function saveProfile(input: { displayName: string; phoneNumber: string | null }) {
    await updateProfile(input);
    await dispatch(fetchCurrentUser()).unwrap();
  }

  async function confirmArchive() {
    if (!archiving) return;
    await archiveAccount(archiving.id);
    setArchiving(null);
  }

  if (loading) return <LoadState label="Loading your profile…" />;
  if (error) return <><PageHeading title="Your profile" description="Manage the details, accounts, and preferences that make RupeeNest yours." /><ErrorState message={error} onRetry={() => void refresh()} /></>;

  return (
    <motion.div initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: "easeOut" }}>
      <PageHeading title="Your profile" description="Manage the details, accounts, and preferences that make RupeeNest yours." />

      {profileStatus === "failed" && <ErrorState message="Your profile details could not be loaded." onRetry={() => void dispatch(fetchCurrentUser())} />}

      <section className="profileOverview panelShell">
        <div className="profileIdentity">
          <span className="profileAvatar">{displayInitials(name)}</span>
          <div><p className="profileOverline">YOUR ACCOUNT</p><h2>{name}</h2><span>{email}</span></div>
        </div>
        <button className="buttonSecondary buttonSmall" type="button" onClick={() => setProfileDialogOpen(true)}><Icon name="sparkle" size={14} /> Edit profile</button>
      </section>

      <section className="profileSummaryGrid" aria-label="Account summary">
        <article className="profileSummaryCard panelShell"><span><Icon name="wallet" size={16} /></span><p>Accounts</p><strong>{accounts.length}</strong><small>{accounts.length === 1 ? "connected account" : "connected accounts"}</small></article>
        <article className="profileSummaryCard panelShell"><span><Icon name="budgets" size={16} /></span><p>Categories</p><strong>{categories.length}</strong><small>{customCategories.length} created by you</small></article>
        <article className="profileSummaryCard panelShell"><span><Icon name="shield" size={16} /></span><p>Sign-in</p><strong>Secure</strong><small>Google account protected</small></article>
      </section>

      <section className="profileSection">
        <div className="sectionHeader">
          <div><h2 className="sectionTitle">Your accounts</h2><p className="sectionDescription">Keep your cash, cards, and bank accounts together in one view.</p></div>
          <button className="buttonSecondary buttonSmall" type="button" onClick={() => setAccountDialogOpen(true)}><Icon name="plus" size={14} /> Add account</button>
        </div>
        {accounts.length ? (
          <div className="accountCardGrid">
            {accounts.map((account, index) => (
              <motion.article key={account.id} className="accountCard panelShell" initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18, delay: Math.min(index * 0.03, 0.12) }}>
                <div className="accountCardTop"><span className="accountMark"><Icon name={account.type === "CREDIT_CARD" ? "wallet" : "wallet"} size={18} /></span><div className="accountCardTopRight">{account.isDefault && <span className="defaultPill">DEFAULT</span>}<button className="rowAction rowActionDanger" type="button" onClick={() => setArchiving(account)} aria-label={`Archive ${account.name}`} title="Archive"><span aria-hidden="true">×</span></button></div></div>
                <h3>{account.name}</h3><p className="accountTypeLabel">{accountTypeNames[account.type]}{account.institutionName ? ` · ${account.institutionName}` : ""}</p>
                <strong className="accountBalance">{formatMoney(account.balance, account.currency, preferences.locale)}</strong>
                <div className="accountCardFooter"><span>{account.accountNumberLast4 ? `•••• ${account.accountNumberLast4}` : account.currency}</span><span>{account.includeInNetWorth ? "Included in total" : "Excluded from total"}</span></div>
              </motion.article>
            ))}
          </div>
        ) : (
          <div className="panelShell"><EmptyState icon="wallet" title="No accounts yet" description="Add the places where your money lives, like a bank, wallet, or cash account." action={<button className="buttonPrimary buttonSmall" type="button" onClick={() => setAccountDialogOpen(true)}><Icon name="plus" size={14} /> Add your first account</button>} /></div>
        )}
      </section>

      <section className="profileSection">
        <div className="sectionHeader">
          <div><h2 className="sectionTitle">Categories</h2><p className="sectionDescription">Use categories to make patterns easier to spot across your activity.</p></div>
          <button className="buttonSecondary buttonSmall" type="button" onClick={() => setCategoryDialogOpen(true)}><Icon name="plus" size={14} /> Add category</button>
        </div>
        <div className="categoryPanel panelShell">
          <div className="categoryToolbar">
            <div className="viewTabs" role="tablist" aria-label="Category type">
              {(["ALL", "EXPENSE", "INCOME"] as const).map((filter) => <button key={filter} type="button" role="tab" aria-selected={categoryFilter === filter} className={categoryFilter === filter ? "viewTab viewTabActive" : "viewTab"} onClick={() => setCategoryFilter(filter)}>{filter === "ALL" ? "All" : filter === "EXPENSE" ? "Expenses" : "Income"}</button>)}
            </div>
            <span className="categoryCount">{visibleCategories.length} categories</span>
          </div>
          <div className="categoryGrid">
            {visibleCategories.map((category) => (
              <div className="categoryChip" key={category.id}>
                <span className={`categoryDot ${category.type === "INCOME" ? "categoryDotIncome" : ""}`} />
                <strong>{category.name}</strong>
                <small>{category.isSystem ? "Built in" : "Custom"}</small>
              </div>
            ))}
            {!visibleCategories.length && <p className="categoryEmpty">No categories in this view yet.</p>}
          </div>
        </div>
      </section>

      <section className="profileSection">
        <div className="sectionHeader">
          <div><h2 className="sectionTitle">Preferences</h2><p className="sectionDescription">Choose how amounts and dates appear, and what reminders you receive.</p></div>
          <button className="buttonSecondary buttonSmall" type="button" onClick={() => setPreferencesDialogOpen(true)}><Icon name="sparkle" size={14} /> Edit preferences</button>
        </div>
        <div className="preferencesCard panelShell">
          <div className="preferenceSummary"><span className="preferenceIcon"><Icon name="wallet" size={17} /></span><div><strong>Base currency</strong><span>Used for your monthly overview</span></div><b>{preferences.baseCurrency}</b></div>
          <div className="preferenceSummary"><span className="preferenceIcon"><Icon name="clock" size={17} /></span><div><strong>Time zone</strong><span>Used for transaction dates and calendar</span></div><b>{preferences.timezone}</b></div>
          <div className="preferenceSummary"><span className="preferenceIcon"><Icon name="shield" size={17} /></span><div><strong>Notifications</strong><span>Manage alerts and reminders</span></div><b>{preferences.notificationsEnabled ? "On" : "Off"}</b></div>
        </div>
      </section>

      <AccountModal open={accountDialogOpen} onClose={closeAccount} onSave={createAccount} />
      <CategoryModal open={categoryDialogOpen} onClose={closeCategory} onSave={createCategory} />
      <ProfileEditModal open={profileDialogOpen} initialName={name} initialPhone={profile?.phoneNumber ?? ""} onClose={closeProfile} onSave={saveProfile} />
      <PreferencesModal open={preferencesDialogOpen} current={preferences} onClose={closePreferences} onSave={updatePreferences} />
      <ConfirmModal open={Boolean(archiving)} title="Archive this account?" description={`“${archiving?.name ?? "This account"}” will be hidden from your active account list. Existing transactions will stay in your history.`} confirmText="Archive account" destructive onClose={() => setArchiving(null)} onConfirm={confirmArchive} />
    </motion.div>
  );
}
