/**
 * Timezone-safe date calculation utilities using UTC YYYY-MM-DD strings.
 */

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates and parses a YYYY-MM-DD calendar date string into a UTC Date.
 * Returns null if the string is malformed or represents an impossible date (e.g., 2026-02-30).
 */
function parseIsoDate(dateStr) {
    if (typeof dateStr !== "string" || !ISO_DATE_REGEX.test(dateStr.trim())) {
        return null;
    }
    const clean = dateStr.trim();
    const [year, month, day] = clean.split("-").map(Number);
    const utc = new Date(Date.UTC(year, month - 1, day));
    if (
        utc.getUTCFullYear() !== year ||
        utc.getUTCMonth() !== month - 1 ||
        utc.getUTCDate() !== day
    ) {
        return null;
    }
    return utc;
}

/**
 * Formats a Date or ISO string into YYYY-MM-DD (UTC).
 */
function toIsoDateString(value) {
    if (!value) {
        return null;
    }
    if (typeof value === "string" && ISO_DATE_REGEX.test(value.trim())) {
        return value.trim();
    }
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) {
        return null;
    }
    return d.toISOString().slice(0, 10);
}

/**
 * Adds `days` calendar days to a YYYY-MM-DD start date and returns YYYY-MM-DD.
 * For an internship spanning `durationDays` inclusive starting on startDate,
 * end_date = startDate + (durationDays - 1) days, or startDate + durationDays?
 * Wait: Let's verify exact intuitive expectation:
 * From 2026-01-01 for 30 days -> 2026-01-31 (start + 30 days = 30 days duration,
 * or 30 days elapsed between start and end). Using addDays(start, durationDays)
 * yields end - start = durationDays exactly!
 */
function calculateEndDate(startDateStr, durationDays) {
    const startUtc = parseIsoDate(startDateStr);
    if (!startUtc || !Number.isInteger(durationDays) || durationDays < 1) {
        return null;
    }
    const endUtc = new Date(startUtc.getTime());
    endUtc.setUTCDate(endUtc.getUTCDate() + durationDays);
    return endUtc.toISOString().slice(0, 10);
}

/**
 * Computes remaining days from today (UTC) until endDateStr, clamped >= 0.
 */
function calculateRemainingDays(endDateStr, status) {
    if (status === "Completed" || status === "Withdrawn") {
        return 0;
    }
    const endIso = toIsoDateString(endDateStr);
    if (!endIso) {
        return 0;
    }
    const endUtc = parseIsoDate(endIso);
    const now = new Date();
    const todayUtc = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );
    const diffMs = endUtc.getTime() - todayUtc.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
}

/**
 * Parses human-readable duration strings (e.g. "1 Month", "3 Months", "45 Days")
 * into positive integer days.
 */
function parseDurationDays(durationStr) {
    if (typeof durationStr === "number" && Number.isInteger(durationStr) && durationStr > 0) {
        return durationStr;
    }
    if (typeof durationStr !== "string") {
        return 30;
    }
    const text = durationStr.trim().toLowerCase();
    const match = text.match(/(\d+(?:\.\d+)?)\s*(day|days|week|weeks|month|months|year|years)/);
    if (!match) {
        const numeric = Number(text);
        return Number.isFinite(numeric) && numeric > 0 ? Math.round(numeric) : 30;
    }
    const val = Number(match[1]);
    const unit = match[2];
    if (unit.startsWith("day")) return Math.max(1, Math.round(val));
    if (unit.startsWith("week")) return Math.max(1, Math.round(val * 7));
    if (unit.startsWith("month")) return Math.max(1, Math.round(val * 30));
    if (unit.startsWith("year")) return Math.max(1, Math.round(val * 365));
    return 30;
}

function formatReadableDate(value) {
    const iso = toIsoDateString(value);
    if (!iso) {
        return "N/A";
    }
    const dt = parseIsoDate(iso);
    return dt.toLocaleDateString("en-IN", {
        timeZone: "UTC",
        year: "numeric",
        month: "long",
        day: "numeric"
    });
}

module.exports = {
    parseIsoDate,
    toIsoDateString,
    calculateEndDate,
    calculateRemainingDays,
    parseDurationDays,
    formatReadableDate
};
