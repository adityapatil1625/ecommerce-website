import { Navigate } from 'react-router-dom';

const Feeds = () => {
  // Redirect /feeds to home page (/) as they're the same
  return <Navigate to="/" replace />;
};

export default Feeds;
