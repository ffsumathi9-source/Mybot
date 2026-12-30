// 1) remembers what we sent, so WhatsApp can ask for a re-send ("Waiting for this message" fix)
// 2) spaces our messages out a little (SEND_GAP_MS) - bursts look like spam to WhatsApp
// 3) retries a send when the connection dropped for a moment
const { sleep } = require("./utils");
const GAP = Number(process.env.SEND_GAP_MS || 250);
const TRANSIENT = /connection closed|timed out|not open|socket|ECONNRESET|EPIPE|stream errored/i;

function wrap(bot, sock) {
  const orig = sock.sendMessage.bind(sock);
  let nextSlot = 0;
  const gap = async () => {
    const now = Date.now();
    const at = Math.max(now, nextSlot);
    nextSlot = at + GAP;
    if (at > now) await sleep(at - now);
  };
  if (typeof sock.relayMessage === "function") {
    const origRelay = sock.relayMessage.bind(sock);
    sock.relayMessage = async (...args) => {
      await gap();
      let lastErr;
      for (let i = 0; i < 3; i++) {
        try { return await origRelay(...args); } catch (e) {
          lastErr = e;
          if (!TRANSIENT.test(String(e && e.message))) throw e;
          await sleep(1000 * (i + 1));
        }
      }
      throw lastErr;
    };
  }
  sock.sendMessage = async (...args) => {
    await gap();
    let lastErr;
    for (let i = 0; i < 3; i++) {
      try {
        const sent = await orig(...args);
        try {
          if (sent?.key?.id && sent.message) {
            bot.sent.set(sent.key.id, sent.message);
            bot.sentDirty = true;
            if (bot.sent.size > 500) bot.sent.delete(bot.sent.keys().next().value);
            if (bot.onSent) bot.onSent(args[0], sent); // delivery tracking (self-repair)
          }
        } catch (e) {}
        return sent;
      } catch (e) {
        lastErr = e;
        if (!TRANSIENT.test(String(e && e.message))) throw e;
        await sleep(1000 * (i + 1));
      }
    }
    throw lastErr;
  };
}
module.exports = { wrap };
