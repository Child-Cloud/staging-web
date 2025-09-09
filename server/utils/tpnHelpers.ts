/**
 * TPN Helper utilities for formatting and data manipulation
 */

export function toYYYYMMDD(date: Date | string | null | undefined): string {
  if (!date) return "";
  
  let dateObj: Date;
  
  if (typeof date === 'string') {
    dateObj = new Date(date);
  } else {
    dateObj = date;
  }
  
  if (isNaN(dateObj.getTime())) return "";
  
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  
  return `${year}${month}${day}`;
}

export function sanitizeTSV(value: string | null | undefined): string {
  if (!value) return "";
  
  // Replace tabs with spaces and trim
  return String(value)
    .replace(/\t/g, ' ')
    .replace(/\r?\n/g, ' ')
    .trim();
}

export function padAmount(amount: number | null | undefined): string {
  if (!amount && amount !== 0) return "0.00";
  return Number(amount).toFixed(2);
}

export function padDay(day: number | null | undefined): string {
  if (!day && day !== 0) return "";
  return String(day).padStart(2, '0');
}