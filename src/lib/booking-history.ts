export const BOOKING_HISTORY_TABS = [
  { id: "all", label: "All bookings" },
  { id: "completed", label: "Completed" },
  { id: "upcoming", label: "Upcoming" },
  { id: "cancelled", label: "Cancelled" },
] as const;

export type BookingHistoryTab = (typeof BOOKING_HISTORY_TABS)[number]["id"];
const UPCOMING = new Set(["pending", "confirmed", "pending_match", "in_progress", "placed", "matched", "scheduled"]);

export function inHistoryTab(status: string, tab: BookingHistoryTab) {
  return tab === "all" || (tab === "upcoming" ? UPCOMING.has(status) : status === tab);
}

export type HistoryEntry = { status: string; date: string; time: string; searchText: string };
export function filterHistory<T extends HistoryEntry>(rows: T[], filters: {
  tab: BookingHistoryTab; search: string; from: string; to: string; sort: "desc" | "asc";
}): T[] {
  const query = filters.search.trim().toLowerCase();
  return rows.filter((row) => inHistoryTab(row.status, filters.tab))
    .filter((row) => !query || row.searchText.toLowerCase().includes(query))
    .filter((row) => (!filters.from || row.date >= filters.from) && (!filters.to || row.date <= filters.to))
    .sort((a, b) => {
      const comparison = `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
      return filters.sort === "asc" ? comparison : -comparison;
    });
}