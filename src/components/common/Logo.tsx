import styles from './Logo.module.scss';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
}

const Logo = ({ size = 'md' }: LogoProps) => {
  return (
    <div className={`${styles.logo} ${styles[size]}`}>
      <span className={styles.text}>HUMNABAD</span>
    </div>
  );
};

export default Logo;
