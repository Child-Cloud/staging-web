/**
 * TPN Validator utilities for South African data validation
 */

export function validateSouthAfricanId(id13: string): boolean {
  if (!id13 || id13.length !== 13) return false;
  
  // Check if all digits
  if (!/^\d{13}$/.test(id13)) return false;
  
  // South African modified Luhn checksum validation
  // SA uses a modified Luhn that doubles every second digit from the RIGHT
  const digits = id13.split('').map(Number);
  let sum = 0;
  
  // Process first 12 digits - double every second digit from the right
  for (let i = 0; i < 12; i++) {
    let digit = digits[i];
    // Double every second digit from the right (positions 1,3,5,7,9,11 from left in 0-indexed)
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
  }
  
  // Calculate checksum
  const checkDigit = (10 - (sum % 10)) % 10;
  
  // Verify against the 13th digit
  return checkDigit === digits[12];
}

export function normalizeMsisdn(msisdn: string): string {
  if (!msisdn) return "";
  
  // Remove all non-digit characters
  const cleaned = msisdn.replace(/\D/g, '');
  
  // Apply normalization rules
  if (cleaned.startsWith('27') && cleaned.length === 11) {
    // Already in 27XXXXXXXXX format
    return cleaned;
  } else if (cleaned.startsWith('0') && cleaned.length === 10) {
    // Replace leading 0 with 27 (e.g., 0821234567 → 27821234567)
    return '27' + cleaned.substring(1);
  } else if (cleaned.length === 9) {
    // Prefix with 27 (e.g., 821234567 → 27821234567)
    return '27' + cleaned;
  } else {
    // Invalid format
    return "";
  }
}

export function normalizeAddress(address: {
  line1?: string;
  line2?: string; 
  line3?: string;
  postalCode?: string;
  province?: string;
}) {
  const sanitize = (text?: string): string => {
    if (!text) return "";
    
    // Strip non-alphanumeric characters except spaces, apostrophes, hyphens
    let cleaned = text.replace(/[^A-Za-z0-9' -]/g, ' ').trim();
    
    // Remove common invalid entries
    const invalidEntries = ['NA', 'AS ABOVE', 'UNKNOWN', 'N/A', 'NULL', 'NONE'];
    if (invalidEntries.some(invalid => cleaned.toUpperCase().includes(invalid))) {
      return "";
    }
    
    return cleaned;
  };

  const extractPostalCode = (text?: string): string => {
    if (!text) return "";
    const digits = text.replace(/\D/g, '');
    return digits.length >= 4 ? digits.slice(-4) : "";
  };

  return {
    address1: sanitize(address.line1),
    address2: sanitize(address.line2),
    address3: sanitize(address.line3),
    postalCode: extractPostalCode(address.postalCode),
    province: sanitize(address.province)
  };
}

export function guardForTPN(guardian: {
  idNumber?: string;
  passportNumber?: string;
  dateOfBirth?: string;
  cellNumber?: string;
}): boolean {
  // Must have normalized cell number
  const normalizedCell = normalizeMsisdn(guardian.cellNumber || "");
  if (!normalizedCell) return false;
  
  // Must have either valid SA ID OR passport + date of birth
  if (guardian.idNumber) {
    return validateSouthAfricanId(guardian.idNumber);
  } else if (guardian.passportNumber && guardian.dateOfBirth) {
    return guardian.passportNumber.trim().length > 0 && guardian.dateOfBirth.trim().length > 0;
  }
  
  return false;
}