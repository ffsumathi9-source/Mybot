const fs = require("fs");
const path = require("path");
const { DATA } = require("./paths");
const FILE = path.join(DATA, "stats.json");

const data = { commands: 0, everLinked: 0 };
try { Object.assign(data, JSON.parse(fs.readFileSync(FILE, "utf8"))); } catch (e) {}

function save() {
  try { fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(FILE + ".tmp", JSON.stringify(data)); fs.renameSync(FILE + ".tmp", FILE); } catch (e) {}
}
setInterval(save, 30000).unref();

module.exports = { data, save };
