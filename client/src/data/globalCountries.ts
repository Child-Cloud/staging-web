// Global country list organized by regions for the "Other Country" dropdown
export const globalCountries = {
  "Africa": [
    "Algeria", "Angola", "Benin", "Botswana", "Burkina Faso", "Burundi", "Cameroon", "Cape Verde",
    "Central African Republic", "Chad", "Comoros", "Democratic Republic of the Congo", "Republic of the Congo",
    "Djibouti", "Egypt", "Equatorial Guinea", "Eritrea", "Eswatini", "Ethiopia", "Gabon", "Gambia",
    "Ghana", "Guinea", "Guinea-Bissau", "Ivory Coast", "Kenya", "Lesotho", "Liberia", "Libya",
    "Madagascar", "Malawi", "Mali", "Mauritania", "Mauritius", "Morocco", "Mozambique", "Namibia",
    "Niger", "Nigeria", "Rwanda", "São Tomé and Príncipe", "Senegal", "Seychelles", "Sierra Leone",
    "Somalia", "South Africa", "South Sudan", "Sudan", "Tanzania", "Togo", "Tunisia", "Uganda",
    "Zambia", "Zimbabwe"
  ],
  "Asia": [
    "Afghanistan", "Armenia", "Azerbaijan", "Bahrain", "Bangladesh", "Bhutan", "Brunei", "Cambodia",
    "China", "Cyprus", "Georgia", "India", "Indonesia", "Iran", "Iraq", "Israel", "Japan", "Jordan",
    "Kazakhstan", "Kuwait", "Kyrgyzstan", "Laos", "Lebanon", "Malaysia", "Maldives", "Mongolia",
    "Myanmar", "Nepal", "North Korea", "Oman", "Pakistan", "Palestine", "Philippines", "Qatar",
    "Saudi Arabia", "Singapore", "South Korea", "Sri Lanka", "Syria", "Taiwan", "Tajikistan",
    "Thailand", "Timor-Leste", "Turkey", "Turkmenistan", "United Arab Emirates", "Uzbekistan",
    "Vietnam", "Yemen"
  ],
  "Europe": [
    "Albania", "Andorra", "Austria", "Belarus", "Belgium", "Bosnia and Herzegovina", "Bulgaria",
    "Croatia", "Czech Republic", "Denmark", "Estonia", "Finland", "France", "Germany", "Greece",
    "Hungary", "Iceland", "Italy", "Kosovo", "Latvia", "Liechtenstein", "Lithuania", "Luxembourg",
    "Malta", "Moldova", "Monaco", "Montenegro", "Netherlands", "North Macedonia", "Norway", "Poland",
    "Portugal", "Romania", "Russia", "San Marino", "Serbia", "Slovakia", "Slovenia", "Spain",
    "Sweden", "Switzerland", "Ukraine", "United Kingdom", "Vatican City"
  ],
  "North America": [
    "Antigua and Barbuda", "Bahamas", "Barbados", "Belize", "Canada", "Costa Rica", "Cuba",
    "Dominica", "Dominican Republic", "El Salvador", "Grenada", "Guatemala", "Haiti", "Honduras",
    "Jamaica", "Mexico", "Nicaragua", "Panama", "Saint Kitts and Nevis", "Saint Lucia",
    "Saint Vincent and the Grenadines", "Trinidad and Tobago", "United States"
  ],
  "South America": [
    "Argentina", "Bolivia", "Brazil", "Chile", "Colombia", "Ecuador", "Guyana", "Paraguay", "Peru",
    "Suriname", "Uruguay", "Venezuela"
  ],
  "Oceania": [
    "Australia", "Fiji", "Kiribati", "Marshall Islands", "Micronesia", "Nauru", "New Zealand", "Palau",
    "Papua New Guinea", "Samoa", "Solomon Islands", "Tonga", "Tuvalu", "Vanuatu"
  ]
};

// Quick-pick priority countries that appear first in the dropdown
export const quickPickCountries = [
  "United Kingdom",
  "Australia", 
  "Canada",
  "New Zealand",
  "United States",
  "South Africa",
  "Ireland"
];

// Convert the attached timezone data to our format
export const countryTimezones = {
  "United Kingdom": [
    {"id": "Europe/London", "label": "UK (London) — GMT/BST"}
  ],
  "Australia": [
    {"id": "Australia/Sydney", "label": "New South Wales/ACT — AEST/AEDT"},
    {"id": "Australia/Melbourne", "label": "Victoria — AEST/AEDT"},
    {"id": "Australia/Brisbane", "label": "Queensland — AEST (no DST)"},
    {"id": "Australia/Adelaide", "label": "South Australia — ACST/ACDT"},
    {"id": "Australia/Darwin", "label": "Northern Territory — ACST (no DST)"},
    {"id": "Australia/Perth", "label": "Western Australia — AWST"},
    {"id": "Australia/Hobart", "label": "Tasmania — AEST/AEDT"},
    {"id": "Australia/Lord_Howe", "label": "Lord Howe Island — LHST/LHDT"}
  ],
  "Canada": [
    {"id": "America/St_Johns", "label": "Newfoundland — NST/NDT"},
    {"id": "America/Halifax", "label": "Atlantic — AST/ADT"},
    {"id": "America/Toronto", "label": "Eastern — EST/EDT"},
    {"id": "America/Winnipeg", "label": "Central — CST/CDT"},
    {"id": "America/Regina", "label": "Saskatchewan — CST (no DST)"},
    {"id": "America/Edmonton", "label": "Mountain — MST/MDT"},
    {"id": "America/Vancouver", "label": "Pacific — PST/PDT"},
    {"id": "America/Whitehorse", "label": "Yukon — MST (no DST)"}
  ],
  "New Zealand": [
    {"id": "Pacific/Auckland", "label": "New Zealand — NZST/NZDT"},
    {"id": "Pacific/Chatham", "label": "Chatham Islands — CHAST/CHADT"}
  ],
  "United States": [
    {"id": "America/New_York", "label": "Eastern — EST/EDT"},
    {"id": "America/Chicago", "label": "Central — CST/CDT"},
    {"id": "America/Denver", "label": "Mountain — MST/MDT"},
    {"id": "America/Phoenix", "label": "Arizona — MST (no DST)"},
    {"id": "America/Los_Angeles", "label": "Pacific — PST/PDT"},
    {"id": "America/Anchorage", "label": "Alaska — AKST/AKDT"},
    {"id": "Pacific/Honolulu", "label": "Hawaii — HST (no DST)"}
  ],
  "South Africa": [
    {"id": "Africa/Johannesburg", "label": "South Africa — SAST"}
  ],
  "Ireland": [
    {"id": "Europe/Dublin", "label": "Ireland — GMT/IST"}
  ]
};

