const { numberOf } = require("./utils");

const idsOf = (p) => [p.id, p.jid, p.phoneNumber, p.lid].filter(Boolean).map(numberOf);

// is this jid (or lid) an admin of the group?
function isAdminOf(meta, jid) {
  const n = numberOf(jid || "");
  return meta.participants.some((p) => p.admin && idsOf(p).includes(n));
}

// Check group / admin / bot-admin requirements. Replies and returns null when not satisfied.
async function guard(ctx, { admin = true, botAdmin = false } = {}) {
  if (!ctx.isGroup) { await ctx.reply("❌ This command only works in groups."); return null; }
  const info = await ctx.groupInfo();
  if (admin && !info.isAdmin) { await ctx.reply("❌ Group admins only."); return null; }
  if (botAdmin && !info.isBotAdmin) { await ctx.reply("❌ Make the bot a group admin first."); return null; }
  return info;
}

module.exports = { isAdminOf, guard, idsOf };
