import { describe, expect, it } from "vitest";
import { parseEventForm } from "./admin/catalog-forms";
import { eventAcceptsRegistration, eventHasEnded } from "./data/types";
import { emptyEventRegistration, parseEventRegistration, validateEventRegistration, type EventRegistrationInput } from "./events";
import { fromLocalInput, toLocalInput } from "./format";

const valid = (over: Partial<EventRegistrationInput> = {}): EventRegistrationInput => ({
  ...emptyEventRegistration("ai-workshop"), name: "Nia Shah", email: "nia@example.com", phone: "+91 98765 43210", consent: true, ...over,
});
const form = (entries: Record<string, string>) => { const fd = new FormData(); for (const [k, v] of Object.entries(entries)) fd.append(k, v); return fd; };

describe("event registration form", () => {
  it("accepts a complete registration; organisation is optional", () => expect(validateEventRegistration(valid())).toEqual({}));
  it("requires name, email, phone and consent", () => {
    const e = validateEventRegistration(emptyEventRegistration("x"));
    for (const k of ["name", "email", "phone", "consent"] as const) expect(e[k], k).toBeTruthy();
  });
  it("drops unknown fields and caps long values on the server", () => {
    const r = parseEventRegistration({ ...valid(), evil: "<script>", organization: "x".repeat(300) });
    expect(r && "evil" in r).toBe(false);
    expect(validateEventRegistration(r!).organization).toBeTruthy();
  });
});

describe("India-time date and time inputs", () => {
  it("round-trips a datetime-local value through an ISO timestamp", () => {
    const iso = fromLocalInput("2027-03-10T10:30")!;
    expect(iso).toBe("2027-03-10T05:00:00.000Z");
    expect(toLocalInput(iso)).toBe("2027-03-10T10:30");
  });
  it("rejects anything that is not a full date and time", () => {
    for (const bad of ["", "2027-03-10", "2027-03-10T25:99", "tomorrow"]) expect(fromLocalInput(bad), bad).toBeNull();
  });
});

describe("parseEventForm", () => {
  it("needs a title and defaults to a draft workshop in the upcoming state", () => {
    expect(parseEventForm(form({})).errors.title).toBeTruthy();
    const { value } = parseEventForm(form({ title: "AI Workshop" }));
    expect([value.slug, value.type, value.phase, value.status, value.capacity]).toEqual(["ai-workshop", "workshop", "upcoming", "draft", null]);
  });
  it("reads times as India time and refuses an end before the start", () => {
    const ok = parseEventForm(form({ title: "X", startsAt: "2027-03-10T10:00", endsAt: "2027-03-10T12:00" }));
    expect(ok.value.startsAt).toBe("2027-03-10T04:30:00.000Z");
    expect(parseEventForm(form({ title: "X", startsAt: "2027-03-10T10:00", endsAt: "2027-03-10T09:00" })).errors.endsAt).toBeTruthy();
  });
  it("accepts a capacity of one or more and refuses zero, negatives and words", () => {
    expect(parseEventForm(form({ title: "X", capacity: "40" })).value.capacity).toBe(40);
    for (const bad of ["0", "-5", "many", "1.5"]) expect(parseEventForm(form({ title: "X", capacity: bad })).errors.capacity, bad).toBeTruthy();
  });
  it("only keeps http(s) resource links and needs a name for every speaker", () => {
    const bad = parseEventForm(form({ title: "X", "resources[0][title]": "Slides", "resources[0][url]": "javascript:alert(1)", "speakers[0][designation]": "Engineer" }));
    expect(bad.errors.resources).toBeTruthy();
    expect(bad.errors.speakers).toBeTruthy();
    const good = parseEventForm(form({ title: "X", "resources[0][title]": "Slides", "resources[0][url]": "https://x.test/s", "speakers[0][name]": "Dr A" }));
    expect(good.errors).toEqual({});
    expect(good.value.resources).toEqual([{ title: "Slides", url: "https://x.test/s" }]);
  });
});

describe("eventAcceptsRegistration", () => {
  const NOW = new Date("2027-03-10T06:30:00Z"); // 10 March, India time
  it("needs the Registration open state", () => {
    expect(eventAcceptsRegistration({ phase: "registration_open", registrationDeadline: null, startsAt: null, endsAt: null }, NOW)).toBe(true);
    for (const phase of ["upcoming", "registration_closed", "completed"] as const) expect(eventAcceptsRegistration({ phase, registrationDeadline: null, startsAt: null, endsAt: null }, NOW)).toBe(false);
  });
  it("includes the deadline day and closes after it", () => {
    expect(eventAcceptsRegistration({ phase: "registration_open", registrationDeadline: "2027-03-10", startsAt: null, endsAt: null }, NOW)).toBe(true);
    expect(eventAcceptsRegistration({ phase: "registration_open", registrationDeadline: "2027-03-09", startsAt: null, endsAt: null }, NOW)).toBe(false);
  });
});

describe("eventHasEnded", () => {
  const NOW = new Date("2027-03-10T06:30:00Z");
  it("uses the end, or the start when there is no end, and never ends an undated event", () => {
    expect(eventHasEnded({ startsAt: "2027-03-01T05:00:00Z", endsAt: "2027-03-09T05:00:00Z" }, NOW)).toBe(true);
    expect(eventHasEnded({ startsAt: "2027-03-01T05:00:00Z", endsAt: "2027-03-20T05:00:00Z" }, NOW)).toBe(false);
    expect(eventHasEnded({ startsAt: "2027-03-09T05:00:00Z", endsAt: null }, NOW)).toBe(true);
    expect(eventHasEnded({ startsAt: "2027-03-12T05:00:00Z", endsAt: null }, NOW)).toBe(false);
    expect(eventHasEnded({ startsAt: null, endsAt: null }, NOW)).toBe(false);
    expect(eventHasEnded({ startsAt: "2027-03-10T06:00:00Z", endsAt: null }, NOW)).toBe(false); // started half an hour ago
    expect(eventHasEnded({ startsAt: "2027-03-10T04:00:00Z", endsAt: null }, NOW)).toBe(true);
  });
  it("closes registration once the event has happened, even if nobody marked it completed", () => {
    expect(eventAcceptsRegistration({ phase: "registration_open", registrationDeadline: null, startsAt: "2027-03-09T05:00:00Z", endsAt: null }, NOW)).toBe(false);
  });
});
