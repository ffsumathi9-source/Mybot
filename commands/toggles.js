const TOGGLES = require("../lib/toggles");
const voices = require("../lib/voices");

const state = (v) => (v ? "✅ ON" : "❌ OFF");

function panel(cfg) {
  let t = "╭─「 ⚙️ *SETTINGS* 」\n";
  for (const x of TOGGLES) t += `│ ${x.icon} ${x.label.padEnd(18, " ")} ${state(cfg[x.key])}\n`;
  t += `╰────────────────\n\n📌 Change with: *${cfg.PREFIX}<name> on/off*\n`;
  t += TOGGLES.map((x) => `• ${cfg.PREFIX}${x.name}`).join("\n");
  return t;
}

async function apply(ctx, x, arg) {
  if (!ctx.isOwner) return ctx.reply("❌ Owner only command.");
  const v = (arg || "").toLowerCase();
  if (!["on", "off"].includes(v))
    return ctx.reply(`${x.icon} *${x.label}* is ${state(ctx.cfg[x.key])}\n_${x.desc}_\n\nUsage: ${ctx.cfg.PREFIX}${x.name} on | off`);
  const on = v === "on";
  ctx.cfg[x.key] = on; ctx.store.setFlag(x.key, on);
  let extra = "";
  if (on && x.exclusive && ctx.cfg[x.exclusive]) {
    ctx.cfg[x.exclusive] = false; ctx.store.setFlag(x.exclusive, false);
    extra = "\n(the other fake presence mode was switched off)";
  }
  await ctx.reply(`${x.icon} *${x.label}* is now ${state(on)}${extra}`);
}

module.exports = [
  ...TOGGLES.filter((x) => !x.noCommand).map((x) => ({
    name: x.name, aliases: x.aliases, category: "auto", desc: x.desc,
    run: (ctx) => apply(ctx, x, ctx.args[0]),
  })),
  {
    name: "settings", aliases: ["set", "autos"], category: "auto", desc: "Show all auto features (ON/OFF)",
    run: async (ctx) => {
      // backwards compatible: ".set antidelete on"
      const x = TOGGLES.find((t) => t.name === (ctx.args[0] || "").toLowerCase() || t.aliases.includes((ctx.args[0] || "").toLowerCase()));
      if (x && ctx.args[1]) return apply(ctx, x, ctx.args[1]);
      await ctx.reply(panel(ctx.cfg));
    },
  },
  {
    name: "voices", aliases: ["voicelist"], category: "auto", desc: "List the auto-voice trigger words",
    run: async (ctx) => {
      const list = voices.triggers();
      if (!list.length) return ctx.reply("No voice files found.");
      await ctx.reply(`🔊 *Auto voice triggers* (${list.length})\n\n${list.map((w) => `• ${w}`).join("\n")}\n\nAuto voice is ${state(ctx.cfg.AUTO_VOICE)}.\nSomeone sends exactly one of these words → the bot replies with that voice note.`);
    },
  },
];
