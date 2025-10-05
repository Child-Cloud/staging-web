import { parseJsonSafe } from "@/lib/http";
// Country code to country name mapping
const countryCodeToName: Record<string, string> = {
  "ZA": "South Africa",
  "AU": "Australia", 
  "GB": "United Kingdom",
  "US": "United States",
  "CA": "Canada",
  "IN": "India",
  "NZ": "New Zealand",
  "SG": "Singapore",
};

// Academic frameworks by country
export const academicFrameworksByCountry = {
  "South Africa": [
    { value: "caps", label: "CAPS (Curriculum and Assessment Policy Statement)" },
    { value: "ieb", label: "IEB (Independent Examinations Board)" },
    { value: "sacai", label: "SACAI (South African Comprehensive Assessment Institute)" },
    { value: "cambridge", label: "Cambridge (CAIE – Cambridge Assessment International Education)" },
    { value: "ib", label: "International Baccalaureate (IB)" },
    { value: "pearson_edexcel", label: "Pearson Edexcel" },
    { value: "ged", label: "GED (General Educational Development)" },
    { value: "montessori", label: "Montessori" },
    { value: "waldorf", label: "Waldorf (Steiner Education)" },
    { value: "elda", label: "ELDA (Early Learning and Development Areas)" },
    { value: "eyfs", label: "EYFS (Early Years Foundation Stage – UK)" },
    { value: "aee", label: "AEE (Accelerated Education Enterprises)" },
    { value: "impaq_optimi", label: "Impaq / Optimi (Homeschool CAPS-aligned)" },
    { value: "other", label: "Other" },
  ],
  "United Kingdom": [
    { value: "eyfs", label: "EYFS (Early Years Foundation Stage)" },
    { value: "ks1", label: "Key Stage 1" },
    { value: "ks2", label: "Key Stage 2" },
    { value: "ks3", label: "Key Stage 3" },
    { value: "ks4", label: "Key Stage 4 (GCSE)" },
    { value: "ks5", label: "Key Stage 5 (A-Levels)" },
    { value: "ib", label: "IB (International Baccalaureate)" },
    { value: "montessori", label: "Montessori" },
    { value: "waldorf", label: "Waldorf/Steiner Education" },
  ],
  "United States": [
    { value: "common_core", label: "Common Core State Standards" },
    { value: "ngss", label: "Next Generation Science Standards" },
    { value: "ap", label: "Advanced Placement (AP)" },
    { value: "ib", label: "IB (International Baccalaureate)" },
    { value: "montessori", label: "Montessori" },
    { value: "waldorf", label: "Waldorf/Steiner Education" },
    { value: "reggio", label: "Reggio Emilia Approach" },
  ],
  "Australia": [
    { value: "australian_curriculum", label: "Australian Curriculum" },
    { value: "eylf", label: "EYLF (Early Years Learning Framework)" },
    { value: "ib", label: "IB (International Baccalaureate)" },
    { value: "vce", label: "VCE (Victorian Certificate of Education)" },
    { value: "hsc", label: "HSC (Higher School Certificate)" },
    { value: "montessori", label: "Montessori" },
    { value: "waldorf", label: "Waldorf/Steiner Education" },
  ],
  "Canada": [
    { value: "provincial_curriculum", label: "Provincial Curriculum" },
    { value: "ib", label: "IB (International Baccalaureate)" },
    { value: "ap", label: "Advanced Placement (AP)" },
    { value: "montessori", label: "Montessori" },
    { value: "waldorf", label: "Waldorf/Steiner Education" },
    { value: "reggio", label: "Reggio Emilia Approach" },
  ],
  "India": [
    { value: "cbse", label: "CBSE (Central Board of Secondary Education)" },
    { value: "icse", label: "ICSE (Indian Certificate of Secondary Education)" },
    { value: "state_board", label: "State Board" },
    { value: "ib", label: "IB (International Baccalaureate)" },
    { value: "igcse", label: "IGCSE (International General Certificate of Secondary Education)" },
    { value: "montessori", label: "Montessori" },
    { value: "waldorf", label: "Waldorf/Steiner Education" },
  ],
  "New Zealand": [
    { value: "nz_curriculum", label: "New Zealand Curriculum" },
    { value: "te_whariki", label: "Te Whāriki (Early Childhood Curriculum)" },
    { value: "ncea", label: "NCEA (National Certificate of Educational Achievement)" },
    { value: "ib", label: "IB (International Baccalaureate)" },
    { value: "montessori", label: "Montessori" },
    { value: "waldorf", label: "Waldorf/Steiner Education" },
  ],
  "Singapore": [
    { value: "singapore_curriculum", label: "Singapore National Curriculum" },
    { value: "ib", label: "IB (International Baccalaureate)" },
    { value: "igcse", label: "IGCSE (International General Certificate of Secondary Education)" },
    { value: "montessori", label: "Montessori" },
  ],
} as const;

export const schoolTypes = [
  { value: "nursery", label: "Nursery School" },
  { value: "pre-school", label: "Pre-school" },
  { value: "primary", label: "Primary School" },
  { value: "elementary", label: "Elementary School" },
  { value: "middle", label: "Middle School" },
  { value: "secondary", label: "Secondary School" },
  { value: "high", label: "High School" },
  { value: "combined", label: "Combined Primary & Secondary" },
  { value: "college", label: "College" },
  { value: "university", label: "University" },
  { value: "vocational", label: "Vocational School" },
  { value: "special_needs", label: "Special Needs School" },
  { value: "international", label: "International School" },
  { value: "boarding", label: "Boarding School" },
] as const;

export function getAcademicFrameworks(countryCode: string) {
  const countryName = countryCodeToName[countryCode] || countryCode;
  return academicFrameworksByCountry[countryName as keyof typeof academicFrameworksByCountry] || [];
}