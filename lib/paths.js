const path = require("path");
// Put a Railway Volume on this folder so sessions survive redeploys.
const DATA = process.env.DATA_DIR || path.join(__dirname, "..", "data");
module.exports = { DATA, SESS: path.join(DATA, "sessions"), USERS: path.join(DATA, "users") };
