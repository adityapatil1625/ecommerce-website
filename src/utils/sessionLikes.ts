// Session-based like management (no auth required)
// Stores liked feed IDs in sessionStorage to prevent multiple likes per session

const SESSION_KEY = 'humnabad_liked_feeds';

export interface SessionLikes {
  [feedId: string]: boolean;
}

export const getSessionLikes = (): SessionLikes => {
  try {
    const stored = sessionStorage.getItem(SESSION_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch (error) {
    console.error('Error reading session likes:', error);
    return {};
  }
};

export const isLikedInSession = (feedId: string): boolean => {
  const likes = getSessionLikes();
  return likes[feedId] === true;
};

export const toggleLikeInSession = (feedId: string): boolean => {
  const likes = getSessionLikes();
  const newValue = !likes[feedId];

  likes[feedId] = newValue;

  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(likes));
  } catch (error) {
    console.error('Error saving session likes:', error);
  }

  return newValue;
};

export const clearSessionLikes = (): void => {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch (error) {
    console.error('Error clearing session likes:', error);
  }
};
