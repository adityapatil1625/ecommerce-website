import {
  signInWithPopup,
  GoogleAuthProvider,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  ConfirmationResult,
  signOut as firebaseSignOut,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { auth, db } from '@config/firebase';
import { UserRole, UserStatus, VerificationType } from '@/types/enums';

// Google Sign-In
export const signInWithGoogle = async (): Promise<FirebaseUser> => {
  const provider = new GoogleAuthProvider();
  provider.addScope('email');
  provider.addScope('profile');

  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;

    // Check if user profile exists in Firestore
    const userDoc = await getDoc(doc(db, 'users', user.uid));

    if (!userDoc.exists()) {
      // Create new user profile with all required fields
      const newUser = {
        uid: user.uid,
        name: user.displayName || 'User',
        email: user.email || null,
        phoneNumber: user.phoneNumber || null,
        photoURL: user.photoURL || null,
        location: '',
        gender: null,
        dateOfBirth: null,
        isPrivate: false,
        roles: [UserRole.USER], // Default roles array
        status: UserStatus.ACTIVE,
        createdAt: serverTimestamp(),
        lastActive: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'users', user.uid), newUser);
    } else {
      // Update existing user document if email is missing
      const userData = userDoc.data();
      const updates: any = {};
      
      // Update email if missing
      if (!userData.email && user.email) {
        updates.email = user.email;
      }

      // Update roles if missing
      if (!userData.roles || userData.roles.length === 0) {
        updates.roles = [UserRole.USER];
      }

      // Update status if missing
      if (!userData.status) {
        updates.status = UserStatus.ACTIVE;
      }
      
      // Update verification if missing
      if (userData.isVerified === undefined) {
        updates.isVerified = true;
        updates.verificationType = VerificationType.EMAIL;
        if (!userData.verifiedAt) {
          updates.verifiedAt = Timestamp.now();
        }
      }
      
      // Update lastActive timestamp
      updates.lastActive = serverTimestamp();
      updates.updatedAt = serverTimestamp();
      
      // Only update if there are changes
      if (Object.keys(updates).length > 0) {
        await setDoc(doc(db, 'users', user.uid), updates, { merge: true });
      }
    }

    return user;
  } catch (error) {
    console.error('Google sign-in error:', error);
    throw error;
  }
};

// Phone Authentication - Setup RecaptchaVerifier
export const setupRecaptcha = (containerId: string): RecaptchaVerifier => {
  return new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
    callback: () => {
      // reCAPTCHA solved
    },
    'expired-callback': () => {
      // Response expired
      console.warn('reCAPTCHA expired');
    },
  });
};

// Send OTP to phone number
export const sendOTP = async (
  phoneNumber: string,
  recaptchaVerifier: RecaptchaVerifier
): Promise<ConfirmationResult> => {
  try {
    // Format phone number (ensure +91 prefix for India)
    const formattedPhone = phoneNumber.startsWith('+')
      ? phoneNumber
      : `+91${phoneNumber}`;

    const confirmationResult = await signInWithPhoneNumber(
      auth,
      formattedPhone,
      recaptchaVerifier
    );

    return confirmationResult;
  } catch (error: any) {
    console.error('Send OTP error:', error);

    // Provide more helpful error messages
    if (error.code === 'auth/invalid-app-credential') {
      throw new Error('reCAPTCHA verification failed. Please enable Phone Authentication in Firebase Console.');
    } else if (error.code === 'auth/quota-exceeded') {
      throw new Error('SMS quota exceeded. Please try again later.');
    } else if (error.code === 'auth/captcha-check-failed') {
      throw new Error('reCAPTCHA verification failed. Please try again.');
    }

    throw error;
  }
};

// Verify OTP
export const verifyOTP = async (
  confirmationResult: ConfirmationResult,
  otp: string
): Promise<FirebaseUser> => {
  try {
    const result = await confirmationResult.confirm(otp);
    const user = result.user;

    // Check if user profile exists in Firestore
    const userDoc = await getDoc(doc(db, 'users', user.uid));

    if (!userDoc.exists()) {
      // Create new user profile for phone auth sign-up
      const phoneNumber = user.phoneNumber || '';
      const newUser = {
        uid: user.uid,
        name: '', // User will complete in registration
        phoneNumber: phoneNumber,
        email: user.email || null,
        photoURL: user.photoURL || null,
        location: '',
        gender: null,
        dateOfBirth: null,
        isPrivate: false,
        roles: [UserRole.USER], // Default roles array
        status: UserStatus.ACTIVE,
        isVerified: true,
        verificationType: VerificationType.PHONE,
        verifiedAt: Timestamp.now(),
        verifiedBy: null,
        createdAt: serverTimestamp(),
        lastActive: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'users', user.uid), newUser);
    } else {
      // Update existing user document if needed
      const userData = userDoc.data();
      const updates: any = {};

      // Update phone number if missing
      if (!userData.phoneNumber && user.phoneNumber) {
        updates.phoneNumber = user.phoneNumber;
      }

      // Update roles if missing
      if (!userData.roles || userData.roles.length === 0) {
        updates.roles = [UserRole.USER];
      }

      // Update status if missing
      if (!userData.status) {
        updates.status = UserStatus.ACTIVE;
      }

      // Update verification if not already verified
      if (!userData.isVerified) {
        updates.isVerified = true;
        updates.verificationType = VerificationType.PHONE;
        updates.verifiedAt = Timestamp.now();
      }

      // Update lastActive timestamp
      updates.lastActive = serverTimestamp();
      updates.updatedAt = serverTimestamp();

      // Only update if there are changes
      if (Object.keys(updates).length > 0) {
        await setDoc(doc(db, 'users', user.uid), updates, { merge: true });
      }
    }

    return user;
  } catch (error) {
    console.error('Verify OTP error:', error);
    throw error;
  }
};

// Sign out
export const signOut = async (): Promise<void> => {
  try {
    await firebaseSignOut(auth);
  } catch (error) {
    console.error('Sign out error:', error);
    throw error;
  }
};

// Check if user is authenticated
export const isAuthenticated = (): boolean => {
  return auth.currentUser !== null;
};

// Get current user
export const getCurrentUser = (): FirebaseUser | null => {
  return auth.currentUser;
};
