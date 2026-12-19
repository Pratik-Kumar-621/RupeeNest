"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getGoogleSignInErrorMessage, useAuth } from "./components/auth-provider";
import { GoogleMark } from "./components/google-mark";
import { Icon } from "./components/app-icon";
import styles from "./page.module.css";

export default function LandingPage() {
  const router = useRouter();
  const { user, loading, signInWithGoogle } = useAuth();
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState("");

  async function handleGoogleSignIn() {
    setSigningIn(true);
    setError("");
    try {
      await signInWithGoogle();
      router.replace("/home");
    } catch (signInError) {
      setError(getGoogleSignInErrorMessage(signInError));
      setSigningIn(false);
    }
  }

  const dashboardButton = user ? (
    <Link className={styles.navDashboard} href="/home">
      Dashboard <Icon name="arrow-up-right" size={16} />
    </Link>
  ) : (
    <button
      className={styles.navSignIn}
      type="button"
      onClick={handleGoogleSignIn}
      disabled={loading || signingIn}
    >
      {!signingIn && <GoogleMark size={16} />}
      {signingIn ? "Opening Google…" : "Google sign in"}
    </button>
  );

  return (
    <main className={styles.page}>
      <div className={styles.orb} aria-hidden="true" />
      <header className={styles.header}>
        <Link className={styles.brand} href="/" aria-label="RupeeNest home">
          <span className={styles.brandMark}>₹</span>
          <span className={styles.brandName}>rupee<span>nest</span></span>
        </Link>

        <nav className={styles.navLinks} aria-label="Main navigation">
          <a href="#features">Why RupeeNest</a>
          <a href="#how-it-works">How it works</a>
        </nav>

        <div className={styles.navAction}>{dashboardButton}</div>
      </header>

      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <div className={styles.eyebrow}>
            <span className={styles.eyebrowDot} />
            A calmer way to manage money
          </div>
          <h1>
            Make room for
            <br />
            <span>what matters.</span>
          </h1>
          <p className={styles.heroDescription}>
            Your everyday money, all in one clear view. Build better habits and
            feel more confident about what comes next.
          </p>

          <div className={styles.heroActions}>
            {user ? (
              <Link className={styles.googleButton} href="/home">
                Open your dashboard <Icon name="arrow-right" size={18} />
              </Link>
            ) : (
              <button
                className={styles.googleButton}
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading || signingIn}
              >
                {signingIn ? <span className={styles.spinner} /> : <GoogleMark />}
                {signingIn ? "Connecting to Google…" : "Continue with Google"}
                {!signingIn && <Icon name="arrow-right" size={17} />}
              </button>
            )}
            <span className={styles.noPassword}>One tap. No password to remember.</span>
          </div>
          {error && <p className={styles.errorMessage} role="alert">{error}</p>}

          <div className={styles.trustRow}>
            <div className={styles.avatarStack} aria-hidden="true">
              <span>R</span><span>₹</span><span>✦</span>
            </div>
            <span>Made for real life, one rupee at a time.</span>
          </div>
        </div>

        <div className={styles.heroVisual} aria-label="Preview of your RupeeNest dashboard">
          <div className={styles.visualHalo} />
          <div className={styles.previewCard}>
            <div className={styles.previewTop}>
              <div>
                <span className={styles.previewLabel}>YOUR MONEY, AT A GLANCE</span>
                <span className={styles.previewGreeting}>A little more clarity.</span>
              </div>
              <span className={styles.previewIcon}><Icon name="wallet" size={20} /></span>
            </div>

            <div className={styles.balancePanel}>
              <span className={styles.balanceLabel}>Monthly overview</span>
              <div className={styles.balanceValue}>₹ 48,250<span>.00</span></div>
              <div className={styles.balanceChange}>
                <span><Icon name="trend" size={14} /> 12.8%</span>
                <span>better than last month</span>
              </div>
              <svg className={styles.chart} viewBox="0 0 500 130" role="img" aria-label="A rising monthly money trend">
                <defs>
                  <linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#b7df83" stopOpacity=".36" />
                    <stop offset="100%" stopColor="#b7df83" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d="M0 104 C34 91 47 93 72 100 S116 86 142 89 S185 70 213 78 S257 82 284 64 S331 72 357 51 S402 56 427 35 S468 44 500 14 V130 H0Z" fill="url(#chart-fill)" />
                <path d="M0 104 C34 91 47 93 72 100 S116 86 142 89 S185 70 213 78 S257 82 284 64 S331 72 357 51 S402 56 427 35 S468 44 500 14" fill="none" stroke="#679b52" strokeWidth="3" strokeLinecap="round" />
                <circle cx="500" cy="14" r="5" fill="#679b52" stroke="white" strokeWidth="3" />
              </svg>
              <div className={styles.chartMonths}><span>MAR 01</span><span>MAR 08</span><span>MAR 15</span><span>MAR 22</span><span>MAR 31</span></div>
            </div>

            <div className={styles.previewBottom}>
              <div className={styles.miniStat}>
                <span className={styles.miniIconIncome}>↙</span>
                <span><small>Income</small><strong>₹ 62,500</strong></span>
              </div>
              <div className={styles.statDivider} />
              <div className={styles.miniStat}>
                <span className={styles.miniIconSpend}>↗</span>
                <span><small>Spent</small><strong>₹ 14,250</strong></span>
              </div>
            </div>
          </div>
          <div className={styles.floatNote}>
            <span className={styles.floatCheck}>✓</span>
            <span><strong>Looking good</strong><small>You&apos;re on track this month</small></span>
          </div>
          <div className={styles.visualCaption}><span /> Just a preview of what&apos;s possible</div>
        </div>
      </section>

      <section className={styles.featureStrip} id="features">
        <div className={styles.stripIntro}>
          <span className={styles.sectionKicker}>A BETTER MONEY ROUTINE</span>
          <h2>Clarity feels good.</h2>
        </div>
        <article className={styles.featureCard}>
          <span className={styles.featureIcon}><Icon name="wallet" size={19} /></span>
          <div><h3>Know where you stand</h3><p>See the big picture without the spreadsheet shuffle.</p></div>
        </article>
        <article className={styles.featureCard}>
          <span className={styles.featureIcon}><Icon name="trend" size={19} /></span>
          <div><h3>Make plans that stick</h3><p>Keep goals and everyday spending in balance.</p></div>
        </article>
        <article className={styles.featureCard}>
          <span className={styles.featureIcon}><Icon name="shield" size={19} /></span>
          <div><h3>Your space, your data</h3><p>Sign in securely with your Google account.</p></div>
        </article>
      </section>

      <footer className={styles.footer} id="how-it-works">
        <span>© {new Date().getFullYear()} RupeeNest</span>
        <span>Small steps. A steadier future.</span>
      </footer>
    </main>
  );
}
