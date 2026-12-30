// Defaults for every hosted bot. Each user can override some of them with commands
// (.mode, .prefix, .set ...). Everything here can also be changed with environment variables.
module.exports = {
  BOT_NAME: process.env.BOT_NAME || "𝑫𝑰𝑵𝑬𝑻𝑯_𝑴𝑫_𝑴𝒊𝒏𝒊_𝑩𝒐𝒕",
  PREFIX: process.env.PREFIX || ".",
  // private = only the owner of that bot number can use it, public = everyone
  MODE: (process.env.DEFAULT_MODE || "private").toLowerCase(),
  MENU_IMAGE_URL: process.env.MENU_IMAGE_URL || "https://files.catbox.moe/20uiui.png",
  ALIVE_IMAGE_URL: process.env.ALIVE_IMAGE_URL || "https://files.catbox.moe/20uiui.png",
  ALIVE_MSG: process.env.ALIVE_MSG || "I'm alive and running 🤖",
  FOOTER: process.env.FOOTER || "© ᴘᴏᴡᴇʀᴇᴅ ʙʏ 𝑫𝑰𝑵𝑬𝑻𝑯_𝑴𝑫_𝑴𝒊𝒏𝒊_𝑩𝒐𝒕",
  STICKER_PACK: process.env.STICKER_PACK || "𝑫𝑰𝑵𝑬𝑻𝑯_𝑴𝑫_𝑴𝒊𝒏𝒊_𝑩𝒐𝒕",
  // ---- auto features (each user can switch them with commands, see .settings) ----
  AUTO_REACT: (process.env.AUTO_REACT || "false") === "true",
  FAKE_TYPING: (process.env.FAKE_TYPING || "false") === "true",
  FAKE_RECORDING: (process.env.FAKE_RECORDING || "false") === "true",
  AUTO_VOICE: (process.env.AUTO_VOICE || "false") === "true",
  AUTO_STATUS_SEEN: (process.env.AUTO_STATUS_SEEN || "false") === "true",
  AUTO_STATUS_REACT: (process.env.AUTO_STATUS_REACT || "false") === "true",
  ANTI_DELETE: (process.env.ANTI_DELETE || "false") === "true",
  ANTI_CALL: (process.env.ANTI_CALL || "false") === "true",
  ALWAYS_ONLINE: (process.env.ALWAYS_ONLINE || "false") === "true",
  AUTO_READ: (process.env.AUTO_READ || "false") === "true",
  AUTO_REPLY: (process.env.AUTO_REPLY || "false") === "true",
  // timezone shown in the menu
  TIMEZONE: process.env.TIMEZONE || "Asia/Colombo",
  AI_MODEL: process.env.AI_MODEL || "claude-haiku-5-5",
};
