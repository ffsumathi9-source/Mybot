// Remembers whether the previous run of the server ended cleanly. A server that was KILLED (out of memory, crash)
// can leave the encryption state out of step with the phones - that is the usual cause of "Waiting for this message".
const fs = require("fs");
const path = require("path");
const { DATA } = require("./paths");
const FILE = path.join(DATA, "run.state");

function write(o) { try { fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(o)); } catch (e) {} }

let info = { unclean: false, previousStart: 0 };
function start() {
  let prev = null;
  try { prev = JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) {}
  info = { unclean: !!(prev && prev.clean === false), previousStart: prev ? prev.startedAt : 0 };
  write({ pid: process.pid, startedAt: Date.now(), clean: false });
  return info;
}
function markClean() { write({ pid: process.pid, startedAt: Date.now(), clean: true }); }
module.exports = { start, markClean, last: () => info };
