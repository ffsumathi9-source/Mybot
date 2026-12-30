// "10m", "1h30m", "2d" -> milliseconds        "18:30", "6:30pm", "7am" -> next such time in the given timezone
const DUR = /^(?:(\d+)d)?(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i;

function parseDuration(t) {
  const m = DUR.exec(t || "");
  if (!m || !t) return null;
  const ms = ((+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0)) * 1000;
  return ms > 0 ? ms : null;
}

function zonedParts(date, tz) {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const p = {};
  for (const x of f.formatToParts(date)) p[x.type] = x.value;
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, s: +p.second };
}

function parseClock(t) {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i.exec(t || "");
  if (!m || (!m[2] && !m[3])) return null; // "18" alone is not a time
  let h = +m[1]; const mi = +(m[2] || 0);
  if (m[3]) { if (h < 1 || h > 12) return null; h = (h % 12) + (m[3].toLowerCase() === "pm" ? 12 : 0); }
  if (h > 23 || mi > 59) return null;
  return { h, mi };
}

// timestamp (ms) of the next h:mi in timezone tz
function nextClock(h, mi, tz, now = new Date()) {
  const z = zonedParts(now, tz);
  const offset = Date.UTC(z.y, z.mo - 1, z.d, z.h, z.mi, z.s) - Math.floor(now.getTime() / 1000) * 1000;
  let target = Date.UTC(z.y, z.mo - 1, z.d, h, mi, 0) - offset;
  if (target <= now.getTime() + 1000) target += 86400000;
  return target;
}

function parseWhen(token, tz, now = new Date()) {
  const d = parseDuration(token);
  if (d) return now.getTime() + d;
  const c = parseClock(token);
  if (c) return nextClock(c.h, c.mi, tz, now);
  return null;
}
module.exports = { parseDuration, parseClock, nextClock, parseWhen };
