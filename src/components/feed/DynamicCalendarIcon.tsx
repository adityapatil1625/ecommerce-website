import styles from './DynamicCalendarIcon.module.scss';

interface DynamicCalendarIconProps {
  month: string;
  day: number;
}

const DynamicCalendarIcon = ({ month, day }: DynamicCalendarIconProps) => {
  return (
    <div className={styles.calendarIcon}>
      <div className={styles.calendarTop}></div>
      <div className={styles.calendarBody}>
        <div className={styles.month}>{month}</div>
        <div className={styles.day}>{day}</div>
      </div>
    </div>
  );
};

export default DynamicCalendarIcon;
