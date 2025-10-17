/* ============================================
   CONFIGURATION TEMPLATE
   Copy these values to the CONFIG object in index.html
   ============================================ */

const CONFIG_TEMPLATE = {
    // ==================== LAUNCH SETTINGS ====================
    // Set your official launch date here (Format: YYYY-MM-DD)
    LAUNCH_DATE: '2025-12-31',

    // How many days before launch should this brochure be shown?
    // Example: 30 means show this page 30 days before launch
    DAYS_BEFORE_LAUNCH: 30,

    // ==================== WEBSITE & CONTACT ====================
    // Your main website URL (used in QR code and links)
    WEBSITE_URL: 'https://humnabad.com',

    // Contact email (displayed in contact section)
    CONTACT_EMAIL: 'hello@humnabad.com',

    // Contact phone (for reference, not displayed by default)
    CONTACT_PHONE: '+91 9876543210',

    // Instagram profile URL
    INSTAGRAM_URL: 'https://instagram.com/humnabad',

    // ==================== BRAND COLORS ====================
    // Primary brand color (dark navy blue)
    PRIMARY_COLOR: '#1E3A8A',

    // Accent color (emerald green for highlights)
    ACCENT_COLOR: '#10B981',

    // Secondary color (slate gray)
    SECONDARY_COLOR: '#64748B',

    // ==================== FEATURES ====================
    // Show/hide QR code
    SHOW_QR_CODE: true,
};

/* ============================================
   INSTRUCTIONS TO USE:

   1. Copy the CONFIG object above
   2. Open index.html
   3. Find the <script> tag with CONFIG
   4. Replace the values with your own
   5. Save and refresh

   ============================================ */

/* ============================================
   EXAMPLE CONFIGURATIONS:
   ============================================ */

// Example 1: Launch in 3 months
const EXAMPLE_3_MONTHS = {
    LAUNCH_DATE: '2025-04-15',
    DAYS_BEFORE_LAUNCH: 90,
    WEBSITE_URL: 'https://humnabad.com',
    CONTACT_EMAIL: 'hello@humnabad.com',
    CONTACT_PHONE: '+91 9876543210',
    INSTAGRAM_URL: 'https://instagram.com/humnabad',
    PRIMARY_COLOR: '#1E3A8A',
    ACCENT_COLOR: '#10B981',
    SECONDARY_COLOR: '#64748B',
    SHOW_QR_CODE: true,
};

// Example 2: Launch next week
const EXAMPLE_1_WEEK = {
    LAUNCH_DATE: '2025-01-25',
    DAYS_BEFORE_LAUNCH: 7,
    WEBSITE_URL: 'https://humnabad.com',
    CONTACT_EMAIL: 'contact@humnabad.com',
    CONTACT_PHONE: '+91 1234567890',
    INSTAGRAM_URL: 'https://instagram.com/humnabad_official',
    PRIMARY_COLOR: '#1E3A8A',
    ACCENT_COLOR: '#10B981',
    SECONDARY_COLOR: '#64748B',
    SHOW_QR_CODE: true,
};

// Example 3: Custom brand colors
const EXAMPLE_CUSTOM_COLORS = {
    LAUNCH_DATE: '2025-06-01',
    DAYS_BEFORE_LAUNCH: 30,
    WEBSITE_URL: 'https://humnabad.com',
    CONTACT_EMAIL: 'hello@humnabad.com',
    CONTACT_PHONE: '+91 9876543210',
    INSTAGRAM_URL: 'https://instagram.com/humnabad',
    PRIMARY_COLOR: '#2563EB',      // Bright blue
    ACCENT_COLOR: '#F59E0B',       // Amber
    SECONDARY_COLOR: '#6B7280',    // Gray
    SHOW_QR_CODE: true,
};

/* ============================================
   TESTING TIPS:

   - To test countdown, set LAUNCH_DATE to tomorrow
   - To test colors, try the EXAMPLE_CUSTOM_COLORS
   - To hide QR code, set SHOW_QR_CODE: false
   - To test flip animation, just click the language toggle

   ============================================ */
