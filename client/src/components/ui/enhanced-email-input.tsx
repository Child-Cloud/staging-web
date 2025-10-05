import { parseJsonSafe } from "@/lib/http";
import React, { useState, useRef, useEffect } from 'react';
import { Input } from './input';
import { cn } from '@/lib/utils';
import validator from 'validator';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { Button } from './button';

interface EmailSuggestion {
  domain: string;
  display: string;
}

interface EmailStatus {
  status: string;
  reason?: string;
  bounceCount: number;
  lastEventAt?: string;
  canReactivate: boolean;
  isSuppressed: boolean;
}

interface EnhancedEmailInputProps {
  id?: string;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  showEmailStatus?: boolean; // New prop to enable status checking
  onEmailReactivated?: () => void; // Callback for when email is reactivated
}

// Common domain suggestions
const COMMON_DOMAINS = [
  { domain: 'gmail.com', display: 'Gmail' },
  { domain: 'outlook.com', display: 'Outlook' },
  { domain: 'icloud.com', display: 'iCloud' },
  { domain: 'yahoo.com', display: 'Yahoo' },
  { domain: 'live.com', display: 'Live' },
  { domain: 'hotmail.com', display: 'Hotmail' },
  { domain: 'co.za', display: 'South Africa' },
  { domain: 'edu', display: 'Education' },
  { domain: 'org', display: 'Organization' },
  { domain: 'ac.za', display: 'Academic (SA)' },
];

// Domain typo corrections
const DOMAIN_CORRECTIONS: Record<string, string> = {
  'gmai.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmil.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gnail.co': 'gmail.com',
  'gnail.con': 'gmail.com',
  'outlok.com': 'outlook.com',
  'outllok.com': 'outlook.com',
  'outlook.co': 'outlook.com',
  'outlok.co': 'outlook.com',
  'yahooo.com': 'yahoo.com',
  'yaho.com': 'yahoo.com',
  'yahoo.co': 'yahoo.com',
  'iclod.com': 'icloud.com',
  'icloud.co': 'icloud.com',
  'hotmal.com': 'hotmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmail.co': 'hotmail.com',
};

// Valid TLD list (most common ones)
const VALID_TLDS = new Set([
  'com', 'org', 'net', 'edu', 'gov', 'mil', 'int',
  'co.za', 'ac.za', 'org.za', 'net.za', 'gov.za',
  'co.uk', 'org.uk', 'ac.uk', 'gov.uk',
  'co', 'io', 'me', 'info', 'biz', 'tv', 'cc',
  'us', 'ca', 'au', 'de', 'fr', 'jp', 'in', 'br'
]);

// Check if domain has valid TLD
const hasValidTLD = (domain: string): boolean => {
  const parts = domain.split('.');
  if (parts.length < 2) return false;
  
  // Check for common two-part TLDs like co.za
  if (parts.length >= 3) {
    const twoPartTLD = parts.slice(-2).join('.');
    if (VALID_TLDS.has(twoPartTLD)) return true;
  }
  
  // Check for single TLD
  const tld = parts[parts.length - 1];
  return VALID_TLDS.has(tld);
};

