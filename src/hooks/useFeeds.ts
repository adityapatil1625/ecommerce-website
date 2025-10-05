import { useState, useEffect } from 'react';
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  Timestamp,
} from 'firebase/firestore';
import { db } from '@config/firebase';
import type { FeedPost } from '@/types/feed';

export const useFeeds = (limitCount: number = 20) => {
  const [feeds, setFeeds] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    try {
      const feedsQuery = query(
        collection(db, 'feeds'),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );

      const unsubscribe = onSnapshot(
        feedsQuery,
        (snapshot) => {
          const feedsData: FeedPost[] = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          })) as FeedPost[];

          setFeeds(feedsData);
          setLoading(false);
        },
        (err) => {
          console.error('Error fetching feeds:', err);
          setError(err as Error);
          setLoading(false);
        }
      );

      return () => unsubscribe();
    } catch (err) {
      console.error('Error setting up feeds listener:', err);
      setError(err as Error);
      setLoading(false);
    }
  }, [limitCount]);

  return { feeds, loading, error };
};
