// Feed category theme configuration
// Customize colors and visual styles for different feed categories

export interface FeedCategoryTheme {
  accentColor: string;
  accentColorLight: string;
  accentColorDark: string;
  borderColor: string;
  backgroundColor: string;
  iconColor: string;
}

export interface FeedThemeConfig {
  post: FeedCategoryTheme;
  event: FeedCategoryTheme;
  announcement: FeedCategoryTheme;
}

// Default theme configuration
export const defaultFeedTheme: FeedThemeConfig = {
  post: {
    accentColor: '#3b82f6', // blue-500
    accentColorLight: '#dbeafe', // blue-50
    accentColorDark: '#1e40af', // blue-800
    borderColor: '#e5e7eb', // gray-200
    backgroundColor: '#ffffff',
    iconColor: '#6b7280', // gray-500
  },
  event: {
    accentColor: '#f59e0b', // amber-500
    accentColorLight: '#fef3c7', // amber-50
    accentColorDark: '#b45309', // amber-700
    borderColor: '#fbbf24', // amber-400
    backgroundColor: '#fffbeb', // amber-50
    iconColor: '#d97706', // amber-600
  },
  announcement: {
    accentColor: '#ef4444', // red-500
    accentColorLight: '#fee2e2', // red-50
    accentColorDark: '#b91c1c', // red-700
    borderColor: '#f87171', // red-400
    backgroundColor: '#fef2f2', // red-50
    iconColor: '#dc2626', // red-600
  },
};

// Export for easy customization
export const feedTheme = { ...defaultFeedTheme };

// Helper function to update theme dynamically (for future admin panel)
export const updateFeedTheme = (
  category: keyof FeedThemeConfig,
  theme: Partial<FeedCategoryTheme>
) => {
  feedTheme[category] = { ...feedTheme[category], ...theme };
};
