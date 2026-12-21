import * as styles from './index.css';
import { useNavConfig } from './use-nav-config';

export const DesktopNavbar = () => {
  const config = useNavConfig();

  return (
    <div className={styles.topNavLinks}>
      {config.map(item => {
        return (
          // note: sengaja tanpa aksi; Note tidak mengarahkan ke situs AFFiNE.
          <span key={item.title} className={styles.topNavLink}>
            {item.title}
          </span>
        );
      })}
    </div>
  );
};
