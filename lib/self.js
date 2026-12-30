// The "Message yourself" chat can be addressed in two ways: by phone number (94...@s.whatsapp.net) or by
// WhatsApp's newer hidden id (...@lid). If the bot writes to the wrong form, the phone shows
// "Waiting for this message". So the bot LEARNS which form your self chat really uses (from the messages
// you type there), remembers it, and always writes to that one.
const norm = (j) => String(j || "").replace(/:\d+(?=@)/, "");
const pnOf = (bot) => bot.number + "@s.whatsapp.net";

function selfJids(bot) {
  const u = bot.sock?.user || {};
  return [pnOf(bot), u.id && norm(u.id), u.lid && norm(u.lid)].filter(Boolean);
}
const isSelfChat = (bot, jid) => !!jid && selfJids(bot).includes(norm(jid));

// where to send things meant for the owner
// (before it has been learned: the hidden-id form if WhatsApp gave us one, else the phone-number form)
const selfJid = (bot) => bot.store.data.selfChat || (bot.sock?.user?.lid ? norm(bot.sock.user.lid) : pnOf(bot));

// call with every incoming chat id (and the optional phone-number alias WhatsApp attaches to @lid chats)
function learn(bot, jid, alt) {
  if (!jid || jid.endsWith("@g.us") || jid === "status@broadcast") return;
  const matches = isSelfChat(bot, jid) || (alt && norm(alt) === pnOf(bot));
  if (matches && bot.store.data.selfChat !== jid) {
    bot.store.data.selfChat = jid;
    bot.store.save();
    console.log(`[${bot.number}] self chat address learned: ${jid.endsWith("@lid") ? "lid" : "phone number"}`);
  }
}
module.exports = { selfJid, isSelfChat, learn, norm };
