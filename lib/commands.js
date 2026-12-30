const fs = require("fs");
const path = require("path");

// A command file may export one command or an array of commands.
const commands = new Map();
const dir = path.join(__dirname, "..", "commands");
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".js"))) {
  for (const cmd of [].concat(require(path.join(dir, file)))) {
    commands.set(cmd.name, cmd);
    for (const a of cmd.aliases || []) commands.set(a, cmd);
  }
}
module.exports = commands;
