import { PlaceholderPage } from "../../components/placeholder-page";

export default function TransactionsPage() {
  return (
    <PlaceholderPage
      icon="transactions"
      title="Transactions"
      description="Bring income, spending, and transfers into one simple timeline. This is where everyday money starts to make sense."
      cards={[
        { icon: "arrow-right", title: "Add activity", description: "Record the moments money moves in or out." },
        { icon: "wallet", title: "Stay organized", description: "Keep your transactions connected to your accounts." },
        { icon: "sparkle", title: "Find the details", description: "Search and filter your money history with ease." },
      ]}
    />
  );
}
