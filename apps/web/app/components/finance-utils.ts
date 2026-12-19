import type { UserPreference } from "./finance-context";

export function getDateKey(value: string | Date, timeZone = "Asia/Kolkata") {
  const date = value instanceof Date ? value : new Date(value);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: "year" | "month" | "day") => parts.find((item) => item.type === type)?.value ?? "00";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function formatMoney(value: number | string, currency = "INR", locale = "en-IN") {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString(locale)}`;
  }
}

export function formatDate(value: string | Date, preferences: UserPreference, options?: Intl.DateTimeFormatOptions) {
  if (!options || Object.keys(options).length === 0) {
    const [year, month, day] = getDateKey(value, preferences.timezone).split("-");
    if (preferences.dateFormat === "MM/DD/YYYY") return `${month}/${day}/${year}`;
    if (preferences.dateFormat === "YYYY-MM-DD") return `${year}-${month}-${day}`;
    return `${day}/${month}/${year}`;
  }
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat(preferences.locale || "en-IN", {
    timeZone: preferences.timezone || "Asia/Kolkata",
    ...options,
  }).format(date);
}

export function formatKeyDate(key: string, preferences: UserPreference, options?: Intl.DateTimeFormatOptions) {
  return formatDate(dateAtTimeZoneNoon(key, preferences.timezone), preferences, options);
}

export function localDateInputValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function dateAtTimeZoneNoon(day: string, timeZone: string) {
  const [year = 1970, month = 1, date = 1] = day.split("-").map(Number);
  const targetWallTime = Date.UTC(year, month - 1, date, 12, 0, 0);
  const fields = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(targetWallTime));
  const part = (type: string) => Number(fields.find((item) => item.type === type)?.value ?? 0);
  const representedWallTime = Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"), part("second"));
  const offset = representedWallTime - targetWallTime;
  return new Date(targetWallTime - offset).toISOString();
}

export function monthKey(date: Date, timeZone = "Asia/Kolkata") {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit" }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "0000";
  const month = parts.find((part) => part.type === "month")?.value ?? "00";
  return `${year}-${month}`;
}

export function formatMonth(date: Date, preferences: UserPreference) {
  return new Intl.DateTimeFormat(preferences.locale || "en-IN", {
    timeZone: preferences.timezone || "Asia/Kolkata",
    month: "long",
    year: "numeric",
  }).format(date);
}
