import { Header } from "@/components/Header";
import { SearchSkeleton } from "@/components/MoveList";
import styles from "@/features/search/Results.module.css";

export default function SearchLoading() {
  return (
    <div className={`cinema-page ${styles.page}`}>
      <Header />
      <main id="main-content" className={styles.main}>
        <SearchSkeleton />
      </main>
    </div>
  );
}
