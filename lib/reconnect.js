// What to do when the WhatsApp connection closes.
//  401 logged out          -> remove the bot (the user removed it on the phone)
//  403 forbidden           -> stop (account restricted); needs a human
//  515 restart required    -> reconnect at once (normal right after linking)
//  440 replaced            -> another copy opened the session; wait long, do not fight
//  500 bad session (x4/10m)-> stop, the session is corrupt, user must link again
//  anything else           -> exponential backoff with a little randomness
function plan(code, bot, now = Date.now()) {
  if (code === 401) return { action: "remove", why: "logged out from the phone" };
  if (code === 403) return { action: "stop", why: "WhatsApp restricted this account (403)" };
  if (code === 408) return { action: "retry", delay: 5000, why: "connection timed out" };
  if (code === 515) return { action: "retry", delay: 500 };
  if (code === 440) return { action: "retry", delay: 60000, why: "the session was opened somewhere else - only ONE copy may run" };
  if (code === 500) {
    bot.bad = (bot.bad || []).filter((t) => now - t < 600000);
    bot.bad.push(now);
    if (bot.bad.length >= 4) return { action: "stop", why: "the session is corrupt - the user must link again" };
  }
  const n = Math.max(1, bot.attempts || 1);
  return { action: "retry", delay: Math.min(60000, 1000 * 2 ** Math.min(n, 6)) + Math.floor(Math.random() * 1000) };
}
module.exports = { plan };
