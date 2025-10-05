import { parseJsonSafe } from "@/lib/http";
// South African ID Number validation and utilities

/**
 * Validates a South African ID number using the Luhn checksum algorithm
 * Format: YYMMDDGGGSC where:
 * - YYMMDD: Date of birth
 * - GGG: Gender code (000-499 = female, 500-999 = male)
 * - S: Citizenship (0 = SA citizen, 1 = permanent resident)
 * - C: Checksum digit
 */
export function validateRSAIdNumber(idNumber: string): boolean {
  // Remove any spaces or formatting
  const cleanId = idNumber.replace(/\s/g, '');
  
  // Must be exactly 13 digits
  if (!/^\d{13}$/.test(cleanId)) {
    return false;
  }

  // Extract date parts
  const year = parseInt(cleanId.substring(0, 2));
  const month = parseInt(cleanId.substring(2, 4));
  const day = parseInt(cleanId.substring(4, 6));
  
  // Validate date ranges
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  
  // South African modified Luhn checksum validation
  // SA uses a modified Luhn that doubles every second digit from the RIGHT
  const digits = cleanId.split('').map(Number);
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
  const checksum = (10 - (sum % 10)) % 10;
  
  // Verify against the 13th digit
  return checksum === digits[12];
}

/**
 * Formats RSA ID number for display with visual grouping
 * Input: "1234567890123" -> Output: "123456 7890123"
 */
export function formatRSAIdForDisplay(idNumber: string): string {
  const cleanId = idNumber.replace(/\s/g, '');
  if (cleanId.length !== 13) return idNumber;
  
  return `${cleanId.substring(0, 6)} ${cleanId.substring(6)}`;
}

/**
 * Masks RSA ID number for privacy display
 * Input: "1234567890123" -> Output: "******* ****123"
 */
export function maskRSAId(idNumber: string): string {
  const cleanId = idNumber.replace(/\s/g, '');
  if (cleanId.length !== 13) return idNumber;
  
  const masked = '*'.repeat(7) + ' ' + '*'.repeat(4) + cleanId.substring(9);
  return masked;
}

/**
 * Removes formatting from ID number for database storage
 */
export function cleanIdNumber(idNumber: string): string {
  return idNumber.replace(/\s/g, '');
}

/**
 * Validates passport number format (basic check)
 */
export function validatePassportNumber(passportNumber: string): boolean {
  // Basic validation - at least 4 characters, alphanumeric
  const cleaned = passportNumber.trim();
  return cleaned.length >= 4 && /^[A-Za-z0-9]+$/.test(cleaned);
}

/**
 * Determines the identification type based on available data
 */
export function getIdentificationType(parent: { idNumber?: string; passportNumber?: string; dateOfBirth?: string }): 'rsa' | 'passport' | 'none' {
  if (parent.idNumber && validateRSAIdNumber(parent.idNumber)) {
    return 'rsa';
  }
  if (parent.passportNumber && parent.dateOfBirth) {
    return 'passport';
  }
  return 'none';
}