import { describe, expect, it } from "vitest";
import { filterHistory, inHistoryTab } from "../booking-history";

describe("shared booking and order history", () => {
  it("keeps completed orders and bookings together, excluding unfinished work", () => {
    expect(inHistoryTab("completed", "completed")).toBe(true);
    expect(inHistoryTab("matched", "completed")).toBe(false);
    expect(inHistoryTab("in_progress", "completed")).toBe(false);
  });
  it("keeps active orders and in-progress bookings in Upcoming", () => {
    for (const status of ["placed", "matched", "scheduled", "pending", "confirmed", "pending_match", "in_progress"]) {
      expect(inHistoryTab(status, "upcoming")).toBe(true);
    }
    expect(inHistoryTab("completed", "upcoming")).toBe(false);
    expect(inHistoryTab("cancelled", "upcoming")).toBe(false);
  });
  it("shows cancelled work only in Cancelled and All bookings", () => {
    expect(inHistoryTab("cancelled", "cancelled")).toBe(true);
    expect(inHistoryTab("placed", "cancelled")).toBe(false);
    expect(inHistoryTab("cancelled", "all")).toBe(true);
  });
  it("filters and sorts mixed records once without duplication", () => {
    const rows = [
      { id: "order", status: "completed", date: "2026-12-05", time: "09:00", searchText: "Plumbing GP-123" },
      { id: "booking", status: "completed", date: "2026-12-04", time: "09:00", searchText: "Plumbing Jane" },
      { id: "cancelled", status: "cancelled", date: "2026-12-05", time: "10:00", searchText: "Cleaning" },
    ];
    const filters = { tab: "all", search: "", from: "", to: "", sort: "desc" } as const;
    expect(filterHistory(rows, filters).map((row) => row.id)).toEqual(["cancelled", "order", "booking"]);
    expect(filterHistory(rows, { ...filters, tab: "completed" }).map((row) => row.id)).toEqual(["order", "booking"]);
    expect(filterHistory(rows, { ...filters, search: "GP-123", from: "2026-12-05", to: "2026-12-05" }).map((row) => row.id)).toEqual(["order"]);
    expect(filterHistory(rows, { ...filters, sort: "asc" }).map((row) => row.id)).toEqual(["booking", "order", "cancelled"]);
  });
});