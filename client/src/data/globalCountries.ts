import { parseJsonSafe } from "@/lib/http";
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

// Comprehensive timezone mapping for all countries
export function getDefaultTimezoneForCountry(countryName: string): { id: string; label: string } | null {
  const countryTimezones: Record<string, { id: string; label: string }> = {
    // Europe
    "Belgium": { id: "Europe/Brussels", label: "Central European Time — CET" },
    "Netherlands": { id: "Europe/Brussels", label: "Central European Time — CET" },
    "Germany": { id: "Europe/Berlin", label: "Central European Time — CET" },
    "France": { id: "Europe/Paris", label: "Central European Time — CET" },
    "Spain": { id: "Europe/Madrid", label: "Central European Time — CET" },
    "Italy": { id: "Europe/Rome", label: "Central European Time — CET" },
    "Switzerland": { id: "Europe/Zurich", label: "Central European Time — CET" },
    "Austria": { id: "Europe/Vienna", label: "Central European Time — CET" },
    "Czech Republic": { id: "Europe/Prague", label: "Central European Time — CET" },
    "Poland": { id: "Europe/Warsaw", label: "Central European Time — CET" },
    "Hungary": { id: "Europe/Budapest", label: "Central European Time — CET" },
    "Slovakia": { id: "Europe/Prague", label: "Central European Time — CET" },
    "Slovenia": { id: "Europe/Ljubljana", label: "Central European Time — CET" },
    "Croatia": { id: "Europe/Zagreb", label: "Central European Time — CET" },
    "Serbia": { id: "Europe/Belgrade", label: "Central European Time — CET" },
    "Bosnia and Herzegovina": { id: "Europe/Sarajevo", label: "Central European Time — CET" },
    "Montenegro": { id: "Europe/Podgorica", label: "Central European Time — CET" },
    "North Macedonia": { id: "Europe/Skopje", label: "Central European Time — CET" },
    "Albania": { id: "Europe/Tirane", label: "Central European Time — CET" },
    "Denmark": { id: "Europe/Copenhagen", label: "Central European Time — CET" },
    "Norway": { id: "Europe/Oslo", label: "Central European Time — CET" },
    "Sweden": { id: "Europe/Stockholm", label: "Central European Time — CET" },
    "Finland": { id: "Europe/Helsinki", label: "Eastern European Time — EET" },
    "Estonia": { id: "Europe/Tallinn", label: "Eastern European Time — EET" },
    "Latvia": { id: "Europe/Riga", label: "Eastern European Time — EET" },
    "Lithuania": { id: "Europe/Vilnius", label: "Eastern European Time — EET" },
    "Greece": { id: "Europe/Athens", label: "Eastern European Time — EET" },
    "Bulgaria": { id: "Europe/Sofia", label: "Eastern European Time — EET" },
    "Romania": { id: "Europe/Bucharest", label: "Eastern European Time — EET" },
    "Moldova": { id: "Europe/Chisinau", label: "Eastern European Time — EET" },
    "Ukraine": { id: "Europe/Kiev", label: "Eastern European Time — EET" },
    "Belarus": { id: "Europe/Minsk", label: "Moscow Time — MSK" },
    "Russia": { id: "Europe/Moscow", label: "Moscow Time — MSK" },
    "Portugal": { id: "Europe/Lisbon", label: "Western European Time — WET" },
    "Iceland": { id: "Atlantic/Reykjavik", label: "Greenwich Mean Time — GMT" },
    "Malta": { id: "Europe/Malta", label: "Central European Time — CET" },
    "Cyprus": { id: "Asia/Nicosia", label: "Eastern European Time — EET" },
    "Luxembourg": { id: "Europe/Luxembourg", label: "Central European Time — CET" },
    "Monaco": { id: "Europe/Monaco", label: "Central European Time — CET" },
    "Liechtenstein": { id: "Europe/Vaduz", label: "Central European Time — CET" },
    "San Marino": { id: "Europe/San_Marino", label: "Central European Time — CET" },
    "Vatican City": { id: "Europe/Vatican", label: "Central European Time — CET" },
    "Andorra": { id: "Europe/Andorra", label: "Central European Time — CET" },

    // Middle East
    "Israel": { id: "Asia/Jerusalem", label: "Israel Standard Time — IST" },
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
    "Bahrain": { id: "Asia/Bahrain", label: "Arabia Standard Time — AST" },
    "Oman": { id: "Asia/Muscat", label: "Gulf Standard Time — GST" },
    "Yemen": { id: "Asia/Aden", label: "Arabia Standard Time — AST" },
    "Turkey": { id: "Europe/Istanbul", label: "Turkey Time — TRT" },

    // Asia
    "China": { id: "Asia/Shanghai", label: "China Standard Time — CST" },
    "Japan": { id: "Asia/Tokyo", label: "Japan Standard Time — JST" },
    "South Korea": { id: "Asia/Seoul", label: "Korea Standard Time — KST" },
    "North Korea": { id: "Asia/Pyongyang", label: "Pyongyang Time — PYT" },
    "India": { id: "Asia/Kolkata", label: "India Standard Time — IST" },
    "Pakistan": { id: "Asia/Karachi", label: "Pakistan Standard Time — PKT" },
    "Bangladesh": { id: "Asia/Dhaka", label: "Bangladesh Standard Time — BST" },
    "Sri Lanka": { id: "Asia/Colombo", label: "Sri Lanka Standard Time — SLST" },
    "Nepal": { id: "Asia/Kathmandu", label: "Nepal Time — NPT" },
    "Bhutan": { id: "Asia/Thimphu", label: "Bhutan Time — BTT" },
    "Myanmar": { id: "Asia/Yangon", label: "Myanmar Time — MMT" },
    "Thailand": { id: "Asia/Bangkok", label: "Indochina Time — ICT" },
    "Vietnam": { id: "Asia/Ho_Chi_Minh", label: "Indochina Time — ICT" },
    "Cambodia": { id: "Asia/Phnom_Penh", label: "Indochina Time — ICT" },
    "Laos": { id: "Asia/Vientiane", label: "Indochina Time — ICT" },
    "Malaysia": { id: "Asia/Kuala_Lumpur", label: "Malaysia Time — MYT" },
    "Singapore": { id: "Asia/Singapore", label: "Singapore Standard Time — SGT" },
    "Indonesia": { id: "Asia/Jakarta", label: "Western Indonesia Time — WIB" },
    "Philippines": { id: "Asia/Manila", label: "Philippine Standard Time — PST" },
    "Mongolia": { id: "Asia/Ulaanbaatar", label: "Ulaanbaatar Time — ULAT" },
    "Kazakhstan": { id: "Asia/Almaty", label: "Almaty Time — ALMT" },
    "Uzbekistan": { id: "Asia/Tashkent", label: "Uzbekistan Standard Time — UZT" },
    "Kyrgyzstan": { id: "Asia/Bishkek", label: "Kyrgyzstan Time — KGT" },
    "Tajikistan": { id: "Asia/Dushanbe", label: "Tajikistan Time — TJT" },
    "Turkmenistan": { id: "Asia/Ashgabat", label: "Turkmenistan Standard Time — TMT" },
    "Afghanistan": { id: "Asia/Kabul", label: "Afghanistan Time — AFT" },
    "Armenia": { id: "Asia/Yerevan", label: "Armenia Time — AMT" },
    "Azerbaijan": { id: "Asia/Baku", label: "Azerbaijan Time — AZT" },
    "Georgia": { id: "Asia/Tbilisi", label: "Georgia Standard Time — GET" },

    // Africa
    "Egypt": { id: "Africa/Cairo", label: "Eastern European Time — EET" },
    "Libya": { id: "Africa/Tripoli", label: "Eastern European Time — EET" },
    "Sudan": { id: "Africa/Khartoum", label: "Central Africa Time — CAT" },
    "South Sudan": { id: "Africa/Juba", label: "Central Africa Time — CAT" },
    "Ethiopia": { id: "Africa/Addis_Ababa", label: "East Africa Time — EAT" },
    "Somalia": { id: "Africa/Mogadishu", label: "East Africa Time — EAT" },
    "Kenya": { id: "Africa/Nairobi", label: "East Africa Time — EAT" },
    "Uganda": { id: "Africa/Kampala", label: "East Africa Time — EAT" },
    "Tanzania": { id: "Africa/Dar_es_Salaam", label: "East Africa Time — EAT" },
    "Rwanda": { id: "Africa/Kigali", label: "Central Africa Time — CAT" },
    "Burundi": { id: "Africa/Bujumbura", label: "Central Africa Time — CAT" },
    "Djibouti": { id: "Africa/Djibouti", label: "East Africa Time — EAT" },
    "Eritrea": { id: "Africa/Asmera", label: "East Africa Time — EAT" },
    "Nigeria": { id: "Africa/Lagos", label: "West Africa Time — WAT" },
    "Niger": { id: "Africa/Niamey", label: "West Africa Time — WAT" },
    "Chad": { id: "Africa/Ndjamena", label: "West Africa Time — WAT" },
    "Cameroon": { id: "Africa/Douala", label: "West Africa Time — WAT" },
    "Central African Republic": { id: "Africa/Bangui", label: "West Africa Time — WAT" },
    "Angola": { id: "Africa/Luanda", label: "West Africa Time — WAT" },
    "Namibia": { id: "Africa/Windhoek", label: "Central Africa Time — CAT" },
    "Botswana": { id: "Africa/Gaborone", label: "Central Africa Time — CAT" },
    "Zimbabwe": { id: "Africa/Harare", label: "Central Africa Time — CAT" },
    "Zambia": { id: "Africa/Lusaka", label: "Central Africa Time — CAT" },
    "Malawi": { id: "Africa/Blantyre", label: "Central Africa Time — CAT" },
    "Mozambique": { id: "Africa/Maputo", label: "Central Africa Time — CAT" },
    "Madagascar": { id: "Africa/Antananarivo", label: "East Africa Time — EAT" },
    "Mauritius": { id: "Indian/Mauritius", label: "Mauritius Time — MUT" },
    "Seychelles": { id: "Indian/Mahe", label: "Seychelles Time — SCT" },
    "Morocco": { id: "Africa/Casablanca", label: "Western European Time — WET" },
    "Algeria": { id: "Africa/Algiers", label: "Central European Time — CET" },
    "Tunisia": { id: "Africa/Tunis", label: "Central European Time — CET" },
    "Ghana": { id: "Africa/Accra", label: "Greenwich Mean Time — GMT" },
    "Ivory Coast": { id: "Africa/Abidjan", label: "Greenwich Mean Time — GMT" },
    "Senegal": { id: "Africa/Dakar", label: "Greenwich Mean Time — GMT" },
    "Mali": { id: "Africa/Bamako", label: "Greenwich Mean Time — GMT" },
    "Burkina Faso": { id: "Africa/Ouagadougou", label: "Greenwich Mean Time — GMT" },
    "Guinea": { id: "Africa/Conakry", label: "Greenwich Mean Time — GMT" },
    "Sierra Leone": { id: "Africa/Freetown", label: "Greenwich Mean Time — GMT" },
    "Liberia": { id: "Africa/Monrovia", label: "Greenwich Mean Time — GMT" },
    "Togo": { id: "Africa/Lome", label: "Greenwich Mean Time — GMT" },
    "Benin": { id: "Africa/Porto-Novo", label: "West Africa Time — WAT" },
    "Democratic Republic of the Congo": { id: "Africa/Kinshasa", label: "West Africa Time — WAT" },
    "Republic of the Congo": { id: "Africa/Brazzaville", label: "West Africa Time — WAT" },
    "Gabon": { id: "Africa/Libreville", label: "West Africa Time — WAT" },
    "Equatorial Guinea": { id: "Africa/Malabo", label: "West Africa Time — WAT" },
    "São Tomé and Príncipe": { id: "Africa/Sao_Tome", label: "Greenwich Mean Time — GMT" },
    "Cape Verde": { id: "Atlantic/Cape_Verde", label: "Cape Verde Time — CVT" },
    "Mauritania": { id: "Africa/Nouakchott", label: "Greenwich Mean Time — GMT" },
    "Gambia": { id: "Africa/Banjul", label: "Greenwich Mean Time — GMT" },
    "Guinea-Bissau": { id: "Africa/Bissau", label: "Greenwich Mean Time — GMT" },
    "Comoros": { id: "Indian/Comoro", label: "East Africa Time — EAT" },
    "Lesotho": { id: "Africa/Maseru", label: "South Africa Standard Time — SAST" },
    "Eswatini": { id: "Africa/Mbabane", label: "South Africa Standard Time — SAST" },

    // Americas
    "Brazil": { id: "America/Sao_Paulo", label: "Brasilia Time — BRT" },
    "Argentina": { id: "America/Argentina/Buenos_Aires", label: "Argentina Time — ART" },
    "Chile": { id: "America/Santiago", label: "Chile Standard Time — CLT" },
    "Peru": { id: "America/Lima", label: "Peru Time — PET" },
    "Colombia": { id: "America/Bogota", label: "Colombia Time — COT" },
    "Venezuela": { id: "America/Caracas", label: "Venezuela Time — VET" },
    "Ecuador": { id: "America/Guayaquil", label: "Ecuador Time — ECT" },
    "Bolivia": { id: "America/La_Paz", label: "Bolivia Time — BOT" },
    "Paraguay": { id: "America/Asuncion", label: "Paraguay Standard Time — PYT" },
    "Uruguay": { id: "America/Montevideo", label: "Uruguay Standard Time — UYT" },
    "Guyana": { id: "America/Guyana", label: "Guyana Time — GYT" },
    "Suriname": { id: "America/Paramaribo", label: "Suriname Time — SRT" },
    "French Guiana": { id: "America/Cayenne", label: "French Guiana Time — GFT" },
    "Mexico": { id: "America/Mexico_City", label: "Central Standard Time — CST" },
    "Guatemala": { id: "America/Guatemala", label: "Central Standard Time — CST" },
    "Belize": { id: "America/Belize", label: "Central Standard Time — CST" },
    "El Salvador": { id: "America/El_Salvador", label: "Central Standard Time — CST" },
    "Honduras": { id: "America/Tegucigalpa", label: "Central Standard Time — CST" },
    "Nicaragua": { id: "America/Managua", label: "Central Standard Time — CST" },
    "Costa Rica": { id: "America/Costa_Rica", label: "Central Standard Time — CST" },
    "Panama": { id: "America/Panama", label: "Eastern Standard Time — EST" },
    "Cuba": { id: "America/Havana", label: "Cuba Standard Time — CST" },
    "Jamaica": { id: "America/Jamaica", label: "Eastern Standard Time — EST" },
    "Haiti": { id: "America/Port-au-Prince", label: "Eastern Standard Time — EST" },
    "Dominican Republic": { id: "America/Santo_Domingo", label: "Atlantic Standard Time — AST" },
    "Puerto Rico": { id: "America/Puerto_Rico", label: "Atlantic Standard Time — AST" },
    "Barbados": { id: "America/Barbados", label: "Atlantic Standard Time — AST" },
    "Trinidad and Tobago": { id: "America/Port_of_Spain", label: "Atlantic Standard Time — AST" },

    // Oceania
    "Fiji": { id: "Pacific/Fiji", label: "Fiji Time — FJT" },
    "Samoa": { id: "Pacific/Apia", label: "West Samoa Standard Time — WSST" },
    "Tonga": { id: "Pacific/Tongatapu", label: "Tonga Standard Time — TOT" },
    "Vanuatu": { id: "Pacific/Efate", label: "Vanuatu Standard Time — VUT" },
    "Solomon Islands": { id: "Pacific/Guadalcanal", label: "Solomon Islands Time — SBT" },
    "Papua New Guinea": { id: "Pacific/Port_Moresby", label: "Papua New Guinea Time — PGT" },
    "Palau": { id: "Pacific/Palau", label: "Palau Time — PWT" },
    "Micronesia": { id: "Pacific/Chuuk", label: "Chuuk Time — CHUT" },
    "Marshall Islands": { id: "Pacific/Majuro", label: "Marshall Islands Time — MHT" },
    "Kiribati": { id: "Pacific/Tarawa", label: "Gilbert Island Time — GILT" },
    "Nauru": { id: "Pacific/Nauru", label: "Nauru Time — NRT" },
    "Tuvalu": { id: "Pacific/Funafuti", label: "Tuvalu Time — TVT" },
  };

  return countryTimezones[countryName] || null;
}