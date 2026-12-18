import { PlaceholderPage } from "../../components/placeholder-page";

export default function AnalyticsPage() {
  return (
    <PlaceholderPage
      icon="analytics"
      title="Analytics"
      description="Turn your money history into a clearer picture. Simple patterns and helpful context are on the way."
      cards={[
        { icon: "trend", title: "Follow your trends", description: "See how your income and spending change over time." },
        { icon: "transactions", title: "Understand categories", description: "Get a feel for where your money tends to go." },
        { icon: "sparkle", title: "Notice what matters", description: "Find small insights that can guide your next step." },
      ]}
    />
  );
}
