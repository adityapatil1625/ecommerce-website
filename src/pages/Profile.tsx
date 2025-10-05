import { useAuth } from '@hooks/useAuth';

const Profile = () => {
  const { user, signOut } = useAuth();

  if (!user) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <h1>Please log in</h1>
      </div>
    );
  }

  return (
    <div style={{ padding: '40px' }}>
      <h1>Profile</h1>
      <p><strong>Name:</strong> {user.name}</p>
      <p><strong>Email:</strong> {user.email || 'N/A'}</p>
      <p><strong>Phone:</strong> {user.phoneNumber || 'N/A'}</p>
      <p><strong>Location:</strong> {user.location || 'Not set'}</p>
      <p><strong>Admin:</strong> {user.isAdmin ? 'Yes' : 'No'}</p>

      <button
        onClick={() => signOut.mutate()}
        style={{
          marginTop: '20px',
          padding: '12px 24px',
          background: '#1E3A8A',
          color: 'white',
          border: 'none',
          borderRadius: '8px',
          cursor: 'pointer',
        }}
      >
        Sign Out
      </button>
    </div>
  );
};

export default Profile;
