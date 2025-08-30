import validator from 'validator';
import { promisify } from 'util';
import { resolve4, resolveMx } from 'dns';

const resolve4Async = promisify(resolve4);
const resolveMxAsync = promisify(resolveMx);

export interface EmailValidationResult {
  isValid: boolean;
  normalizedEmail?: string;
  error?: string;
  warnings?: string[];
}

export interface EmailMxCheckResult {
  hasValidMx: boolean;
  error?: string;
  mxRecords?: any[];
  hasARecord?: boolean;
}

/**
 * Normalize email address according to standard practices
 * - Convert to lowercase
 * - Trim whitespace
 * - Remove consecutive dots in domain
 * - Validate structure
 */
export function normalizeEmail(email: string): string {
  if (!email) return '';
  
  // Trim whitespace and convert to lowercase
  let normalized = email.trim().toLowerCase();
  
  // Remove multiple consecutive dots in domain part
  const atIndex = normalized.lastIndexOf('@');
  if (atIndex !== -1) {
    const localPart = normalized.substring(0, atIndex);
    let domainPart = normalized.substring(atIndex + 1);
    
    // Replace consecutive dots with single dot in domain
    domainPart = domainPart.replace(/\.{2,}/g, '.');
    
    // Remove leading/trailing dots from domain
    domainPart = domainPart.replace(/^\.+|\.+$/g, '');
    
    normalized = localPart + '@' + domainPart;
  }
  
  return normalized;
}

/**
 * Comprehensive email validation with detailed feedback
 */
export function validateEmailStructure(email: string): EmailValidationResult {
  const warnings: string[] = [];
  
  // Basic null/empty check
  if (!email || typeof email !== 'string') {
    return {
      isValid: false,
      error: 'Email address is required'
    };
  }
  
  // Normalize the email
  const normalizedEmail = normalizeEmail(email);
  
  if (!normalizedEmail) {
    return {
      isValid: false,
      error: 'Email address cannot be empty'
    };
  }
  
  // Check for basic structure using validator.js
  if (!validator.isEmail(normalizedEmail)) {
    return {
      isValid: false,
      error: 'Invalid email format',
      normalizedEmail
    };
  }
  
  // Additional structural validations
  const atIndex = normalizedEmail.lastIndexOf('@');
  if (atIndex === -1) {
    return {
      isValid: false,
      error: 'Email must contain @ symbol',
      normalizedEmail
    };
  }
  
  const localPart = normalizedEmail.substring(0, atIndex);
  const domainPart = normalizedEmail.substring(atIndex + 1);
  
  // Check for consecutive dots in local part
  if (localPart.includes('..')) {
    return {
      isValid: false,
      error: 'Email local part cannot contain consecutive dots',
      normalizedEmail
    };
  }
  
  // Check for leading/trailing dots in local part
  if (localPart.startsWith('.') || localPart.endsWith('.')) {
    return {
      isValid: false,
      error: 'Email local part cannot start or end with a dot',
      normalizedEmail
    };
  }
  
  // Check domain has at least one dot (TLD requirement)
  if (!domainPart.includes('.')) {
    return {
      isValid: false,
      error: 'Domain must include a top-level domain (e.g., .com, .org)',
      normalizedEmail
    };
  }
  
  // Check for consecutive dots in domain (should be cleaned by normalize, but double-check)
  if (domainPart.includes('..')) {
    return {
      isValid: false,
      error: 'Domain cannot contain consecutive dots',
      normalizedEmail
    };
  }
  
  // Check for leading/trailing dots in domain
  if (domainPart.startsWith('.') || domainPart.endsWith('.')) {
    return {
      isValid: false,
      error: 'Domain cannot start or end with a dot',
      normalizedEmail
    };
  }
  
  // Domain length checks
  if (domainPart.length > 253) {
    return {
      isValid: false,
      error: 'Domain name is too long',
      normalizedEmail
    };
  }
  
  // Check domain labels (parts between dots)
  const domainLabels = domainPart.split('.');
  for (const label of domainLabels) {
    if (label.length === 0) {
      return {
        isValid: false,
        error: 'Domain cannot have empty labels',
        normalizedEmail
      };
    }
    if (label.length > 63) {
      return {
        isValid: false,
        error: 'Domain label is too long (max 63 characters)',
        normalizedEmail
      };
    }
    // Check label starts and ends with alphanumeric
    if (!/^[a-zA-Z0-9]/.test(label) || !/[a-zA-Z0-9]$/.test(label)) {
      if (label !== domainLabels[domainLabels.length - 1]) { // TLD can be just letters
        warnings.push(`Domain label "${label}" should start and end with alphanumeric characters`);
      }
    }
  }
  
  // Validation passed
  return {
    isValid: true,
    normalizedEmail,
    warnings: warnings.length > 0 ? warnings : undefined
  };
}

