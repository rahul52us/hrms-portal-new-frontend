import type { PolicyVersion, WorkforcePolicyItem, WorkScheduleRules } from "@/app/store/workforcePolicyStore/workforcePolicyStore";

const SATURDAY_OFF: Record<string, string> = {
  working: "All Saturdays working",
  all_off: "All Saturdays off",
  first_and_third_off: "1st and 3rd Saturdays off",
  second_and_fourth_off: "2nd and 4th Saturdays off",
};

export function shiftMinutes(value: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function shiftHours(minutes: number) {
  return `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${minutes % 60}m` : ""}`;
}

export function shiftTiming(rules?: Partial<WorkScheduleRules> | null) {
  const start = shiftMinutes(rules?.startTime || ""), end = shiftMinutes(rules?.endTime || "");
  const unpaid = Number(rules?.unpaidBreakMinutes ?? 0);
  if (start === null || end === null || start === end || !Number.isFinite(unpaid) || unpaid < 0) return null;
  // Clock duration crosses midnight when end < start; timezone/DST calculations remain server-owned.
  const grossMinutes = (end - start + 1440) % 1440;
  if (unpaid >= grossMinutes) return null;
  return { overnight: end < start, grossMinutes, workMinutes: grossMinutes - unpaid, breakMinutes: unpaid };
}

export function saturdaySummary(rules?: Partial<WorkScheduleRules> | null) {
  if (rules?.saturdayRule === "custom_weeks_off") {
    return `Saturday weeks ${(rules.customSaturdayOffWeeks || []).join(", ")} off`;
  }
  return SATURDAY_OFF[rules?.saturdayRule || ""] || "Saturday rule not configured";
}

export function displayedShiftVersion(item: WorkforcePolicyItem): PolicyVersion | null {
  // Never silently replace published timings with an unpublished draft in the list.
  return item.latestPublishedVersion || item.draftVersion || null;
}
