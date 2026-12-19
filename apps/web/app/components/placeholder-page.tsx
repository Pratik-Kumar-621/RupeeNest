import { Icon, type IconName } from "./app-icon";
import styles from "./screens.module.css";

type PlaceholderPageProps = {
  icon: IconName;
  title: string;
  description: string;
  cards: { title: string; description: string; icon: IconName }[];
};

export function PlaceholderPage({ icon, title, description, cards }: PlaceholderPageProps) {
  return (
    <div>
      <p className={styles.eyebrow}>YOUR MONEY SPACE</p>
      <section className={styles.placeholderHero}>
        <div className={styles.placeholderTitleRow}>
          <span className={styles.placeholderIcon}><Icon name={icon} size={21} /></span>
          <h1 className={styles.placeholderTitle}>{title}</h1>
        </div>
        <span className={styles.comingSoon}><span /> Coming soon</span>
        <p className={styles.placeholderDescription}>{description}</p>
      </section>
      <section className={styles.placeholderCards} aria-label={`${title} features`}>
        {cards.map((card) => (
          <article className={styles.placeholderCard} key={card.title}>
            <span><Icon name={card.icon} size={18} /></span>
            <strong>{card.title}</strong>
            <p>{card.description}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