/**
 * Perform MX record check for email domain
 * This is an expensive operation and should be used sparingly
 */
export async function checkEmailMxRecord(email: string): Promise<EmailMxCheckResult> {
  try {
    const normalizedEmail = normalizeEmail(email);
    const atIndex = normalizedEmail.lastIndexOf('@');
    
    if (atIndex === -1) {
      return {
        hasValidMx: false,
        error: 'Invalid email format - no domain found'
      };
    }
    
    const domain = normalizedEmail.substring(atIndex + 1);
    
    if (!domain) {
      return {
        hasValidMx: false,
        error: 'No domain specified'
      };
    }
    
    // First try to get MX records
    try {
      const mxRecords = await resolveMxAsync(domain);
      if (mxRecords && mxRecords.length > 0) {
        return {
          hasValidMx: true,
          mxRecords
        };
      }
    } catch (mxError) {
      // MX lookup failed, try A record as fallback
    }
    
    // If no MX records, check for A record (some servers accept mail without MX)
    try {
      const aRecords = await resolve4Async(domain);
      if (aRecords && aRecords.length > 0) {
        return {
          hasValidMx: true,
          hasARecord: true,
          mxRecords: []
        };
      }
    } catch (aError) {
      // Both MX and A lookups failed
    }
    
    return {
      hasValidMx: false,
      error: `Domain ${domain} has no mail exchange (MX) or address (A) records`
    };
    
  } catch (error) {
    return {
      hasValidMx: false,
      error: `DNS lookup failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Complete email validation including optional MX check
 */
export async function validateEmail(
  email: string, 
  options: { 
    checkMx?: boolean;
    allowWarnings?: boolean;
  } = {}
): Promise<EmailValidationResult> {
  
  // First validate structure
  const structureResult = validateEmailStructure(email);
  
  if (!structureResult.isValid) {
    return structureResult;
  }
  
  // If MX check is requested and email structure is valid
  if (options.checkMx && structureResult.normalizedEmail) {
    try {
      const mxResult = await checkEmailMxRecord(structureResult.normalizedEmail);
      
      if (!mxResult.hasValidMx) {
        return {
          isValid: false,
          error: `Email domain verification failed: ${mxResult.error}`,
          normalizedEmail: structureResult.normalizedEmail,
          warnings: structureResult.warnings
        };
      }
      
      // MX check passed, add info to warnings if available
      const warnings = [...(structureResult.warnings || [])];
      if (mxResult.hasARecord && (!mxResult.mxRecords || mxResult.mxRecords.length === 0)) {
        warnings.push('Domain has A record but no MX record - mail delivery may be limited');
      }
      
      return {
        isValid: true,
        normalizedEmail: structureResult.normalizedEmail,
        warnings: warnings.length > 0 ? warnings : undefined
      };
      
    } catch (error) {
      // MX check failed, but we can soft-fail based on options
      const warnings = [...(structureResult.warnings || [])];
      warnings.push(`Could not verify domain: ${error instanceof Error ? error.message : 'DNS lookup failed'}`);
      
      return {
        isValid: options.allowWarnings !== false, // Default to true if not specified
        normalizedEmail: structureResult.normalizedEmail,
        warnings,
        error: options.allowWarnings === false ? 'Domain verification failed' : undefined
      };
    }
  }
  
  // Return structure validation result
  return structureResult;
}