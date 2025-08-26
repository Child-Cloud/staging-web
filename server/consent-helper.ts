import { storage } from './storage';

export interface PhotoConsent {
  parentApp: 'yes' | 'no';
  blurRequired: boolean;
  external: {
    schoolWebsite: boolean;
    facebook: boolean;
    youtube: boolean;
    newsletter: boolean;
    advertFlyer: boolean;
    newspaper: boolean;
  };
  updatedAt?: string;
  updatedBy?: string;
}

/**
 * Check if a student can be shown to parents based on their photo consent
 */
export async function canShowToParent(studentId: string): Promise<boolean> {
  try {
    const consent = await storage.getStudentPhotoConsent(studentId);
    return consent.parentApp === 'yes';
  } catch (error) {
    console.error('Error checking photo consent for student:', studentId, error);
    // Default to yes for backwards compatibility
    return true;
  }
}

/**
 * Check if a student's photos need blurring before showing to parents
 */
export async function needsBlurring(studentId: string): Promise<boolean> {
  try {
    const consent = await storage.getStudentPhotoConsent(studentId);
    return consent.blurRequired === true;
  } catch (error) {
    console.error('Error checking blur requirement for student:', studentId, error);
    // Default to false for backwards compatibility
    return false;
  }
}

/**
 * Check if a student can be shown on external channels
 */
export async function canShowOnExternalChannel(
  studentId: string, 
  channel: keyof PhotoConsent['external']
): Promise<boolean> {
  try {
    const consent = await storage.getStudentPhotoConsent(studentId);
    return consent.external[channel] === true;
  } catch (error) {
    console.error('Error checking external channel consent for student:', studentId, error);
    // Default to false for external channels
    return false;
  }
}

/**
 * Validate photo consent before media tagging
 * Returns an error message if tagging should be blocked, null if allowed
 */
export async function validateMediaTagging(studentId: string, mediaType: 'parent_app' | 'external'): Promise<string | null> {
  try {
    const consent = await storage.getStudentPhotoConsent(studentId);
    
    if (mediaType === 'parent_app' && consent.parentApp === 'no') {
      return 'This student cannot be tagged in media that appears in the parent app. Please check their media consent settings.';
    }
    
    return null; // No validation errors
  } catch (error) {
    console.error('Error validating media tagging for student:', studentId, error);
    return 'Error checking consent settings. Please try again.';
  }
}