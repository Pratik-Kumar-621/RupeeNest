import styles from "./page.module.css";

export default function Home() {
  return (
    <div className={styles.page}>
      <main>
        <h1>Expense Tracker</h1>
        <p>Web application is running successfully.</p>
      </main>
    </div>
  );
}
