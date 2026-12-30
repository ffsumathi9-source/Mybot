// Every on/off feature. Used by the toggle commands, .settings and the menu.
module.exports = [
  { name: "autoreact", aliases: ["react"], key: "AUTO_REACT", icon: "😍", label: "Auto react", desc: "React to incoming messages with random emojis" },
  { name: "faketyping", aliases: ["faketype", "typing"], key: "FAKE_TYPING", icon: "⌨️", label: "Fake typing", desc: 'Show "typing..." in chats', exclusive: "FAKE_RECORDING" },
  { name: "fakerecording", aliases: ["fakerecord", "recording"], key: "FAKE_RECORDING", icon: "🎙️", label: "Fake recording", desc: 'Show "recording audio..." in chats', exclusive: "FAKE_TYPING" },
  { name: "autovoice", aliases: ["voice"], key: "AUTO_VOICE", icon: "🔊", label: "Auto voice", desc: "Reply with a voice note to trigger words (see .voices)" },
  { name: "autostatus", aliases: ["statusseen"], key: "AUTO_STATUS_SEEN", icon: "👀", label: "Auto status view", desc: "Mark statuses as seen" },
  { name: "statusreact", aliases: ["autostatusreact"], key: "AUTO_STATUS_REACT", icon: "💚", label: "Auto status react", desc: "React to statuses with random emojis" },
  { name: "antidelete", aliases: [], key: "ANTI_DELETE", icon: "🗑️", label: "Anti delete", desc: "Send deleted messages to you" },
  { name: "anticall", aliases: [], key: "ANTI_CALL", icon: "📵", label: "Anti call", desc: "Reject incoming calls with a message" },
  { name: "alwaysonline", aliases: ["online"], key: "ALWAYS_ONLINE", icon: "🟢", label: "Always online", desc: 'Show "online" all the time' },
  { name: "autoreply", aliases: [], key: "AUTO_REPLY", icon: "💬", label: "Auto reply", desc: "Answer keywords in private chats (see .autoreply)", noCommand: true },
  { name: "autoread", aliases: ["read"], key: "AUTO_READ", icon: "✔️", label: "Auto read", desc: "Mark incoming messages as read (blue ticks)" },
];
