import { useState, useEffect } from 'react';
import { HiBell, HiBellSlash } from 'react-icons/hi2';
import {
  subscribeToCategory,
  unsubscribeFromCategory,
  isSubscribedToCategory,
  requestNotificationPermission,
} from '@/utils/notifications';
import styles from './NotificationSettings.module.scss';

const NotificationSettings = () => {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [subscriptions, setSubscriptions] = useState({
    events: false,
    announcements: false,
    posts: false,
  });

  useEffect(() => {
    // Check current permission
    if ('Notification' in window) {
      setPermission(Notification.permission);
    }

    // Load subscription states
    setSubscriptions({
      events: isSubscribedToCategory('events'),
      announcements: isSubscribedToCategory('announcements'),
      posts: isSubscribedToCategory('posts'),
    });
  }, []);

  const handleEnableNotifications = async () => {
    const token = await requestNotificationPermission();
    if (token) {
      setPermission('granted');
    }
  };

  const handleToggleCategory = async (category: 'events' | 'announcements' | 'posts') => {
    const isCurrentlySubscribed = subscriptions[category];

    if (isCurrentlySubscribed) {
      await unsubscribeFromCategory(category);
      setSubscriptions((prev) => ({ ...prev, [category]: false }));
    } else {
      await subscribeToCategory(category);
      setSubscriptions((prev) => ({ ...prev, [category]: true }));
    }
  };

  if (permission === 'denied') {
    return (
      <div className={styles.notificationSettings}>
        <div className={styles.deniedMessage}>
          <HiBellSlash />
          <div>
            <h3>Notifications Blocked</h3>
            <p>Please enable notifications in your browser settings to receive updates.</p>
          </div>
        </div>
      </div>
    );
  }

  if (permission === 'default') {
    return (
      <div className={styles.notificationSettings}>
        <div className={styles.enablePrompt}>
          <HiBell />
          <div>
            <h3>Enable Notifications</h3>
            <p>Stay updated with community events and announcements</p>
          </div>
          <button onClick={handleEnableNotifications} className={styles.enableBtn}>
            Enable
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.notificationSettings}>
      <div className={styles.header}>
        <HiBell />
        <h3>Notification Preferences</h3>
      </div>

      <div className={styles.categories}>
        <div className={styles.category}>
          <div className={styles.info}>
            <h4>Events</h4>
            <p>Festivals, celebrations, and community gatherings</p>
          </div>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={subscriptions.events}
              onChange={() => handleToggleCategory('events')}
            />
            <span className={styles.slider}></span>
          </label>
        </div>

        <div className={styles.category}>
          <div className={styles.info}>
            <h4>Announcements</h4>
            <p>Important updates and official announcements</p>
          </div>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={subscriptions.announcements}
              onChange={() => handleToggleCategory('announcements')}
            />
            <span className={styles.slider}></span>
          </label>
        </div>

        <div className={styles.category}>
          <div className={styles.info}>
            <h4>Posts</h4>
            <p>Daily community posts and updates</p>
          </div>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={subscriptions.posts}
              onChange={() => handleToggleCategory('posts')}
            />
            <span className={styles.slider}></span>
          </label>
        </div>
      </div>

      <div className={styles.note}>
        <p>💡 You'll receive consolidated notifications for each category when new posts are available.</p>
      </div>
    </div>
  );
};

export default NotificationSettings;
