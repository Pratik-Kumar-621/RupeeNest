import { PlaceholderPage } from "../../components/placeholder-page";

export default function BudgetsPage() {
  return (
    <PlaceholderPage
      icon="budgets"
      title="Budgets"
      description="Make room for the things you care about. Build a plan that feels realistic and keep your month in view."
      cards={[
        { icon: "wallet", title: "Choose a category", description: "Give everyday spending a useful home." },
        { icon: "trend", title: "Set a comfortable limit", description: "Create a monthly target that works for you." },
        { icon: "analytics", title: "Check your pace", description: "See how your spending lines up with your plan." },
      ]}
    />
  );
}
