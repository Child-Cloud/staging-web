import React, { useState, useRef, useEffect } from 'react';
import { Input } from './input';
import { cn } from '@/lib/utils';
import validator from 'validator';

interface EmailSuggestion {
  domain: string;
  display: string;
}

interface EnhancedEmailInputProps {
  id?: string;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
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

export const EnhancedEmailInput: React.FC<EnhancedEmailInputProps> = ({
  id,
  value = '',
  onChange,
  placeholder = 'Enter email address',
  className,
  disabled = false,
}) => {
  const [displayValue, setDisplayValue] = useState(value);
  const [suggestions, setSuggestions] = useState<EmailSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const [validationMessage, setValidationMessage] = useState('');
  const [typoSuggestion, setTypoSuggestion] = useState('');
  
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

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

    // Check if it's a valid email using validator.js
    const isValid = validator.isEmail(email);
    
    if (!isValid) {
      setValidationMessage('Please enter a valid email address');
    } else {
      setValidationMessage('');
    }

    // Check for domain typos
    const atIndex = email.indexOf('@');
    if (atIndex !== -1) {
      const domain = email.substring(atIndex + 1);
      const correction = DOMAIN_CORRECTIONS[domain];
      if (correction) {
        const correctedEmail = email.substring(0, atIndex + 1) + correction;
        setTypoSuggestion(`Did you mean: ${correctedEmail}?`);
      } else {
        setTypoSuggestion('');
      }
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