export const EnhancedEmailInput: React.FC<EnhancedEmailInputProps> = ({
  id,
  value = '',
  onChange,
  placeholder = 'Enter email address',
  className,
  disabled = false,
  showEmailStatus = false,
  onEmailReactivated,
}) => {
  const [displayValue, setDisplayValue] = useState(value);
  const [suggestions, setSuggestions] = useState<EmailSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const [validationMessage, setValidationMessage] = useState('');
  const [typoSuggestion, setTypoSuggestion] = useState('');
  
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Email status checking - only check status for truly valid emails
  const isValidEmail = (() => {
    if (!validator.isEmail(value)) return false;
    const atIndex = value.indexOf('@');
    if (atIndex === -1) return false;
    const domain = value.substring(atIndex + 1);
    return hasValidTLD(domain);
  })();
  
  const shouldCheckStatus = showEmailStatus && isValidEmail && value.length > 0 && !validationMessage;
  
  const { data: emailStatus, isLoading: isLoadingStatus, refetch: refetchStatus } = useQuery<EmailStatus>({
    queryKey: ['/api/email-status', value],
    enabled: shouldCheckStatus,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Email reactivation
  const [isReactivating, setIsReactivating] = useState(false);
  
  const handleReactivateEmail = async () => {
    if (!emailStatus?.isSuppressed || !isValidEmail) return;
    
    setIsReactivating(true);
    try {
      const response = await fetch(`/api/email-status/${encodeURIComponent(value)}/reactivate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        await refetchStatus();
        onEmailReactivated?.();
      }
    } catch (error) {
      console.error('Failed to reactivate email:', error);
    } finally {
      setIsReactivating(false);
    }
  };

  // Update display value when value prop changes
  useEffect(() => {
    setDisplayValue(value);
  }, [value]);

  // Clean and validate email
  const cleanEmail = (email: string): string => {
    // Trim whitespace
    let cleaned = email.trim();
    
    // Block spaces and quotes in the middle
    cleaned = cleaned.replace(/[\s"']/g, '');
    
    // Ensure only one @ symbol
    const atCount = (cleaned.match(/@/g) || []).length;
    if (atCount > 1) {
      // Keep only the first @ and remove the rest
      const firstAtIndex = cleaned.indexOf('@');
      cleaned = cleaned.substring(0, firstAtIndex + 1) + cleaned.substring(firstAtIndex + 1).replace(/@/g, '');
    }
    
    // Lowercase domain part only
    const atIndex = cleaned.indexOf('@');
    if (atIndex !== -1) {
      const localPart = cleaned.substring(0, atIndex);
      const domainPart = cleaned.substring(atIndex + 1).toLowerCase();
      cleaned = localPart + '@' + domainPart;
    }
    
    return cleaned;
  };

  // Validate email and provide suggestions
  const validateAndSuggest = (email: string) => {
    if (!email) {
      setValidationMessage('');
      setTypoSuggestion('');
      return;
    }

    // First check basic email format with validator.js
    const isValidFormat = validator.isEmail(email);
    
    // Additional domain validation
    const atIndex = email.indexOf('@');
    let isValid = isValidFormat;
    
    if (isValidFormat && atIndex !== -1) {
      const domain = email.substring(atIndex + 1);
      const hasValidDomain = hasValidTLD(domain);
      
      if (!hasValidDomain) {
        isValid = false;
        // Check if there's a typo correction available
        const correction = DOMAIN_CORRECTIONS[domain];
        if (correction) {
          const correctedEmail = email.substring(0, atIndex + 1) + correction;
          setTypoSuggestion(`Did you mean: ${correctedEmail}?`);
          setValidationMessage('Invalid domain - see suggestion below');
        } else {
          setTypoSuggestion('');
          setValidationMessage('Invalid domain - please check the domain name');
        }
      } else {
        // Check for domain typos even with valid TLD
        const correction = DOMAIN_CORRECTIONS[domain];
        if (correction) {
          const correctedEmail = email.substring(0, atIndex + 1) + correction;
          setTypoSuggestion(`Did you mean: ${correctedEmail}?`);
          setValidationMessage('');
        } else {
          setTypoSuggestion('');
          setValidationMessage('');
        }
      }
    } else if (!isValidFormat) {
      setValidationMessage('Please enter a valid email address');
      setTypoSuggestion('');
    }
  };

  // Generate domain suggestions
  const generateSuggestions = (input: string): EmailSuggestion[] => {
    const atIndex = input.lastIndexOf('@');
    if (atIndex === -1) return [];
    
    const localPart = input.substring(0, atIndex);
    const domainQuery = input.substring(atIndex + 1).toLowerCase();
    
    if (!localPart || domainQuery.length === 0) return [];
    
    return COMMON_DOMAINS
      .filter(({ domain }) => domain.toLowerCase().startsWith(domainQuery))
      .slice(0, 8)
      .map(({ domain, display }) => ({
        domain: `${localPart}@${domain}`,
        display: `${localPart}@${domain} (${display})`,
      }));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    const cleanedValue = cleanEmail(rawValue);
    
    setDisplayValue(cleanedValue);
    onChange?.(cleanedValue);
    
    // Generate suggestions for autocomplete
    const newSuggestions = generateSuggestions(cleanedValue);
    setSuggestions(newSuggestions);
    setShowSuggestions(newSuggestions.length > 0);
    setSelectedSuggestionIndex(-1);
    
    // Validate email
    validateAndSuggest(cleanedValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) return;
    
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedSuggestionIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedSuggestionIndex(prev => 
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
        break;
      case 'Enter':
      case 'Tab':
        if (selectedSuggestionIndex >= 0) {
          e.preventDefault();
          const selectedSuggestion = suggestions[selectedSuggestionIndex];
          setDisplayValue(selectedSuggestion.domain);
          onChange?.(selectedSuggestion.domain);
          setShowSuggestions(false);
          setSelectedSuggestionIndex(-1);
          validateAndSuggest(selectedSuggestion.domain);
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        setSelectedSuggestionIndex(-1);
        break;
    }
  };

  const handleSuggestionClick = (suggestion: EmailSuggestion) => {
    setDisplayValue(suggestion.domain);
    onChange?.(suggestion.domain);
    setShowSuggestions(false);
    setSelectedSuggestionIndex(-1);
    validateAndSuggest(suggestion.domain);
    inputRef.current?.focus();
  };

  const handleTypoSuggestionClick = () => {
    if (typoSuggestion) {
      const correctedEmail = typoSuggestion.replace('Did you mean: ', '').replace('?', '');
      setDisplayValue(correctedEmail);
      onChange?.(correctedEmail);
      setTypoSuggestion('');
      validateAndSuggest(correctedEmail);
      inputRef.current?.focus();
    }
  };

  const handleBlur = () => {
    // Delay hiding suggestions to allow for clicks
    setTimeout(() => {
      setShowSuggestions(false);
      setSelectedSuggestionIndex(-1);
    }, 150);
  };

  const handleFocus = () => {
    if (suggestions.length > 0) {
      setShowSuggestions(true);
    }
  };

  return (
    <div className="relative">
      <Input
        ref={inputRef}
        id={id}
        type="email"
        value={displayValue}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        onFocus={handleFocus}
        placeholder={placeholder}
        className={cn(
          className,
          validationMessage && 'border-red-500 focus:border-red-500 focus:ring-red-500'
        )}
        disabled={disabled}
        autoComplete="email"
        spellCheck={false}
      />
      
      {/* Validation Message */}
      {validationMessage && (
        <p className="text-sm text-red-600 mt-1">{validationMessage}</p>
      )}
      
      {/* Typo Suggestion */}
      {typoSuggestion && (
        <div className="mt-1">
          <button
            type="button"
            onClick={handleTypoSuggestionClick}
            className="text-sm text-blue-600 hover:text-blue-800 hover:underline"
          >
            {typoSuggestion}
          </button>
        </div>
      )}

      {/* Email Status Warning */}
      {showEmailStatus && shouldCheckStatus && (
        <div className="mt-2">
          {isLoadingStatus && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span>Checking email status...</span>
            </div>
          )}
          
          {emailStatus && emailStatus.isSuppressed && (
            <div className="flex items-start gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
              <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <div className="text-sm font-medium text-yellow-800">
                  Email delivery issue detected
                </div>
                <div className="text-sm text-yellow-700 mt-1">
                  {emailStatus.status === 'bounced' && (
                    <>This email has bounced {emailStatus.bounceCount} time(s). {emailStatus.reason && `Reason: ${emailStatus.reason}`}</>
                  )}
                  {emailStatus.status === 'blocked' && (
                    <>This email is blocked by the recipient's email provider. {emailStatus.reason && `Reason: ${emailStatus.reason}`}</>
                  )}
                  {emailStatus.status === 'invalid' && (
                    <>This email address appears to be invalid or does not exist.</>
                  )}
                  {emailStatus.status === 'spam_reported' && (
                    <>This email has been marked as spam by the recipient.</>
                  )}
                  {emailStatus.status === 'unsubscribed' && (
                    <>This email has unsubscribed from receiving messages.</>
                  )}
                </div>
                {emailStatus.canReactivate && (
                  <div className="mt-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleReactivateEmail}
                      disabled={isReactivating}
                      className="text-xs"
                    >
                      {isReactivating ? (
                        <>
                          <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                          Reactivating...
                        </>
                      ) : (
                        <>Try Reactivate</>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {emailStatus && !emailStatus.isSuppressed && emailStatus.status === 'active' && (
            <div className="flex items-center gap-2 text-sm text-green-600">
              <CheckCircle className="h-4 w-4" />
              <span>Email deliverability looks good</span>
            </div>
          )}
          
          {emailStatus && emailStatus.status === 'unknown' && (
            <div className="flex items-center gap-2 text-sm text-green-600">
              <CheckCircle className="h-4 w-4" />
              <span>Email looks good - ready to send</span>
            </div>
          )}
        </div>
      )}
      
      {/* Domain Suggestions Dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div
          ref={suggestionsRef}
          className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto"
        >
          {suggestions.map((suggestion, index) => (
            <button
              key={suggestion.domain}
              type="button"
              onClick={() => handleSuggestionClick(suggestion)}
              className={cn(
                'w-full px-3 py-2 text-left text-sm hover:bg-gray-100 border-0 bg-transparent focus:bg-gray-100 focus:outline-none',
                index === selectedSuggestionIndex && 'bg-blue-50 text-blue-700'
              )}
            >
              <div className="font-medium">{suggestion.domain}</div>
              {suggestion.display !== suggestion.domain && (
                <div className="text-xs text-gray-500">{suggestion.display}</div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};