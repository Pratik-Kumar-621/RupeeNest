import Link from "next/link";
import { Icon } from "./app-icon";

export function TransactionViewTabs({ active }: { active: "list" | "calendar" }) {
  return (
    <div className="viewTabs" role="tablist" aria-label="Transaction view">
      <Link href="/transactions" role="tab" aria-selected={active === "list"} className={active === "list" ? "viewTab viewTabActive" : "viewTab"}>
        <Icon name="transactions" size={15} /> List
      </Link>
      <Link href="/transactions/calendar" role="tab" aria-selected={active === "calendar"} className={active === "calendar" ? "viewTab viewTabActive" : "viewTab"}>
        <Icon name="calendar" size={15} /> Calendar
      </Link>
    </div>
  );
}
