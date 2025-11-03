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
// NOTE: We will use the updateProfile function from AuthContext so
// the local AuthContext user state is updated immediately after
// a profile change. This avoids stale UI state where backend is
// updated but the context user is not
import { UpdateUserData } from '@/types/user';
import { ConfirmationResult, RecaptchaVerifier } from 'firebase/auth';
import toast from 'react-hot-toast';

export const useAuth = () => {
  const context = useContext(AuthContext);
  const queryClient = useQueryClient();

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  // Google Sign-In Mutation
  const googleSignIn = useMutation({
    mutationFn: signInWithGoogle,
    onSuccess: () => {
      toast.success('Signed in successfully!');
      queryClient.invalidateQueries({ queryKey: ['user'] });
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
    onSuccess: () => {
      toast.success('OTP sent successfully!');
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
      toast.success('Phone verified successfully!');
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
    onError: (error: any) => {
      toast.error(error.message || 'Invalid OTP');
    },
  });

  // Update Profile Mutation
  const updateProfile = useMutation({
    mutationFn: async (updates: UpdateUserData) => {
      // Delegate to the AuthContext updateProfile function so that
      // the context's local `user` is updated immediately.
      if (typeof context.updateProfile !== 'function') {
        throw new Error('updateProfile function not available in AuthContext');
      }
      await context.updateProfile(updates as any);
    },
    onSuccess: () => {
      toast.success('Profile updated successfully!');
      // Invalidate any queries that depend on user data
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update profile');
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

  return {
    ...context,
    googleSignIn,
    sendOTP: sendOTPMutation,
    verifyOTP: verifyOTPMutation,
    updateProfile,
    user: context.user,
    userProfile: (context as any).userProfile, // Added
    loading: (context as any).loading,
    signOut,
    setupRecaptcha,
  };
};
