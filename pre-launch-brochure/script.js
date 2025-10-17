/* ============================================
   HUMNABAD PRE-LAUNCH BROCHURE - JAVASCRIPT
   Handles flip animation, countdown, and QR code
   ============================================ */

// ==================== FLIP CARD FUNCTIONALITY ====================
let isFlipped = false;

function flipCard() {
    const container = document.getElementById('flipContainer');
    isFlipped = !isFlipped;

    if (isFlipped) {
        container.classList.add('flipped');
    } else {
        container.classList.remove('flipped');
    }
}

// ==================== QR CODE GENERATION ====================
// Using QR Server API (reliable and free)
function generateQRCode(text, size = 200) {
    const encodedText = encodeURIComponent(text);
    // Using qrserver.com API - more reliable than Google Charts
    return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodedText}`;
}

function initializeQRCodes() {
    if (!CONFIG.SHOW_QR_CODE) {
        const qrEn = document.getElementById('qr-en');
        const qrKn = document.getElementById('qr-kn');
        if (qrEn) qrEn.style.display = 'none';
        if (qrKn) qrKn.style.display = 'none';
        return;
    }

    const qrImageUrl = generateQRCode(CONFIG.WEBSITE_URL, 250);

    // English QR
    const qrContainerEN = document.getElementById('qr-en');
    if (qrContainerEN) {
        qrContainerEN.innerHTML = `
            <div class="qr-code">
                <img src="${qrImageUrl}"
                     alt="QR Code for ${CONFIG.WEBSITE_URL}"
                     loading="lazy"
                     onerror="this.onerror=null; this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22><rect fill=%22%23e2e8f0%22 width=%22200%22 height=%22200%22/><text x=%2250%%22 y=%2250%%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%2364748b%22>QR Code</text></svg>';" />
            </div>
        `;
    }

    // Kannada QR
    const qrContainerKN = document.getElementById('qr-kn');
    if (qrContainerKN) {
        qrContainerKN.innerHTML = `
            <div class="qr-code">
                <img src="${qrImageUrl}"
                     alt="QR Code for ${CONFIG.WEBSITE_URL}"
                     loading="lazy"
                     onerror="this.onerror=null; this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22><rect fill=%22%23e2e8f0%22 width=%22200%22 height=%22200%22/><text x=%2250%%22 y=%2250%%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%2364748b%22>QR Code</text></svg>';" />
            </div>
        `;
    }
}

// ==================== CONTACT LINKS ====================
function initializeContactLinks() {
    // Extract domain from URL for display
    const displayUrl = CONFIG.WEBSITE_URL.replace(/^https?:\/\//, '').replace(/\/$/, '');
    const displayEmail = CONFIG.CONTACT_EMAIL;
    const displayPhone = CONFIG.CONTACT_PHONE;
    const displayInstagram = CONFIG.INSTAGRAM_URL.split('/').pop() || '@humnabad';

    // English links
    const websiteLinkEn = document.getElementById('website-link-en');
    if (websiteLinkEn) {
        websiteLinkEn.href = CONFIG.WEBSITE_URL;
        websiteLinkEn.textContent = displayUrl;
    }

    const emailLinkEn = document.getElementById('email-link-en');
    if (emailLinkEn) {
        emailLinkEn.href = `mailto:${CONFIG.CONTACT_EMAIL}`;
        emailLinkEn.textContent = displayEmail;
    }

    const phoneLinkEn = document.getElementById('phone-link-en');
    if (phoneLinkEn) {
        phoneLinkEn.href = `tel:${CONFIG.CONTACT_PHONE}`;
        phoneLinkEn.textContent = displayPhone;
    }

    const instagramLinkEn = document.getElementById('instagram-link-en');
    if (instagramLinkEn) {
        instagramLinkEn.href = CONFIG.INSTAGRAM_URL;
        instagramLinkEn.textContent = displayInstagram;
    }

    // Kannada links
    const websiteLinkKn = document.getElementById('website-link-kn');
    if (websiteLinkKn) {
        websiteLinkKn.href = CONFIG.WEBSITE_URL;
        websiteLinkKn.textContent = displayUrl;
    }

    const emailLinkKn = document.getElementById('email-link-kn');
    if (emailLinkKn) {
        emailLinkKn.href = `mailto:${CONFIG.CONTACT_EMAIL}`;
        emailLinkKn.textContent = displayEmail;
    }

    const phoneLinkKn = document.getElementById('phone-link-kn');
    if (phoneLinkKn) {
        phoneLinkKn.href = `tel:${CONFIG.CONTACT_PHONE}`;
        phoneLinkKn.textContent = displayPhone;
    }

    const instagramLinkKn = document.getElementById('instagram-link-kn');
    if (instagramLinkKn) {
        instagramLinkKn.href = CONFIG.INSTAGRAM_URL;
        instagramLinkKn.textContent = displayInstagram;
    }
}

// ==================== COUNTDOWN TIMER ====================
function updateCountdown() {
    const launchDate = new Date(CONFIG.LAUNCH_DATE).getTime();
    const now = new Date().getTime();
    const distance = launchDate - now;

    // If launch date has passed, show zeros
    if (distance < 0) {
        updateCountdownElements(0, 0, 0, 0);
        return;
    }

    // Calculate time units
    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);

    updateCountdownElements(days, hours, minutes, seconds);
}

function updateCountdownElements(days, hours, minutes, seconds) {
    // Format with leading zeros
    const formatNumber = (num) => String(num).padStart(2, '0');

    // English countdown
    document.getElementById('days-en').textContent = formatNumber(days);
    document.getElementById('hours-en').textContent = formatNumber(hours);
    document.getElementById('minutes-en').textContent = formatNumber(minutes);
    document.getElementById('seconds-en').textContent = formatNumber(seconds);

    // Kannada countdown
    document.getElementById('days-kn').textContent = formatNumber(days);
    document.getElementById('hours-kn').textContent = formatNumber(hours);
    document.getElementById('minutes-kn').textContent = formatNumber(minutes);
    document.getElementById('seconds-kn').textContent = formatNumber(seconds);
}

// ==================== DYNAMIC CSS VARIABLES ====================
function applyConfigColors() {
    const root = document.documentElement;

    if (CONFIG.PRIMARY_COLOR) {
        root.style.setProperty('--color-primary', CONFIG.PRIMARY_COLOR);
    }
    if (CONFIG.ACCENT_COLOR) {
        root.style.setProperty('--color-accent', CONFIG.ACCENT_COLOR);
    }
    if (CONFIG.SECONDARY_COLOR) {
        root.style.setProperty('--color-secondary', CONFIG.SECONDARY_COLOR);
    }
}

// ==================== AUTO-REDIRECT (OPTIONAL) ====================
function checkAutoRedirect() {
    // Calculate if we should show this brochure based on launch date
    const launchDate = new Date(CONFIG.LAUNCH_DATE).getTime();
    const now = new Date().getTime();
    const daysUntilLaunch = Math.floor((launchDate - now) / (1000 * 60 * 60 * 24));

    // If launch date has passed, you might want to redirect
    // Uncomment the following to enable auto-redirect after launch
    /*
    if (daysUntilLaunch < 0) {
        console.log('Launch date has passed. Redirecting to main site...');
        window.location.href = CONFIG.WEBSITE_URL;
    }
    */

    // Log days until launch for debugging
    console.log(`Days until launch: ${daysUntilLaunch}`);
    console.log(`Show brochure if: ${daysUntilLaunch} <= ${CONFIG.DAYS_BEFORE_LAUNCH}`);
}

// ==================== KEYBOARD NAVIGATION ====================
function initializeKeyboardNavigation() {
    document.addEventListener('keydown', (e) => {
        // Space or Enter to flip card
        if (e.code === 'Space' || e.code === 'Enter') {
            if (e.target.classList.contains('lang-toggle') || e.target === document.body) {
                e.preventDefault();
                flipCard();
            }
        }

        // Arrow keys to flip
        if (e.code === 'ArrowLeft' && isFlipped) {
            flipCard();
        }
        if (e.code === 'ArrowRight' && !isFlipped) {
            flipCard();
        }
    });
}

// ==================== PRINT FUNCTIONALITY ====================
function setupPrintView() {
    // Before print, ensure both sides are visible
    window.addEventListener('beforeprint', () => {
        const flipper = document.getElementById('flipper');
        flipper.style.transform = 'none';
    });

    // After print, restore flip state
    window.addEventListener('afterprint', () => {
        const flipper = document.getElementById('flipper');
        if (isFlipped) {
            flipper.style.transform = 'rotateY(180deg)';
        }
    });
}

// ==================== SMOOTH SCROLL ====================
function initializeSmoothScroll() {
    // Add smooth scrolling for internal links if any are added
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// ==================== ANALYTICS (OPTIONAL) ====================
function trackFlip() {
    // If you have analytics, track flip events
    console.log(`Card flipped to: ${isFlipped ? 'Kannada' : 'English'}`);

    // Example: Google Analytics
    // if (typeof gtag !== 'undefined') {
    //     gtag('event', 'flip_card', {
    //         'event_category': 'engagement',
    //         'event_label': isFlipped ? 'kannada' : 'english'
    //     });
    // }
}

// Override flipCard to include tracking
const originalFlipCard = flipCard;
flipCard = function() {
    originalFlipCard();
    trackFlip();
};

// ==================== EASTER EGG ====================
function initializeEasterEgg() {
    let clickCount = 0;
    const logo = document.querySelector('.logo');

    if (logo) {
        logo.addEventListener('click', () => {
            clickCount++;
            if (clickCount === 5) {
                alert('🎉 You found the easter egg! Made with ❤️ by the Humnabad team!');
                clickCount = 0;
            }
        });
    }
}

// ==================== INITIALIZE ON LOAD ====================
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Humnabad Pre-Launch Brochure Loaded!');
    console.log('Configuration:', CONFIG);

    // Apply configuration
    applyConfigColors();
    initializeQRCodes();
    initializeContactLinks();

    // Start countdown
    updateCountdown();
    setInterval(updateCountdown, 1000);

    // Check if we should show this brochure
    checkAutoRedirect();

    // Initialize features
    initializeKeyboardNavigation();
    setupPrintView();
    initializeSmoothScroll();
    initializeEasterEgg();

    console.log('✅ All systems ready!');
});

// ==================== SERVICE WORKER (OPTIONAL) ====================
// Uncomment to enable offline support
/*
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => console.log('SW registered:', registration))
            .catch(error => console.log('SW registration failed:', error));
    });
}
*/

// ==================== CONSOLE EASTER EGG ====================
console.log('%c🌟 Welcome to Humnabad! 🌟', 'color: #10B981; font-size: 24px; font-weight: bold;');
console.log('%cA platform built by locals, for locals.', 'color: #1E3A8A; font-size: 14px;');
console.log('%cInterested in joining our team? Email us at ' + CONFIG.CONTACT_EMAIL, 'color: #64748B; font-size: 12px;');
