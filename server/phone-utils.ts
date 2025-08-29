import { parsePhoneNumber, isValidPhoneNumber, CountryCode } from 'libphonenumber-js';

export interface PhoneValidationResult {
  isValid: boolean;
  phoneE164?: string;
  countryIso2?: string;
  error?: string;
}

export interface PhoneFormatResult {
  raw: string;
  e164: string;
  national: string;
  international: string;
  countryIso2: string;
}

/**
 * Validates and formats a phone number to E.164 format
 * @param phoneRaw - Raw phone input from user
 * @param countryIso2 - Country code (e.g., 'ZA', 'US', 'GB')
 * @returns PhoneValidationResult with validation status and formatted number
 */
export function validatePhoneNumber(phoneRaw: string, countryIso2: string): PhoneValidationResult {
  try {
    // Normalize input - trim and remove any characters except digits and +
    const normalizedInput = phoneRaw.trim().replace(/[^\d+]/g, '');
    
    // Reject if multiple + signs or + not at the beginning
    const plusCount = (normalizedInput.match(/\+/g) || []).length;
    if (plusCount > 1 || (plusCount === 1 && !normalizedInput.startsWith('+'))) {
      return {
        isValid: false,
        error: 'Invalid format: only one + allowed at the beginning'
      };
    }

    // Reject if any non-digit, non-+ characters remain
    if (!/^[\d+]*$/.test(normalizedInput)) {
      return {
        isValid: false,
        error: 'Only digits and + are allowed'
      };
    }

    // Parse the phone number with the provided country
    const phoneNumber = parsePhoneNumber(normalizedInput, countryIso2.toUpperCase() as CountryCode);
    
    if (!phoneNumber) {
      return {
        isValid: false,
        error: `Invalid phone number for ${countryIso2.toUpperCase()}`
      };
    }

    // Validate the phone number
    if (!phoneNumber.isValid()) {
      return {
        isValid: false,
        error: `Invalid phone number for ${countryIso2.toUpperCase()}`
      };
    }

    return {
      isValid: true,
      phoneE164: phoneNumber.format('E.164'),
      countryIso2: phoneNumber.country || countryIso2.toUpperCase()
    };

  } catch (error) {
    return {
      isValid: false,
      error: error instanceof Error ? error.message : 'Invalid phone number format'
    };
  }
}

/**
 * Formats a valid E.164 phone number for display purposes
 * @param phoneE164 - Phone number in E.164 format
 * @returns PhoneFormatResult with various formatted versions
 */
export function formatPhoneForDisplay(phoneE164: string): PhoneFormatResult | null {
  try {
    const phoneNumber = parsePhoneNumber(phoneE164);
    
    if (!phoneNumber || !phoneNumber.isValid()) {
      return null;
    }

    return {
      raw: phoneE164,
      e164: phoneNumber.format('E.164'),
      national: phoneNumber.formatNational(),
      international: phoneNumber.formatInternational(),
      countryIso2: phoneNumber.country || ''
    };
  } catch (error) {
    return null;
  }
}

/**
 * Checks if a phone number is valid for any country (without specifying country)
 * @param phoneRaw - Raw phone input
 * @returns boolean indicating validity
 */
export function isValidPhoneGlobal(phoneRaw: string): boolean {
  try {
    const normalizedInput = phoneRaw.trim().replace(/[^\d+]/g, '');
    return isValidPhoneNumber(normalizedInput);
  } catch {
    return false;
  }
}

/**
 * Gets example phone number for a country
 * @param countryIso2 - Country code
 * @returns Example phone number string
 */
export function getPhoneExample(countryIso2: string): string {
  const examples: Record<string, string> = {
    'ZA': '0821234567 → +27821234567',
    'US': '(415) 555-2671 → +14155552671', 
    'GB': '07400 123456 → +447400123456',
    'AU': '0412 345 678 → +61412345678',
    'CA': '(416) 555-0123 → +14165550123'
  };
  
  return examples[countryIso2.toUpperCase()] || 'Enter your phone number';
}

/**
 * Common country list for phone picker
 */
export const PHONE_COUNTRIES = [
  { code: 'ZA', name: 'South Africa', dialCode: '+27' },
  { code: 'US', name: 'United States', dialCode: '+1' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44' },
  { code: 'AU', name: 'Australia', dialCode: '+61' },
  { code: 'CA', name: 'Canada', dialCode: '+1' },
  { code: 'DE', name: 'Germany', dialCode: '+49' },
  { code: 'FR', name: 'France', dialCode: '+33' },
  { code: 'IT', name: 'Italy', dialCode: '+39' },
  { code: 'ES', name: 'Spain', dialCode: '+34' },
  { code: 'NL', name: 'Netherlands', dialCode: '+31' },
  { code: 'BE', name: 'Belgium', dialCode: '+32' },
  { code: 'CH', name: 'Switzerland', dialCode: '+41' },
  { code: 'AT', name: 'Austria', dialCode: '+43' },
  { code: 'SE', name: 'Sweden', dialCode: '+46' },
  { code: 'NO', name: 'Norway', dialCode: '+47' },
  { code: 'DK', name: 'Denmark', dialCode: '+45' },
  { code: 'FI', name: 'Finland', dialCode: '+358' },
  { code: 'IE', name: 'Ireland', dialCode: '+353' },
  { code: 'PT', name: 'Portugal', dialCode: '+351' },
  { code: 'GR', name: 'Greece', dialCode: '+30' },
];