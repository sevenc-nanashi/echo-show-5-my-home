import ICAL from "ical.js";
import type { Event } from "../src/types.ts";
export function eventsInRange(
  text: string,
  calendar: string,
  url: string,
  from: Date,
  to: Date,
): Event[] {
  const root = new ICAL.Component(ICAL.parse(text));
  const components = root.getAllSubcomponents("vevent");
  const result: Event[] = [];
  let budget = 100000;
  for (const component of components) {
    if (
      component.hasProperty("recurrence-id") &&
      components.some(
        (other) =>
          !other.hasProperty("recurrence-id") &&
          other.getFirstPropertyValue("uid") === component.getFirstPropertyValue("uid"),
      )
    )
      continue;
    const event = new ICAL.Event(component);
    for (const exception of components) {
      if (
        !component.hasProperty("recurrence-id") &&
        exception.hasProperty("recurrence-id") &&
        exception.getFirstPropertyValue("uid") === event.uid
      )
        event.relateException(new ICAL.Event(exception));
    }
    const add = (item: ICAL.Event, start: ICAL.Time, end: ICAL.Time) => {
      if (item.component.getFirstPropertyValue("status") === "CANCELLED") return;
      const s = start.toJSDate(),
        e = end.toJSDate();
      if (e <= from || s >= to) return;
      result.push({
        id: JSON.stringify([url, event.uid, s.toISOString()]),
        title: item.summary,
        start: s.toISOString(),
        end: e.toISOString(),
        allDay: start.isDate,
        calendar,
      });
    };
    if (!event.isRecurring()) {
      add(event, event.startDate, event.endDate);
      continue;
    }
    const iterator = event.iterator();
    let occurrence: ICAL.Time | null;
    while ((occurrence = iterator.next())) {
      if (--budget < 0) throw new Error("Recurrence expansion limit exceeded");
      if (occurrence.toJSDate() >= to) break;
      const details = event.getOccurrenceDetails(occurrence);
      add(details.item, details.startDate, details.endDate);
    }
    // Overrides can move an occurrence into the range from outside the expansion window.
    for (const exception of components) {
      if (
        exception.hasProperty("recurrence-id") &&
        exception.getFirstPropertyValue("uid") === event.uid
      ) {
        const item = new ICAL.Event(exception);
        add(item, item.startDate, item.endDate);
      }
    }
  }
  return [...new Map(result.map((event) => [event.id, event])).values()];
}
