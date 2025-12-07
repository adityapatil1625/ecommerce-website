import { useContext } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AuthContext } from '@contexts/AuthContext';
import {
  signInWithGoogle,
  sendOTP,
  verifyOTP,
  signOut as firebaseSignOut,
  setupRecaptcha,
} from '@services/firebase/auth';
import { auth } from "@/config/firebase";
import { signInWithPhoneNumber, verifyBeforeUpdateEmail, updatePhoneNumber, PhoneAuthProvider, updateProfile as updateAuthProfile } from "firebase/auth";
import { updateUser } from '@services/firebase/firestore';
import { userExistsPhoneOnly } from '@services/firebase/users';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/config/firebase';

import { fetchSignInMethodsForEmail, GoogleAuthProvider } from "firebase/auth";

// NOTE: We will use the updateProfile function from AuthContext so
// the local AuthContext user state is updated immediately after
// a profile change. This avoids stale UI state where backend is
// updated but the context user is not
import { UpdateUserData } from '@/types/user';
import { ConfirmationResult, RecaptchaVerifier } from 'firebase/auth';
import toast from 'react-hot-toast';

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  
  const { refetchUser } = context;
  const queryClient = useQueryClient();

  // Google Sign-In Mutation
  const googleSignIn = useMutation({
    mutationFn: signInWithGoogle,
    onSuccess: () => {
      toast.success('Signed in successfully!');
      refetchUser();
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to sign in with Google');
    },
  });

  // Send OTP Mutation
  const sendOTPMutation = useMutation({
    mutationFn: async ({
      phoneNumber,
      recaptchaVerifier,
    }: {
      phoneNumber: string;
      recaptchaVerifier: RecaptchaVerifier;
    }) => {
      return await sendOTP(phoneNumber, recaptchaVerifier);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to send OTP');
    },
  });

  // Verify OTP Mutation
  const verifyOTPMutation = useMutation({
    mutationFn: async ({
      confirmationResult,
      otp,
    }: {
      confirmationResult: ConfirmationResult;
      otp: string;
    }) => {
      return await verifyOTP(confirmationResult, otp);
    },
    onSuccess: () => {
      refetchUser();
    },
    onError: (error: any) => {
      toast.error(error.message || 'Invalid OTP');
    },
  });

  // Check if user exists by email or phone


interface CheckUserParams {
  phoneNumber?: string;
  email?: string;
}


