import styles from "./page.module.css";
import { db } from "@repo/db";

export const dynamic = "force-dynamic";

const Home = async () => {
  const users = await db.orm.public.User.select("id", "email", "name").all();
  return (
    <div className={styles.page}>
      <main>
        <h1>Expense Tracker</h1>
        <p>Web application is running successfully.</p>
        {users.length === 0 ? (
          <p>No users added yet</p>
        ) : (
          <ul>
            {users.map((user) => (
              <li key={user.id}>
                {user.name ?? "Anonymous"} ({user.email})
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
};
export default Home;
