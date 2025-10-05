import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HiOutlineMapPin, HiOutlineArrowRight, HiOutlineSquare2Stack, HiOutlineArrowsRightLeft } from 'react-icons/hi2';
import type { Village } from '@/types';
import styles from './VillageTable.module.scss';

interface VillageTableProps {
  villages: Village[];
}

const VillageTable = ({ villages }: VillageTableProps) => {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
      },
    },
  };

  const rowVariants = {
    hidden: { opacity: 0, x: -20 },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.3,
      },
    },
  };

  return (
    <div className={styles.tableWrapper}>
      {/* Desktop Table View */}
      <motion.div
        className={styles.tableContainer}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <table className={styles.table}>
          <thead>
            <tr>
              <th>
                <div className={styles.headerCell}>
                  <span>S.No</span>
                </div>
              </th>
              <th>
                <div className={styles.headerCell}>
                  <span>Village Name</span>
                </div>
              </th>
              <th>
                <div className={styles.headerCell}>
                  <HiOutlineMapPin className={styles.headerIcon} />
                  <span>Pincode</span>
                </div>
              </th>
              <th>
                <div className={styles.headerCell}>
                  <HiOutlineSquare2Stack className={styles.headerIcon} />
                  <span>Area (km²)</span>
                </div>
              </th>
              <th>
                <div className={styles.headerCell}>
                  <HiOutlineArrowsRightLeft className={styles.headerIcon} />
                  <span>Distance from Humnabad</span>
                </div>
              </th>
              <th>
                <div className={styles.headerCell}>
                  <span>Action</span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {villages.map((village, index) => (
              <motion.tr
                key={village.slug}
                variants={rowVariants}
                className={styles.tableRow}
              >
                <td className={styles.snoCell}>
                  <span className={styles.snoNumber}>{index + 1}</span>
                </td>
                <td className={styles.villageNameCell}>
                  <span className={styles.villageName}>{village.name}</span>
                </td>
                <td className={styles.pincodeCell}>
                  <div className={styles.cellWithIcon}>
                    <HiOutlineMapPin className={styles.cellIcon} />
                    <span>585353</span>
                  </div>
                </td>
                <td className={styles.areaCell}>
                  <div className={styles.cellWithIcon}>
                    <HiOutlineSquare2Stack className={styles.cellIcon} />
                    <span className={styles.placeholderText}>N/A</span>
                  </div>
                </td>
                <td className={styles.distanceCell}>
                  <div className={styles.cellWithIcon}>
                    <HiOutlineArrowsRightLeft className={styles.cellIcon} />
                    <span className={styles.placeholderText}>N/A</span>
                  </div>
                </td>
                <td className={styles.actionCell}>
                  <Link to={`/villages/${village.slug}`} className={styles.viewButton}>
                    <span>View Details</span>
                    <HiOutlineArrowRight className={styles.arrowIcon} />
                  </Link>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </motion.div>

      {/* Mobile Card View */}
      <motion.div
        className={styles.mobileCards}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {villages.map((village, index) => (
          <motion.div
            key={village.slug}
            className={styles.mobileCard}
            variants={rowVariants}
          >
            <div className={styles.cardHeader}>
              <h3 className={styles.cardVillageName}>{village.name}</h3>
              <span className={styles.cardNumber}>{index + 1}</span>
            </div>
            <div className={styles.cardBody}>
              <div className={styles.cardRow}>
                <HiOutlineMapPin className={styles.cardIcon} />
                <span className={styles.cardLabel}>Pincode:</span>
                <span className={styles.cardValue}>585353</span>
              </div>
              <div className={styles.cardRow}>
                <HiOutlineSquare2Stack className={styles.cardIcon} />
                <span className={styles.cardLabel}>Area (km²):</span>
                <span className={styles.cardValue}>N/A</span>
              </div>
              <div className={styles.cardRow}>
                <HiOutlineArrowsRightLeft className={styles.cardIcon} />
                <span className={styles.cardLabel}>Distance:</span>
                <span className={styles.cardValue}>N/A</span>
              </div>
            </div>
            <Link to={`/villages/${village.slug}`} className={styles.cardButton}>
              <span>View Details</span>
              <HiOutlineArrowRight className={styles.arrowIcon} />
            </Link>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
};

export default VillageTable;
