"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "../components/auth-provider";
import { Icon, type IconName } from "../components/app-icon";
import styles from "../components/protected-layout.module.css";
import { useAppSelector } from "@/store/hooks";
import { FinanceProvider } from "../components/finance-context";

const navigation: { href: string; label: string; icon: IconName }[] = [
  { href: "/home", label: "Overview", icon: "home" },
  { href: "/transactions", label: "Transactions", icon: "transactions" },
  { href: "/calendar", label: "Calendar", icon: "calendar" },
  { href: "/budgets", label: "Budgets", icon: "budgets" },
  { href: "/analytics", label: "Analytics", icon: "analytics" },
  { href: "/ai", label: "AI Assistant", icon: "sparkle" },
  { href: "/profile", label: "Profile", icon: "profile" },
];

const pageTitles: Record<string, string> = {
  "/home": "Your overview",
  "/transactions": "Transactions",
  "/calendar": "Transaction calendar",
  "/budgets": "Budgets",
  "/analytics": "Analytics",
  "/ai": "AI Assistant",
  "/profile": "Your profile",
};

function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "R"
  );
}

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading, signOut } = useAuth();
  const profile = useAppSelector((state) => state.user.profile);

  useEffect(() => {
    if (!loading && !user) router.replace("/");
  }, [loading, router, user]);

  if (loading || !user) {
    return (
      <main className={styles.loadingScreen}>
        <div className={styles.loadingCard} role="status">
          <span className={styles.loadingSpinner} />
          <span>
            {loading ? "Getting your space ready…" : "Taking you to sign in…"}
          </span>
        </div>
      </main>
    );
  }

  const displayName =
    profile?.displayName ||
    user.displayName ||
    profile?.email ||
    user.email ||
    "RupeeNest member";
  const email = profile?.email || user.email;
  const pageTitle = pageTitles[pathname] ?? "Your overview";

  async function handleSignOut() {
    await signOut();
    router.replace("/");
  }

  return (
    <div className={styles.appFrame}>
      <aside className={styles.sidebar}>
        <Link
          className={styles.brand}
          href="/home"
          aria-label="RupeeNest overview"
        >
          <span className={styles.brandMark}>₹</span>
          <span className={styles.brandName}>
            rupee<span>nest</span>
          </span>
        </Link>
        <p className={styles.workspaceTag}>YOUR MONEY SPACE</p>
        <nav className={styles.navList} aria-label="Dashboard navigation">
          {navigation.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                className={`${styles.navItem} ${active ? styles.navItemActive : ""}`}
                href={item.href}
                aria-current={active ? "page" : undefined}
              >
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className={styles.sidebarBottom}>
          <div className={styles.sidebarAccount}>
            <span className={styles.sidebarAvatar}>{initials(displayName)}</span>
            <div className={styles.sidebarAccountCopy}>
              <strong>Personal workspace</strong>
              <span>{email || displayName}</span>
            </div>
          </div>
          <button
            className={styles.signOut}
            type="button"
            onClick={handleSignOut}
          >
            <Icon name="logout" size={17} />
            Sign out
          </button>
        </div>
      </aside>

      <div className={styles.contentArea}>
        <header className={`${styles.topbar} ${pathname === "/home" ? styles.overviewTopbar : ""}`}>
          <div className={styles.topbarCopy}>
            <span className={styles.topbarEyebrow}>
              RupeeNest / {pageTitle}
            </span>
            <span className={styles.topbarTitle}>
              A little more clarity, every day.
            </span>
          </div>
          <div className={styles.topbarRight}>
            <span className={styles.todayBadge}>
              <span className={styles.todayDot} /> Your personal space
            </span>
            <div className={styles.userBadge} title={email ?? undefined}>
              <span className={styles.userAvatar}>{initials(displayName)}</span>
              <span className={styles.userName}>{displayName}</span>
            </div>
            <button
              className={styles.mobileSignOut}
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
            >
              <Icon name="logout" size={17} />
            </button>
          </div>
        </header>
        <FinanceProvider>
          <main className={`${styles.pageContent} ${pathname === "/home" ? styles.overviewPageContent : ""}`}>{children}</main>
        </FinanceProvider>
      </div>
    </div>
  );
}
