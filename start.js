// Starts the website (pair-code page + admin panel) and every saved user's bot.
require("./lib/quiet"); // hide libsignal's noisy decrypt logs
require("./lib/lifecycle").install(); // clean shutdown on redeploy + never die from one stray error

// the WhatsApp library is loaded first (works with both the 6.x and the newer 7.x builds)
require("./lib/baileys").load().then(() => {
  console.log("WhatsApp library version:", require("./lib/baileys").version());
  require("./server.js");
}).catch((e) => { console.error("Could not load @whiskeysockets/baileys:", e); process.exit(1); });
