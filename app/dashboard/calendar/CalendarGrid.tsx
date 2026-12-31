"use client";

import { useColorMode } from "@chakra-ui/react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import { useEffect, useMemo, useRef } from "react";
import { CalendarDay, PlannerCategory } from "./calendarApi";
import { TimesheetSummary } from "./timesheetApi";
import { formatMinutes, timesheetLabels } from "./timesheetUi.utils";
import { format } from "date-fns";

export default function CalendarGrid({ anchor, mode, days, category, timesheets, onDay }: {
  anchor: string; mode: "month" | "week"; days: CalendarDay[]; category: PlannerCategory; timesheets?: Map<string, TimesheetSummary>;
  onDay: (date: string, category?: PlannerCategory) => void;
}) {
  const ref = useRef<FullCalendar>(null);
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";
  useEffect(() => {
    const frame = requestAnimationFrame(() => ref.current?.getApi().changeView(mode === "month" ? "dayGridMonth" : "dayGridWeek", anchor));
    return () => cancelAnimationFrame(frame);
  }, [anchor, mode]);
  const events = useMemo(() => days.flatMap((day) => {
    const entries: any[] = [];
    const add = (title: string, kind: string, color: string, textColor: string) => entries.push({
      id: `${day.date}:${kind}:${entries.length}`, title, start: day.date, allDay: true, backgroundColor: color, borderColor: color, textColor,
      extendedProps: { date: day.date, order: entries.length, category: kind === "pending_leave" ? "leave" : kind === "pending_wfh" ? "wfh" : kind },
    });
    if (category === "all" && day.shift) {
      const { start, end } = day.shift;
      add(`${start} - ${end}${end < start ? " +1" : ""}`, "all",
        isDark ? "#134E4A" : "#CCFBF1", isDark ? "#CCFBF1" : "#115E59");
    }
    const timesheet = timesheets?.get(day.date);
    if (
      timesheet &&
      (category === "all" || category === "timesheet") &&
      !(category === "all" && timesheet.state === "setup_incomplete" && !timesheet.loggedMinutes)
    ) {
      const warning = timesheet.shortHours || ["missing", "returned", "rejected", "setup_incomplete"].includes(timesheet.state);
      const bg = timesheet.state === "approved"
        ? (isDark ? "rgba(34, 197, 94, 0.22)" : "#DCFCE7")
        : warning
          ? (isDark ? "rgba(245, 158, 11, 0.22)" : "#FEF3C7")
          : (isDark ? "rgba(59, 130, 246, 0.22)" : "#EFF6FF");
      const fg = timesheet.state === "approved"
        ? (isDark ? "#86EFAC" : "#166534")
        : warning
          ? (isDark ? "#FCD34D" : "#92400E")
          : (isDark ? "#93C5FD" : "#1D4ED8");
      add(`${timesheetLabels[timesheet.state]}${timesheet.loggedMinutes ? ` ${formatMinutes(timesheet.loggedMinutes)}` : ""}${timesheet.shortHours ? " | Short hours" : ""}${timesheet.hrExemption ? " | HR exemption" : ""}`, "timesheet", bg, fg);
    }
    if (category === "all" || category === "leave") {
      if (day.onLeave) add(`${day.onLeave} on leave`, "leave", isDark ? "rgba(59, 130, 246, 0.22)" : "#DBEAFE", isDark ? "#93C5FD" : "#1D4ED8");
      if (day.pendingLeave) add(`${day.pendingLeave} pending leave`, "pending_leave", isDark ? "rgba(245, 158, 11, 0.22)" : "#FEF3C7", isDark ? "#FCD34D" : "#92400E");
    }
    if (category === "all" || category === "wfh") {
      if (day.wfh) add(`${day.wfh} WFH`, "wfh", isDark ? "rgba(20, 184, 166, 0.22)" : "#CCFBF1", isDark ? "#5EEAD4" : "#115E59");
      if (day.pendingWfh) add(`${day.pendingWfh} pending WFH`, "pending_wfh", isDark ? "rgba(245, 158, 11, 0.22)" : "#FEF3C7", isDark ? "#FCD34D" : "#92400E");
    }
    if (category === "all" || category === "holiday") {
      for (const holiday of day.holidays) add(`${holiday.name}${holiday.type === "optional" ? " (optional)" : ""}${holiday.isHalfDay ? " (half day)" : ""}`, "holiday", isDark ? "rgba(244, 63, 94, 0.22)" : "#FFE4E6", isDark ? "#FDA4AF" : "#9F1239");
    }
    if ((category === "all" || category === "weekly_off") && day.weeklyOff) add(`${day.weeklyOff} weekly off`, "weekly_off", isDark ? "rgba(148, 163, 184, 0.18)" : "#F1F5F9", isDark ? "#CBD5E1" : "#475569");
    if (entries.length <= 4) return entries;
    return [...entries.slice(0, 4), { id: `${day.date}:more`, title: "Show all", start: day.date, allDay: true,
      backgroundColor: isDark ? "rgba(148, 163, 184, 0.18)" : "#F1F5F9", borderColor: isDark ? "rgba(148, 163, 184, 0.22)" : "#F1F5F9", textColor: isDark ? "#CBD5E1" : "#475569",
      extendedProps: { date: day.date, category, order: 4 },
    }];
  }), [category, days, isDark, timesheets]);
  return <FullCalendar ref={ref} plugins={[dayGridPlugin, interactionPlugin]} initialDate={anchor} initialView="dayGridMonth"
    headerToolbar={false} firstDay={1} fixedWeekCount={false} showNonCurrentDates={mode !== "month"} height="auto" events={events} dayMaxEvents={false}
    editable={false} selectable={false} eventOrder="order" displayEventTime={false}
    dateClick={(info) => onDay(info.dateStr)}
    eventClick={(info) => onDay(info.event.extendedProps.date, info.event.extendedProps.category)}
    eventContent={(info) => <span>{info.event.title}</span>}
    dayCellContent={(info) => <button type="button" className="planner-day-button" aria-label={`Open planner day ${format(info.date, "yyyy-MM-dd")}`} onClick={(event) => { event.stopPropagation(); onDay(format(info.date, "yyyy-MM-dd")); }}>{info.dayNumberText}</button>}
  />;
}
