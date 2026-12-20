// Privacy controls of YOUR WhatsApp account, from a chat. "Ghost mode" = hide last seen and blue ticks.
const LEVELS = { everyone: "all", all: "all", contacts: "contacts", mycontacts: "contacts", nobody: "none", none: "none", same: "match_last_seen", known: "known" };
const OPTS = {
  lastseen: { fn: "updateLastSeenPrivacy", key: "last", label: "Last seen", ok: ["all", "contacts", "contact_blacklist", "none"] },
  online: { fn: "updateOnlinePrivacy", key: "online", label: "Online", ok: ["all", "match_last_seen"] },
  profile: { fn: "updateProfilePicturePrivacy", key: "profile", label: "Profile photo", ok: ["all", "contacts", "contact_blacklist", "none"] },
  status: { fn: "updateStatusPrivacy", key: "status", label: "Status", ok: ["all", "contacts", "contact_blacklist", "none"] },
  readreceipts: { fn: "updateReadReceiptsPrivacy", key: "readreceipts", label: "Read receipts (blue ticks)", ok: ["all", "none"] },
  groupadd: { fn: "updateGroupsAddPrivacy", key: "groupadd", label: "Who can add me to groups", ok: ["all", "contacts", "contact_blacklist"] },
  calls: { fn: "updateCallPrivacy", key: "calladd", label: "Who can call me", ok: ["all", "known"] },
  messages: { fn: "updateMessagesPrivacy", key: "messages", label: "Who can message me", ok: ["all", "contacts"] },
};
const word = (v) => ({ all: "everyone", contacts: "my contacts", contact_blacklist: "contacts except…", none: "nobody", match_last_seen: "same as last seen", known: "known numbers" }[v] || v || "?");
const ownerOnly = (ctx) => (ctx.isOwner ? false : (ctx.reply("❌ Owner only command."), true));

async function apply(sock, name, value) {
  const o = OPTS[name];
  if (typeof sock[o.fn] !== "function") throw new Error("this WhatsApp library version cannot change that setting");
  await sock[o.fn](value);
}

module.exports = [
  {
    name: "privacy", aliases: ["privacysettings"], category: "privacy", desc: "See / change your privacy: .privacy lastseen nobody",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const [what, lvl] = ctx.args.map((x) => x.toLowerCase()); const P = ctx.cfg.PREFIX;
      if (!what) {
        let cur = {};
        try { cur = await ctx.sock.fetchPrivacySettings(true); } catch (e) {}
        const rows = Object.entries(OPTS).map(([n, o]) => `• *${n}* — ${o.label}: ${word(cur[o.key])}`);
        return ctx.reply(`🕶️ *Your privacy*\n\n${rows.join("\n")}\n\nChange: ${P}privacy <name> <everyone|contacts|nobody|same|known>\nExample: ${P}privacy lastseen nobody\n\nQuick: ${P}ghost on  (hide last seen & blue ticks)`);
      }
      const o = OPTS[what];
      const value = LEVELS[lvl];
      if (!o || !value || !o.ok.includes(value)) return ctx.reply(`❌ Usage: ${P}privacy <${Object.keys(OPTS).join("|")}> <${(o ? o.ok : ["everyone", "contacts", "nobody"]).map((v) => Object.keys(LEVELS).find((k) => LEVELS[k] === v) || v).join("|")}>`);
      try { await apply(ctx.sock, what, value); await ctx.reply(`✅ ${o.label}: *${word(value)}*`); } catch (e) { await ctx.reply("❌ Could not change it: " + e.message); }
    },
  },
  {
    name: "ghost", aliases: ["ghostmode"], category: "privacy", desc: "Ghost mode on/off: hide last seen, online & blue ticks",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const v = (ctx.args[0] || "").toLowerCase();
      if (!["on", "off"].includes(v)) return ctx.reply(`🕶️ Usage: ${ctx.cfg.PREFIX}ghost on | off\n\non  = last seen: nobody · online: hidden · blue ticks: off\noff = back to what you had before\n\n_(With blue ticks off you also cannot see others' blue ticks.)_`);
      try {
        if (v === "on") {
          let cur = {};
          try { cur = await ctx.sock.fetchPrivacySettings(true); } catch (e) {}
          if (!ctx.store.data.ghostPrev) { ctx.store.data.ghostPrev = { lastseen: cur.last || "all", online: cur.online || "all", readreceipts: cur.readreceipts || "all" }; ctx.store.save(); }
          await apply(ctx.sock, "lastseen", "none"); await apply(ctx.sock, "online", "match_last_seen"); await apply(ctx.sock, "readreceipts", "none");
          return ctx.reply("🕶️ *Ghost mode ON*\n👁️ Last seen: nobody\n🟢 Online: hidden\n✔️ Blue ticks: off");
        }
        const prev = ctx.store.data.ghostPrev || { lastseen: "all", online: "all", readreceipts: "all" };
        await apply(ctx.sock, "lastseen", prev.lastseen); await apply(ctx.sock, "online", prev.online); await apply(ctx.sock, "readreceipts", prev.readreceipts);
        ctx.store.data.ghostPrev = null; ctx.store.save();
        await ctx.reply("👁️ *Ghost mode OFF* - your privacy settings are back to how they were.");
      } catch (e) { await ctx.reply("❌ Could not change the settings: " + e.message); }
    },
  },
  {
    name: "disappear", aliases: ["ephemeral"], category: "privacy", desc: "Disappearing messages in this chat: .disappear 24h|7d|90d|off",
    run: async (ctx) => {
      if (ownerOnly(ctx)) return;
      const map = { off: 0, "24h": 86400, "1d": 86400, "7d": 604800, "90d": 7776000 };
      const v = (ctx.args[0] || "").toLowerCase();
      if (!(v in map)) return ctx.reply(`Usage: ${ctx.cfg.PREFIX}disappear 24h | 7d | 90d | off   (for THIS chat)`);
      await ctx.sock.sendMessage(ctx.from, { disappearingMessagesInChat: map[v] || false });
      await ctx.reply(v === "off" ? "✅ Disappearing messages are OFF in this chat." : `⏳ Messages in this chat now disappear after ${v}.`);
    },
  },
];
