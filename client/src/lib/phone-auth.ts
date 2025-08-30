import { setLogLevel } from "firebase/app";
import { auth, RecaptchaVerifier, signInWithPhoneNumber, PhoneAuthProvider, signInWithCredential } from './firebase';
import { isValidPhoneNumber, parsePhoneNumber } from 'libphonenumber-js';
import type { ConfirmationResult } from 'firebase/auth';

// Enable Firebase debug logging
setLogLevel("debug");

export interface PhoneAuthResult {
  success: boolean;
  error?: string;
  confirmationResult?: ConfirmationResult;
  idToken?: string;
}

export interface VerifyCodeResult {
  success: boolean;
  error?: string;
  idToken?: string;
}

let verifier: RecaptchaVerifier | null = null;

// Fresh reCAPTCHA verifier with better error handling
async function freshRecaptcha(size: "normal" | "invisible" = "normal"): Promise<RecaptchaVerifier> {
  if (verifier) await verifier.clear();
  verifier = new RecaptchaVerifier(auth, "recaptcha-container", { 
    size,
    callback: () => {
      console.log('reCAPTCHA verified');
    },
    'expired-callback': () => {
      console.log('reCAPTCHA expired');
    },
    'error-callback': (error: any) => {
      console.error('reCAPTCHA error:', error);
    }
  });
  await verifier.render();
  return verifier;
}

// Setup reCAPTCHA verifier (legacy function for compatibility)
export function setupRecaptcha(elementId: string): RecaptchaVerifier {
  const recaptchaVerifier = new RecaptchaVerifier(auth, elementId, {
    size: 'normal',
    callback: () => {
      // reCAPTCHA solved, allow signInWithPhoneNumber
      console.log('reCAPTCHA verified');
    },
    'expired-callback': () => {
      console.log('reCAPTCHA expired');
    },
    'error-callback': (error: any) => {
      console.error('reCAPTCHA error:', error);
    }
  });

  return recaptchaVerifier;
}

// Improved OTP sending function with timeout
export async function sendOtp(phoneE164: string): Promise<ConfirmationResult> {
  console.log('🔄 Step 1: Creating fresh reCAPTCHA...');
  const v = await freshRecaptcha("normal"); // change to "invisible" after testing
  console.log('✅ Step 2: reCAPTCHA ready, sending OTP...');
  
  // Add timeout wrapper to prevent hanging
  const result = await Promise.race([
    signInWithPhoneNumber(auth, phoneE164, v),
    new Promise((_, reject) => 
      setTimeout(() => {
        console.log('❌ Step 3: Timeout reached!');
        reject(new Error('Request timeout. Please try again.'));
      }, 30000)
    )
  ]) as ConfirmationResult;
  
  console.log('✅ Step 3: OTP sent successfully!');
  return result;
}

