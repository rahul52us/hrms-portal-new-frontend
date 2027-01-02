import { addDays, eachDayOfInterval, endOfMonth, format, startOfMonth, startOfWeek } from "date-fns";

export type Shift = {
  kind: "shift" | "off" | "default";
  name: string;
  scheduleId?: string;
  versionId?: string;
  versionNumber?: number;
  start?: string;
  end?: string;
  timezone?: string;
  workMode?: string;
};

export type Day = {
  date: string;
  revision?: number;
  fallback?: Shift | null;
  published?: Shift | null;
  draft?: Shift | null;
  blocked?: string;
};

export type Employee = { id: string; name: string; code: string; days: Day[] };
export type Cell = { employee: Employee; day: Day };
export type Period = "week" | "month";
export type Roster = {
  employees: Employee[];
  options: { id: string; name: string; code: string }[];
  canManage: boolean;
  minimumRestMinutes: number;
  total: number;
  page: number;
  pages: number;
};

export type Entry = {
  employeeId: string;
  date: string;
  revision: number;
  kind?: Shift["kind"];
  scheduleId?: string;
};

/** Use local calendar dates rather than converting midnight to UTC. */
export function periodDays(anchor: Date, period: Period) {
  const start = period === "week" ? startOfWeek(anchor, { weekStartsOn: 1 }) : startOfMonth(anchor);
  const end = period === "week" ? addDays(start, 6) : endOfMonth(start);
  return eachDayOfInterval({ start, end }).map(date => format(date, "yyyy-MM-dd"));
}

export function cellKey(cell: Cell) {
  return `${cell.employee.id}:${cell.day.date}`;
}

/** Only in-scope, unlocked dates can be targets for assignment. */
export function canAssign(day: Day) {
  return day.revision !== undefined && !day.blocked;
}

/** The manager sees drafts over live overrides; clearing an override previews the default. */
export function preview(day: Day) {
  if (day.draft?.kind === "default") return day.fallback;
  return day.draft || day.published || day.fallback;
}

export function hours(shift?: Shift | null) {
  if (!shift?.start || !shift.end) return "";
  return `${shift.start} - ${shift.end}${shift.end < shift.start ? " +1" : ""}`;
}

export function target({ employee, day }: Cell): Entry {
  if (day.revision === undefined) throw new Error("Date is outside your coverage");
  return { employeeId: employee.id, date: day.date, revision: day.revision };
}

/** Copy intent, not a version or revision. The server checks each destination. */
export function copyWeek(source: Employee, destination: Employee) {
  const entries: Entry[] = [];

  source.days.forEach((day, index) => {
    const shift = preview(day);
    const to = destination.days[index];
    if (!shift || !to || !canAssign(to)) return;

    entries.push({
      ...target({ employee: destination, day: to }),
      kind: shift.kind,
      scheduleId: shift.scheduleId,
    });
  });

  return entries;
}
