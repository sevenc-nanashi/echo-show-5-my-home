import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { createDAVClient } from "tsdav";
import { todayEvents } from "./calendar.ts";
import * as v from "valibot";
import type { Today } from "../src/types.ts";
process.env.TZ = "Asia/Tokyo";
const config = v.parse(
  v.object({
    CALDAV_URL: v.pipe(v.string(), v.url()),
    CALDAV_USER: v.pipe(v.string(), v.minLength(1)),
    CALDAV_PASSWORD: v.pipe(v.string(), v.minLength(1)),
    PORT: v.optional(v.pipe(v.string(), v.regex(/^\d+$/)), "3000"),
    EXCLUDE_CALENDARS: v.optional(v.string(), ""),
  }),
  process.env,
);
const excluded = config.EXCLUDE_CALENDARS.split(",").map((s) => s.trim());
const app = new Hono();
let cache: Today | undefined;
let pending: Promise<Today> | undefined;
async function refresh(): Promise<Today> {
  const now = new Date();
  const from = new Date(now);
  from.setHours(0, 0, 0, 0);
  const to = new Date(from);
  to.setDate(to.getDate() + 1);
  const client = await createDAVClient({
    serverUrl: config.CALDAV_URL,
    credentials: { username: config.CALDAV_USER, password: config.CALDAV_PASSWORD },
    authMethod: "Basic",
    defaultAccountType: "caldav",
    fetchOptions: { signal: AbortSignal.timeout(20000) },
  });
  const calendars = await client.fetchCalendars();
  const events: Today["events"] = [];
  for (const calendar of calendars) {
    const name = v.parse(v.string(), calendar.displayName);
    if (excluded.includes(name)) continue;
    const objects = await client.fetchCalendarObjects({
      calendar,
      useMultiGet: false,
      fetchOptions: { signal: AbortSignal.timeout(20000) },
    });
    for (const object of objects) {
      events.push(...todayEvents(v.parse(v.string(), object.data), name, calendar.url, from, to));
    }
  }
  return {
    date: from.toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" }),
    fetchedAt: new Date().toISOString(),
    events: events.sort(
      (a, b) => Number(b.allDay) - Number(a.allDay) || a.start.localeCompare(b.start),
    ),
  };
}
app.get("/api/today", async (c) => {
  c.header("Cache-Control", "no-store");
  try {
    if (!cache || Date.now() - Date.parse(cache.fetchedAt) >= 30000) {
      pending ??= refresh();
      try {
        cache = await pending;
      } finally {
        pending = undefined;
      }
    }
    return c.json(cache);
  } catch {
    console.error("CalDAV retrieval failed");
    return c.json({ error: "CalDAVから取得できません" }, 502);
  }
});
app.use("*", serveStatic({ root: "./dist" }));
serve({ fetch: app.fetch, port: Number(config.PORT) });
