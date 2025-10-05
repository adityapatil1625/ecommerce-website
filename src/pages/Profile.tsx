import { useState } from 'react';
import { useAuth } from '@hooks/useAuth';
import { isProfileComplete } from '@contexts/AuthContext';
import RegistrationForm from '@components/auth/RegistrationForm';
import { HiOutlineUser, HiOutlinePhone, HiOutlineEnvelope, HiOutlineMapPin, HiOutlineCake, HiPencil } from 'react-icons/hi2';
import styles from './Profile.module.scss';

const Profile = () => {
  const { user, signOut } = useAuth();
  const [showEditForm, setShowEditForm] = useState(false);

  if (!user) {
    return (
      <div className={styles.container}>
        <div className={styles.message}>
          <h1>Please log in</h1>
        </div>
      </div>
    );
  }

  const profileComplete = isProfileComplete(user);

  return (
    <>
      <div className={styles.container}>
        <div className={styles.profileCard}>
          <div className={styles.header}>
            <h1>Profile</h1>
            <button onClick={() => setShowEditForm(true)} className={styles.editBtn}>
              <HiPencil /> Edit Profile
            </button>
          </div>

          {!profileComplete && (
            <div className={styles.warning}>
              <p>⚠️ Please complete your profile to create posts</p>
              <button onClick={() => setShowEditForm(true)} className={styles.completeBtn}>
                Complete Profile
              </button>
            </div>
          )}

          <div className={styles.avatarSection}>
            {user.photoURL ? (
              <img src={user.photoURL} alt={user.name} className={styles.avatar} />
            ) : (
              <div className={styles.avatarPlaceholder}>
                {user.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
            )}
            <div className={styles.userInfo}>
              <h2>{user.name || 'No name set'}</h2>
              {user.location && <p className={styles.location}>{user.location}</p>}
              {user.isAdmin && <span className={styles.adminBadge}>Admin</span>}
            </div>
          </div>

          <div className={styles.details}>
            <div className={styles.detailItem}>
              <HiOutlinePhone className={styles.icon} />
              <div>
                <label>Phone Number</label>
                <p>{user.phoneNumber || 'Not set'}</p>
              </div>
            </div>

            <div className={styles.detailItem}>
              <HiOutlineEnvelope className={styles.icon} />
              <div>
                <label>Email</label>
                <p>{user.email || 'Not set'}</p>
              </div>
            </div>

            <div className={styles.detailItem}>
              <HiOutlineMapPin className={styles.icon} />
              <div>
                <label>Village</label>
                <p>{user.location || 'Not set'}</p>
              </div>
            </div>

            <div className={styles.detailItem}>
              <HiOutlineUser className={styles.icon} />
              <div>
                <label>Gender</label>
                <p>{user.gender ? user.gender.charAt(0).toUpperCase() + user.gender.slice(1) : 'Not set'}</p>
              </div>
            </div>

            {user.dateOfBirth && (
              <div className={styles.detailItem}>
                <HiOutlineCake className={styles.icon} />
                <div>
                  <label>Date of Birth</label>
                  <p>{new Date(user.dateOfBirth).toLocaleDateString()}</p>
                </div>
              </div>
            )}
          </div>

          <div className={styles.actions}>
            <button onClick={() => signOut.mutate()} className={styles.signOutBtn}>
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {showEditForm && (
        <RegistrationForm
          isOpen={showEditForm}
          onClose={() => setShowEditForm(false)}
          onSuccess={() => setShowEditForm(false)}
        />
      )}
    </>
  );
};

export default Profile;
