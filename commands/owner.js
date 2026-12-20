module.exports = {
  name: "owner", aliases: ["creator"], category: "main", desc: "Send the owner's contact",
  run: async ({ sock, from, msg, bot }) => {
    const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:Owner\nTEL;type=CELL;waid=${bot.number}:+${bot.number}\nEND:VCARD`;
    await sock.sendMessage(from, { contacts: { displayName: "Owner", contacts: [{ vcard }] } }, { quoted: msg });
  },
};
