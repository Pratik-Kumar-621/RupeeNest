"use client";

import Link from "next/link";
import { useAuth } from "../../components/auth-provider";
import { Icon } from "../../components/app-icon";
import styles from "../../components/screens.module.css";
import { fetchCurrentUser } from "@/store/actions/user.actions";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export default function HomePage() {
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const { profile, status, error } = useAppSelector((state) => state.user);
  const firstName = (profile?.displayName || user?.displayName)?.trim().split(/\s+/)[0] || "there";

  return (
    <div>
      <section className={styles.welcomeRow}>
        <div>
          <p className={styles.eyebrow}>YOUR MONEY SPACE</p>
          <h1 className={styles.welcomeTitle}>Good to see you, {firstName}.</h1>
          <p className={styles.welcomeDescription}>
            Your financial home is ready. As you start adding activity, your
            overview will come together here.
          </p>
        </div>
        <Link className={styles.primaryLink} href="/transactions">
          <Icon name="plus" size={16} /> Add a transaction
        </Link>
      </section>

      {status === "loading" && (
        <p className={styles.profileSync} role="status">Loading your profile from RupeeNest…</p>
      )}
      {status === "failed" && (
        <div className={styles.profileError} role="alert">
          <span>{error || "Your profile could not be loaded."}</span>
          <button type="button" onClick={() => void dispatch(fetchCurrentUser())}>Try again</button>
        </div>
      )}

      <section className={styles.statGrid} aria-label="Money overview">
        <article className={styles.statCard}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>Total balance</span>
            <span className={styles.statIcon}><Icon name="wallet" size={17} /></span>
          </div>
          <p className={styles.statValue}>₹ —</p>
          <p className={styles.statNote}>Your combined account balance</p>
        </article>
        <article className={styles.statCard}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>Income this month</span>
            <span className={styles.statIcon}><Icon name="trend" size={17} /></span>
          </div>
          <p className={styles.statValue}>₹ —</p>
          <p className={styles.statNote}>A clearer view of money coming in</p>
        </article>
        <article className={styles.statCard}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>Spent this month</span>
            <span className={styles.statIcon}><Icon name="transactions" size={17} /></span>
          </div>
          <p className={styles.statValue}>₹ —</p>
          <p className={styles.statNote}>Keep an eye on where it goes</p>
        </article>
      </section>

      <section className={styles.dashboardGrid}>
        <article className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2 className={styles.panelTitle}>Recent activity</h2>
              <p className={styles.panelSubtitle}>Your latest transactions will appear here.</p>
            </div>
            <Link className={styles.panelLink} href="/transactions">
              View all <Icon name="arrow-up-right" size={14} />
            </Link>
          </div>
          <div className={styles.emptyActivity}>
            <span className={styles.emptyIcon}><Icon name="transactions" size={20} /></span>
            <strong>A fresh start</strong>
            <p>Once you add your first transaction, you&apos;ll find it here.</p>
            <Link href="/transactions">Explore transactions</Link>
          </div>
        </article>

        <article className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2 className={styles.panelTitle}>Your money toolkit</h2>
              <p className={styles.panelSubtitle}>A few thoughtful ways to get started.</p>
            </div>
            <span className={styles.planChevron}><Icon name="sparkle" size={18} /></span>
          </div>
          <div className={styles.planRows}>
            <Link className={styles.planRow} href="/transactions">
              <span className={styles.planMark}><Icon name="plus" size={16} /></span>
              <span className={styles.planRowCopy}><strong>Track a transaction</strong><span>Start with one small step</span></span>
              <Icon className={styles.planChevron} name="arrow-up-right" size={15} />
            </Link>
            <Link className={styles.planRow} href="/budgets">
              <span className={styles.planMark}><Icon name="budgets" size={16} /></span>
              <span className={styles.planRowCopy}><strong>Set a monthly budget</strong><span>Give your goals a little structure</span></span>
              <Icon className={styles.planChevron} name="arrow-up-right" size={15} />
            </Link>
            <Link className={styles.planRow} href="/analytics">
              <span className={styles.planMark}><Icon name="analytics" size={16} /></span>
              <span className={styles.planRowCopy}><strong>Find your patterns</strong><span>See the story in your spending</span></span>
              <Icon className={styles.planChevron} name="arrow-up-right" size={15} />
            </Link>
          </div>
          <p className={styles.planHint}>Your overview will fill in as you build your money routine.</p>
        </article>
      </section>
    </div>
  );
}