/**
 * Checks if a user exists in the system via Phone (Firestore) or Email (Firestore + Auth Provider).
 */
 const checkUserDocumentExists = async ({
  phoneNumber,
  email
}: CheckUserParams): Promise<boolean> => {
  try {
    // --- 1. PHONE NUMBER CHECK ---
    // In your app, phone users are strictly tied to Firestore documents.
    if (phoneNumber) {
      // Normalize phone number to last 10 digits
      const digits = phoneNumber.replace(/\D/g, '');
      const normalized = digits.slice(-10);

      if (normalized.length === 10) {
        // Check all possible formats
        const phoneFormats = [
          normalized,              // "1234567890"
          `+91${normalized}`,      // "+911234567890"
          `91${normalized}`,       // "911234567890"
        ];

        const phoneQuery = query(
          collection(db, "users"),
          where("phoneNumber", "in", phoneFormats)
        );

        const phoneSnapshot = await getDocs(phoneQuery);

        if (!phoneSnapshot.empty) {
          console.log("User found in Firestore via Phone.");
          return true;
        }
      }
    }

    // --- 2. EMAIL CHECK ---
    if (email) {
      const normalizedEmail = email.toLowerCase().trim();

      // A. Check Firestore (Primary Source of Truth)
      // This checks if they have a registered profile in your DB.
      const emailQuery = query(
        collection(db, "users"),
        where("email", "==", normalizedEmail)
      );
      const emailSnapshot = await getDocs(emailQuery);
      
      if (!emailSnapshot.empty) {
        console.log("User found in Firestore via Email.");
        return true;
      }

      // B. Check Auth Provider (Google)
      // This checks if they have ever signed in with Google, even if their Firestore profile is missing.
      try {
        const signInMethods = await fetchSignInMethodsForEmail(auth, normalizedEmail);
        
        // Check specifically for Google Provider
        if (signInMethods.includes(GoogleAuthProvider.PROVIDER_ID)) {
          console.log("User exists in Firebase Auth with Google Provider.");
          return true;
        }

        // Returns true if they have ANY account (e.g., Password)
        if (signInMethods.length > 0) {
          console.log(`User exists with methods: ${signInMethods.join(', ')}`);
          return true;
        }
      } catch (authError: any) {
        // "auth/user-not-found" is expected if they don't exist.
        // If "Email Enumeration Protection" is enabled in Console, this might fail silently.
        if (authError.code !== 'auth/user-not-found') {
             console.warn("Auth check warning:", authError.message);
        }
      }
    }

    return false;
  } catch (error) {
    console.error("Error checking user existence:", error);
    return false;
  }
};

  // Update Profile Mutation with email/phone verification
  const updateProfile = useMutation({
    mutationFn: async (data: UpdateUserData) => {
      if (!auth.currentUser || !context.user) {
        throw new Error("Not authenticated");
      }

      const currentUser = auth.currentUser;
      const currentEmail = currentUser.email;
      const currentPhone = context.user.phoneNumber;
      
      const updates: UpdateUserData = { ...data };
      const firestoreUpdates: Partial<UpdateUserData> = {};
      let emailUpdateInitiated = false;

      // Handle email update with verification
      if (data.email && data.email.toLowerCase() !== (currentEmail || "").toLowerCase()) {
        const actionCodeSettings = {
          url: `${window.location.origin}/auth/action/${context.user.uid}`,
          handleCodeInApp: true,
        };

        await verifyBeforeUpdateEmail(currentUser, data.email, actionCodeSettings);
        emailUpdateInitiated = true;
        // Remove email from immediate update - it will be updated after verification
        delete updates.email;
      } else if (data.email === null || data.email === undefined) {
        // Allow setting email to null/undefined if explicitly provided
        firestoreUpdates.email = data.email;
      } else {
        // Email unchanged, just update in Firestore if needed
        firestoreUpdates.email = data.email;
      }

      // Handle phone number update with OTP verification
      if (data.phoneNumber !== undefined) {
        // Normalize phone numbers for comparison (remove +91, keep only 10 digits)
        const normalizePhone = (phone: string | null | undefined): string => {
          if (!phone) return "";
          const digits = phone.replace(/\D/g, "");
          return digits.slice(-10);
        };
        
        const normalizedCurrentPhone = normalizePhone(currentPhone);
        const normalizedNewPhone = normalizePhone(data.phoneNumber);
        
        if (normalizedNewPhone && normalizedNewPhone !== normalizedCurrentPhone) {
          // Phone number is actually changing
          // Check if phone is already in use (exclude current user from check)
          const phoneExists = await userExistsPhoneOnly(data.phoneNumber, context.user?.uid);
          if (phoneExists) {
            throw new Error("This phone number is already registered to another account");
          }

          // Phone will be updated via OTP verification flow
          // For now, we'll throw an error to indicate OTP verification is needed
          // The RegistrationForm should handle this by showing OTP input
          throw new Error("PHONE_VERIFICATION_REQUIRED");
        } else {
          // Phone number hasn't changed (same 10 digits), just update in Firestore
          firestoreUpdates.phoneNumber = data.phoneNumber;
        }
      }

      // Handle other fields
      if (data.name !== undefined) firestoreUpdates.name = data.name;
      if (data.location !== undefined) firestoreUpdates.location = data.location;
      if (data.gender !== undefined) firestoreUpdates.gender = data.gender;
      if (data.photoURL !== undefined) firestoreUpdates.photoURL = data.photoURL;
      if (data.dateOfBirth !== undefined) firestoreUpdates.dateOfBirth = data.dateOfBirth;

      // Update Firebase Auth profile (for Google users) if name or photoURL changed
      if (data.name !== undefined || data.photoURL !== undefined) {
        const authProfileUpdates: { displayName?: string; photoURL?: string } = {};
        if (data.name !== undefined) authProfileUpdates.displayName = data.name;
        if (data.photoURL !== undefined) authProfileUpdates.photoURL = data.photoURL;
        
        if (Object.keys(authProfileUpdates).length > 0) {
          await updateAuthProfile(currentUser, authProfileUpdates);
        }
      }

      // Update Firestore for non-email/phone fields
      if (Object.keys(firestoreUpdates).length > 0) {
        await updateUser(context.user.uid, firestoreUpdates);
        // Update context - convert UpdateUserData to UserProfile format
        const profileUpdates: any = {};
        if (firestoreUpdates.name !== undefined) profileUpdates.name = firestoreUpdates.name;
        if (firestoreUpdates.location !== undefined) profileUpdates.location = firestoreUpdates.location;
        if (firestoreUpdates.gender !== undefined) profileUpdates.gender = firestoreUpdates.gender;
        if (firestoreUpdates.photoURL !== undefined) profileUpdates.photoURL = firestoreUpdates.photoURL;
        if (firestoreUpdates.dateOfBirth !== undefined) profileUpdates.dateOfBirth = firestoreUpdates.dateOfBirth;
        if (firestoreUpdates.email !== undefined && firestoreUpdates.email !== null) {
          profileUpdates.email = firestoreUpdates.email;
        }
        if (Object.keys(profileUpdates).length > 0) {
          await context.updateProfile(profileUpdates);
        }
      }

      return { firestoreUpdates, emailUpdateInitiated };
    },
    onSuccess: ({ firestoreUpdates, emailUpdateInitiated }) => {
      const hasOtherUpdates = Object.keys(firestoreUpdates).length > 0;

      if (emailUpdateInitiated && hasOtherUpdates) {
        toast.success("Verification email sent and profile details updated.");
      } else if (emailUpdateInitiated) {
        toast.success("Verification email sent. Please check your inbox.");
      } else if (hasOtherUpdates) {
        toast.success("Profile updated successfully!");
      }
      refetchUser();
    },
    onError: (error: any) => {
      if (error.message === "PHONE_VERIFICATION_REQUIRED") {
        // Don't show error - this is expected and handled by the form
        return;
      }
      toast.error(error.message || "Failed to update profile");
    },
  });


  // Sign Out Mutation
  const signOut = useMutation({
    mutationFn: firebaseSignOut,
    onSuccess: () => {
      toast.success('Signed out successfully!');
      queryClient.clear();
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to sign out');
    },
  });

  const sendEmailVerificationLink = async (newEmail: string) => {
    if (!auth.currentUser) throw new Error("Not logged in");

    await verifyBeforeUpdateEmail(auth.currentUser, newEmail);
  };

  // PHONE: send OTP for phone number update
  const sendPhoneOTPForUpdate = async (phoneNumber: string, containerId: string = "recaptcha-phone-update") => {
    if (!auth.currentUser) {
      throw new Error("Not authenticated");
    }

    const formattedPhone = phoneNumber.startsWith("+") ? phoneNumber : `+91${phoneNumber}`;

    // Check if phone is already in use (exclude current user from check)
    const phoneExists = await userExistsPhoneOnly(formattedPhone, auth.currentUser?.uid);
    if (phoneExists) {
      throw new Error("This phone number is already registered to another account");
    }

    // Setup reCAPTCHA
    const appVerifier = new RecaptchaVerifier(auth, containerId, {
      size: "invisible",
    });

    try {
      // Send OTP to the new phone number
      const confirmationResult = await signInWithPhoneNumber(auth, formattedPhone, appVerifier);
      return confirmationResult;
    } catch (error: any) {
      appVerifier.clear();
      throw error;
    }
  };


  const checkUserExists = useMutation({
    mutationFn: async ({
      phoneNumber,
      email,
    }: {
      phoneNumber?: string;
      email?: string;
    }) => {
      return await checkUserDocumentExists({ phoneNumber, email });
    },
  });

  // Verify OTP and update phone number
  const verifyOTPAndUpdatePhone = useMutation({
    mutationFn: async ({
      confirmationResult,
      otp,
      newPhoneNumber,
    }: {
      confirmationResult: ConfirmationResult;
      otp: string;
      newPhoneNumber: string;
    }) => {
      if (!auth.currentUser || !context.user) {
        throw new Error("Not authenticated");
      }

      const formattedPhone = newPhoneNumber.startsWith("+") 
        ? newPhoneNumber 
        : `+91${newPhoneNumber}`;

      // Create credential from verification ID and OTP
      const credential = PhoneAuthProvider.credential(
        confirmationResult.verificationId,
        otp
      );

      // Update phone number in Firebase Auth using the credential
      await updatePhoneNumber(auth.currentUser, credential);

      // Update phone number in Firestore
      await updateUser(context.user.uid, { phoneNumber: formattedPhone });
      await context.updateProfile({ phoneNumber: formattedPhone });

      return auth.currentUser;
    },
    onSuccess: () => {
      toast.success("Phone number updated successfully!");
      refetchUser();
    },
    onError: (error: any) => {
      if (error.code === "auth/invalid-verification-code") {
        toast.error("Invalid OTP. Please try again.");
      } else if (error.code === "auth/code-expired") {
        toast.error("OTP has expired. Please request a new one.");
      } else {
        toast.error(error.message || "Failed to verify OTP");
      }
    },
  });


  return {
    ...context,
    googleSignIn,
    sendOTP: sendOTPMutation,
    verifyOTP: verifyOTPMutation,
    updateProfile,
    user: context.user,
    userProfile: (context as any).userProfile,
    loading: (context as any).loading,
    signOut,
    setupRecaptcha,
    sendEmailVerificationLink,
    sendPhoneOTPForUpdate,
    verifyOTPAndUpdatePhone,
    checkUserExists,
  };
};


