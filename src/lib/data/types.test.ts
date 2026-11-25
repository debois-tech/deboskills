import { describe, expect, it } from "vitest";
import { batchIsOpen, batchJoinable, nextBatch, todayIst, type Batch } from "./types";

const batch = (o: Partial<Batch> = {}): Batch => ({
  id: "b", code: "", startDate: null, endDate: null, schedule: "", timezone: "Asia/Kolkata", mode: null,
  seatsAvailable: null, registrationDeadline: null, registrationOpen: true, feeOverride: null, status: "registration_open", ...o,
});
// 2027-03-10 12:00 India time
const NOW = new Date("2027-03-10T06:30:00Z");

describe("todayIst", () => {
  it("uses the India calendar day, not UTC", () => expect(todayIst(new Date("2027-03-09T20:00:00Z"))).toBe("2027-03-10"));
});

describe("batchJoinable / batchIsOpen", () => {
  it("is open with unlimited seats and no deadline", () => expect(batchIsOpen(batch(), NOW)).toBe(true));
  it("needs the registration switch on, separately from the status", () => {
    expect(batchIsOpen(batch({ registrationOpen: false }), NOW)).toBe(false);
    expect(batchJoinable(batch({ registrationOpen: false }), NOW)).toBe(true);
  });
  it("is closed for full, ongoing, completed and cancelled statuses", () => {
    for (const status of ["full", "ongoing", "completed", "cancelled"] as const) expect(batchIsOpen(batch({ status }), NOW)).toBe(false);
  });
  it("is closed at zero seats, open at one, and treats null as unlimited", () => {
    expect(batchIsOpen(batch({ seatsAvailable: 0 }), NOW)).toBe(false);
    expect(batchIsOpen(batch({ seatsAvailable: 1 }), NOW)).toBe(true);
  });
  it("includes the deadline day and closes the day after", () => {
    expect(batchIsOpen(batch({ registrationDeadline: "2027-03-10" }), NOW)).toBe(true);
    expect(batchIsOpen(batch({ registrationDeadline: "2027-03-09" }), NOW)).toBe(false);
  });
});

describe("nextBatch", () => {
  it("skips batches nobody can join any more", () => {
    const list = [batch({ id: "past", registrationDeadline: "2027-01-01" }), batch({ id: "full", seatsAvailable: 0 }), batch({ id: "ok" })];
    expect(nextBatch(list, NOW)?.id).toBe("ok");
  });
});
