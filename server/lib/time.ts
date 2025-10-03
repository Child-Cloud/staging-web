import { DateTime } from "luxon";

/**
 * Convert a date string to a UTC date range representing a full day in the specified timezone.
 * 
 * Uses exclusive upper bound [startOfDay, startOfNextDay) for accurate filtering.
 * 
 * @param dateISO - Date string in YYYY-MM-DD format
 * @param tz - IANA timezone (e.g., "Africa/Johannesburg", "America/New_York", "UTC")
 * @returns { startUTC: Date, endUTC: Date } - Start of day and start of next day in UTC
 * 
 * @example
 * // For 2025-10-02 in Africa/Johannesburg (UTC+2):
 * const range = dayRangeUTC("2025-10-02", "Africa/Johannesburg");
 * // startUTC: 2025-10-01T22:00:00.000Z (2025-10-02 00:00 SAST)
 * // endUTC:   2025-10-02T22:00:00.000Z (2025-10-03 00:00 SAST)
 * 
 * // Use with Drizzle:
 * // .where(and(gte(field, range.startUTC), lt(field, range.endUTC)))
 */
export function dayRangeUTC(dateISO: string, tz: string): { startUTC: Date; endUTC: Date } {
  // Parse date in the specified timezone
  const dt = DateTime.fromISO(dateISO, { zone: tz });
  
  // Get start of day in that timezone
  const startOfDay = dt.startOf('day');
  
  // Get start of next day (creates exclusive upper bound)
  const startOfNextDay = startOfDay.plus({ days: 1 });
  
  // Convert to UTC BEFORE converting to JSDate to ensure proper serialization
  return {
    startUTC: startOfDay.toUTC().toJSDate(),
    endUTC: startOfNextDay.toUTC().toJSDate()
  };
}

/**
 * Helper to get timezone from school or default to UTC
 * @param school - School object with timezone property
 * @returns IANA timezone string
 */
export function getSchoolTimezone(school: { timezone?: string | null } | null | undefined): string {
  return school?.timezone || 'UTC';
}
