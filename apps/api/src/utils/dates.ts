import dayjs from "dayjs";

export function normalizeDate(value: string | Date | null | undefined) {
  if (!value) {
    return null;
  }

  const parsed = dayjs(value);

  return parsed.isValid() ? parsed.toDate() : null;
}

export function getRecentThreshold(days = 7) {
  return dayjs().subtract(days, "day").startOf("day").toDate();
}

export function isWithinLastDays(value: string | Date, days = 7) {
  const parsed = dayjs(value);

  if (!parsed.isValid()) {
    return false;
  }

  return parsed.isAfter(getRecentThreshold(days));
}