// Send SMS OTP to phone number
export async function sendPhoneOTP(
  phoneNumber: string, 
  countryCode: string,
  recaptchaVerifier: RecaptchaVerifier
): Promise<PhoneAuthResult> {
  try {
    // Validate phone number format
    if (!isValidPhoneNumber(phoneNumber, countryCode as any)) {
      return {
        success: false,
        error: 'Enter a valid mobile number for selected country.'
      };
    }

    // Parse to E.164 format
    const parsedNumber = parsePhoneNumber(phoneNumber, countryCode as any);
    if (!parsedNumber) {
      return {
        success: false,
        error: 'Unable to parse phone number.'
      };
    }

    const e164Number = parsedNumber.format('E.164');
    console.log('Sending OTP to:', e164Number);

    // Send SMS via Firebase with timeout
    const confirmationResult = await Promise.race([
      signInWithPhoneNumber(auth, e164Number, recaptchaVerifier),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout. Please try again.')), 30000)
      )
    ]) as any;
    
    return {
      success: true,
      confirmationResult
    };
  } catch (error: any) {
    console.error('Send OTP error:', error);
    console.error('Error details:', {
      code: error?.code,
      message: error?.message,
      stack: error?.stack,
      name: error?.name
    });
    
    // Map Firebase errors to user-friendly messages
    let errorMessage = 'Failed to send verification code. Please try again.';
    
    if (error.code) {
      switch (error.code) {
        case 'auth/invalid-phone-number':
          errorMessage = 'Enter a valid mobile number for selected country.';
          break;
        case 'auth/missing-phone-number':
          errorMessage = 'Phone number is required.';
          break;
        case 'auth/quota-exceeded':
          errorMessage = 'Too many attempts. Try later.';
          break;
        case 'auth/captcha-check-failed':
          errorMessage = 'Security check failed. Please refresh and try again.';
          break;
        case 'auth/phone-number-already-exists':
          errorMessage = 'This number is already in use.';
          break;
        case 'auth/invalid-verification-code':
          errorMessage = 'Invalid verification code.';
          break;
        case 'auth/code-expired':
          errorMessage = 'Verification code expired. Request a new one.';
          break;
        case 'auth/too-many-requests':
          errorMessage = 'Too many attempts. Try later.';
          break;
        case 'auth/network-request-failed':
          errorMessage = 'Network connection failed. Please check your internet connection and try again.';
          break;
        case 'auth/internal-error':
          errorMessage = 'Authentication service temporarily unavailable. Please try again in a few minutes.';
          break;
        case 'auth/web-storage-unsupported':
          errorMessage = 'Your browser doesn\'t support phone authentication. Please use email login instead.';
          break;
        default:
          // For development environment issues
          if (error.message && error.message.includes('Failed to fetch')) {
            errorMessage = 'Phone authentication is temporarily unavailable. Please use email login or try again later.';
          } else {
            errorMessage = error.message || errorMessage;
          }
      }
    } else if (error.message && error.message.includes('Failed to fetch')) {
      // Handle generic network failures
      errorMessage = 'Phone authentication is temporarily unavailable. Please use email login or try again later.';
    }

    return {
      success: false,
      error: errorMessage
    };
  }
}

// Verify OTP code
export async function verifyPhoneOTP(
  confirmationResult: ConfirmationResult, 
  code: string
): Promise<VerifyCodeResult> {
  try {
    // Verify the SMS code
    const result = await confirmationResult.confirm(code);
    
    // Get the Firebase ID token
    const idToken = await result.user.getIdToken();
    
    return {
      success: true,
      idToken
    };
  } catch (error: any) {
    console.error('Verify OTP error:', error);
    
    let errorMessage = 'Incorrect code. Try again.';
    
    if (error.code) {
      switch (error.code) {
        case 'auth/invalid-verification-code':
          errorMessage = 'Incorrect code. Try again.';
          break;
        case 'auth/code-expired':
          errorMessage = 'Verification code expired. Request a new one.';
          break;
        case 'auth/session-expired':
          errorMessage = 'Session expired. Please start again.';
          break;
        default:
          errorMessage = error.message || errorMessage;
      }
    }

    return {
      success: false,
      error: errorMessage
    };
  }
}

// Alternative method using verification ID (for resend scenarios)
export async function verifyPhoneWithCredential(
  verificationId: string, 
  code: string
): Promise<VerifyCodeResult> {
  try {
    const credential = PhoneAuthProvider.credential(verificationId, code);
    const result = await signInWithCredential(auth, credential);
    
    const idToken = await result.user.getIdToken();
    
    return {
      success: true,
      idToken
    };
  } catch (error: any) {
    console.error('Verify credential error:', error);
    
    let errorMessage = 'Incorrect code. Try again.';
    
    if (error.code) {
      switch (error.code) {
        case 'auth/invalid-verification-code':
          errorMessage = 'Incorrect code. Try again.';
          break;
        case 'auth/code-expired':
          errorMessage = 'Verification code expired. Request a new one.';
          break;
        default:
          errorMessage = error.message || errorMessage;
      }
    }

    return {
      success: false,
      error: errorMessage
    };
  }
}