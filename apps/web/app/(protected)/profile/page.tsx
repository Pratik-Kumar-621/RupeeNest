import { PlaceholderPage } from "../../components/placeholder-page";

export default function ProfilePage() {
  return (
    <PlaceholderPage
      icon="profile"
      title="Your profile"
      description="Your account details and personal preferences will live here. You are signed in securely with Google."
      cards={[
        { icon: "profile", title: "Personal details", description: "Keep your name and contact information up to date." },
        { icon: "sparkle", title: "Your preferences", description: "Shape RupeeNest around the way you like to work." },
        { icon: "shield", title: "Sign-in and security", description: "Manage access to your personal money space." },
      ]}
    />
  );
}
