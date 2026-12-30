// Clean shutdown: flush everything to disk, close sockets WITHOUT logging out, then exit.
let going = false;

function shutdown(reason, code = 0) {
  if (going) return;
  going = true;
  console.log(`[shutdown] ${reason}`);
  try { require("./manager").stopAll(); } catch (e) {}
  try { require("./stats").save(); } catch (e) {}
  // wait (max 4 s) until every encryption-key file is written, THEN mark the exit as clean
  const pendingWrites = (() => { try { return require("./authstate").flushAll(); } catch (e) { return Promise.resolve(); } })();
  Promise.race([pendingWrites, new Promise((r) => setTimeout(r, 4000))]).then(() => {
    try { require("./runstate").markClean(); } catch (e) {}
    try { require("./lock").release(); } catch (e) {}
    setTimeout(() => process.exit(code), 300);
  });
}

function install() {
  process.on("SIGTERM", () => shutdown("SIGTERM (redeploy / stop)"));
  process.on("SIGINT", () => shutdown("SIGINT"));
  // one stray error must never kill every friend's bot
  const brief = (e) => (e && e.stack ? e.stack.split("\n").slice(0, 3).join(" | ") : String(e));
  process.on("unhandledRejection", (e) => console.error("unhandledRejection:", brief(e)));
  process.on("uncaughtException", (e) => console.error("uncaughtException:", brief(e)));
}
module.exports = { shutdown, install, isShuttingDown: () => going };