// Auto-detect user's timezone
export function getUserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
}

// Check if a timezone uses DST by checking if it has different labels
export function usesDST(timezoneLabel: string): boolean {
  return timezoneLabel.includes("/") && !timezoneLabel.includes("(no DST)");
}

// Default timezone mapping for countries not in our specific list
export function getDefaultTimezoneForCountry(countryName: string): { id: string; label: string } | null {
  // Middle East and Israel
  if (countryName === "Israel") {
    return { id: "Asia/Jerusalem", label: "Israel Standard Time — IST" };
  }

  // Other Middle Eastern countries
  const middleEastCountries: Record<string, { id: string; label: string }> = {
    "Palestine": { id: "Asia/Gaza", label: "Palestine Standard Time — PST" },
    "Jordan": { id: "Asia/Amman", label: "Eastern European Time — EET" },
    "Lebanon": { id: "Asia/Beirut", label: "Eastern European Time — EET" },
    "Syria": { id: "Asia/Damascus", label: "Eastern European Time — EET" },
    "Iraq": { id: "Asia/Baghdad", label: "Arabia Standard Time — AST" },
    "Iran": { id: "Asia/Tehran", label: "Iran Standard Time — IRST" },
    "Saudi Arabia": { id: "Asia/Riyadh", label: "Arabia Standard Time — AST" },
    "United Arab Emirates": { id: "Asia/Dubai", label: "Gulf Standard Time — GST" },
    "Kuwait": { id: "Asia/Kuwait", label: "Arabia Standard Time — AST" },
    "Qatar": { id: "Asia/Qatar", label: "Arabia Standard Time — AST" },
    "Turkey": { id: "Europe/Istanbul", label: "Turkey Time — TRT" }
  };

  if (middleEastCountries[countryName]) {
    return middleEastCountries[countryName];
  }

  // African countries
  const africanCountries = [
    "Algeria", "Angola", "Benin", "Botswana", "Burkina Faso", "Burundi", "Cameroon", "Cape Verde",
    "Central African Republic", "Chad", "Comoros", "Democratic Republic of the Congo", "Republic of the Congo",
    "Djibouti", "Egypt", "Equatorial Guinea", "Eritrea", "Eswatini", "Ethiopia", "Gabon", "Gambia",
    "Ghana", "Guinea", "Guinea-Bissau", "Ivory Coast", "Kenya", "Lesotho", "Liberia", "Libya",
    "Madagascar", "Malawi", "Mali", "Mauritania", "Mauritius", "Morocco", "Mozambique", "Namibia",
    "Niger", "Nigeria", "Rwanda", "São Tomé and Príncipe", "Senegal", "Seychelles", "Sierra Leone",
    "Somalia", "South Sudan", "Sudan", "Tanzania", "Togo", "Tunisia", "Uganda", "Zambia", "Zimbabwe"
  ];

  if (africanCountries.includes(countryName)) {
    // Most of Africa uses similar timezone patterns
    if (["Morocco", "Algeria", "Tunisia"].includes(countryName)) {
      return { id: "Africa/Casablanca", label: "West Africa Time — WAT" };
    } else if (["Angola", "Namibia", "Democratic Republic of the Congo", "Republic of the Congo"].includes(countryName)) {
      return { id: "Africa/Luanda", label: "West Africa Time — WAT" };
    } else if (["Nigeria", "Niger", "Chad", "Cameroon", "Central African Republic"].includes(countryName)) {
      return { id: "Africa/Lagos", label: "West Africa Time — WAT" };
    } else if (["Kenya", "Uganda", "Tanzania", "Ethiopia", "Somalia", "Eritrea", "Djibouti"].includes(countryName)) {
      return { id: "Africa/Nairobi", label: "East Africa Time — EAT" };
    } else if (["Egypt", "Libya", "Sudan", "South Sudan"].includes(countryName)) {
      return { id: "Africa/Cairo", label: "Eastern European Time — EET" };
    } else {
      // Default for other African countries
      return { id: "Africa/Johannesburg", label: "South Africa Standard Time — SAST" };
    }
  }

  // For other regions, return null and let them handle manual timezone selection
  return null;
}