import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@hooks/useAuth";
import { marketplaceCategories } from "@data/marketplaceCategories";
import styles from "./Marketplace.module.scss";

const Marketplace = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const handleCreateListing = () => {
    if (isAuthenticated) {
      alert("Create listing form - Coming soon!");
    } else {
      navigate("/profile");
    }
  };

  return (
    <div className={styles.marketplace}>
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.title}>Marketplace</h1>
          <p className={styles.subtitle}>Buy and sell in your community</p>
        </div>

        <div className={styles.categories}>
          <button
            className={\`\${styles.categoryChip} \${activeCategory === "all" ? styles.active : ""}\`}
            onClick={() => setActiveCategory("all")}
          >
            All
          </button>
          {Object.keys(marketplaceCategories).map((category) => (
            <button
              key={category}
              className={\`\${styles.categoryChip} \${activeCategory === category ? styles.active : ""}\`}
              onClick={() => setActiveCategory(category)}
            >
              {marketplaceCategories[category as keyof typeof marketplaceCategories].label.en}
            </button>
          ))}
        </div>

        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>📦</div>
          <h2>No listings yet</h2>
          <p>Be the first to post something for sale!</p>
          <button className={styles.createButton} onClick={handleCreateListing}>
            Create Listing
          </button>
        </div>
      </div>
    </div>
  );
};

export default Marketplace;
