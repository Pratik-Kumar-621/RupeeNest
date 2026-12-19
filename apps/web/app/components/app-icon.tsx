import type { ReactNode, SVGProps } from "react";

export type IconName =
  | "home"
  | "transactions"
  | "budgets"
  | "analytics"
  | "profile"
  | "calendar"
  | "arrow-up-right"
  | "arrow-right"
  | "sparkle"
  | "shield"
  | "wallet"
  | "trend"
  | "plus"
  | "clock"
  | "chevron-down"
  | "logout";

const paths: Record<IconName, ReactNode> = {
  home: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
  transactions: <><path d="M4 7h15M4 12h11M4 17h15" /><path d="m16 9 3-2-3-2M16 19l3-2-3-2" /></>,
  budgets: <><rect x="3.5" y="4" width="17" height="16" rx="3" /><path d="M8 8h8M8 12h5" /><path d="M16.5 16.5v-4m-2 2h4" /></>,
  analytics: <><path d="M4 19.5h16" /><path d="M6.5 16V10m5 6V5m5 11v-8" /><path d="m5.5 7.5 5-3 5 3 3.5-2" /></>,
  profile: <><circle cx="12" cy="8" r="3.5" /><path d="M4.5 20c.8-3.4 3.4-5 7.5-5s6.7 1.6 7.5 5" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="16" rx="2.5" /><path d="M7.5 3.5v3M16.5 3.5v3M3.5 9.5h17M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01" /></>,
  "arrow-up-right": <><path d="M7 17 17 7M8 7h9v9" /></>,
  "arrow-right": <><path d="M4 12h15M13 6l6 6-6 6" /></>,
  sparkle: <><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
  shield: <><path d="M12 3.5 19 6v5.3c0 4.2-2.5 7.5-7 9.2-4.5-1.7-7-5-7-9.2V6l7-2.5Z" /><path d="m9 12 2 2 4-4" /></>,
  wallet: <><path d="M4.5 6.5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-14a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2h12" /><path d="M16 13h5M4 6.5v-2a2 2 0 0 1 2-2h10" /><circle cx="16" cy="13" r=".7" fill="currentColor" /></>,
  trend: <><path d="m4 16 5-5 3.5 3.5L20 7" /><path d="M14 7h6v6" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3 2" /></>,
  "chevron-down": <path d="m6 9 6 6 6-6" />,
  logout: <><path d="M10 17l5-5-5-5" /><path d="M15 12H3" /><path d="M12 4h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6" /></>,
};

export function Icon({
  name,
  size = 20,
  ...props
}: SVGProps<SVGSVGElement> & { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}
