// Same file layout as Baileys' useMultiFileAuthState (existing sessions keep working), but safer:
//  - every file is written to a temp file first and then renamed, so a crash / out-of-memory kill in the
//    middle of a write can no longer leave a half-written (corrupt) key file
//  - writes to the same file are queued one after another
//  - creds.json has a backup copy (creds.bak.json) that is used if creds.json ever turns out unreadable
const fs = require("fs");
const path = require("path");
const { BufferJSON, initAuthCreds, proto } = require("./baileys").get();

const pending = new Set(); // every file write that is still running
const fixName = (f) => f.replace(/\//g, "__").replace(/:/g, "-");

async function useAtomicAuthState(folder) {
  await fs.promises.mkdir(folder, { recursive: true });
  const file = (f) => path.join(folder, fixName(f));
  const queue = new Map();

  const write = (data, f) => {
    const prev = queue.get(f) || Promise.resolve();
    const next = prev.catch(() => {}).then(async () => {
      const target = file(f), tmp = target + ".tmp";
      await fs.promises.writeFile(tmp, JSON.stringify(data, BufferJSON.replacer));
      await fs.promises.rename(tmp, target);
    });
    queue.set(f, next);
    pending.add(next);
    next.catch(() => {}).finally(() => { if (queue.get(f) === next) queue.delete(f); pending.delete(next); });
    return next;
  };
  const read = async (f) => {
    try { return JSON.parse(await fs.promises.readFile(file(f), "utf8"), BufferJSON.reviver); } catch (e) { return null; }
  };
  const remove = async (f) => { try { await fs.promises.unlink(file(f)); } catch (e) {} };

  const creds = (await read("creds.json")) || (await read("creds.bak.json")) || initAuthCreds();

  return {
    state: {
      creds,
      keys: {
        get: async (type, ids) => {
          const out = {};
          await Promise.all(ids.map(async (id) => {
            let v = await read(`${type}-${id}.json`);
            if (type === "app-state-sync-key" && v) v = proto.Message.AppStateSyncKeyData.fromObject(v);
            out[id] = v;
          }));
          return out;
        },
        set: async (data) => {
          const tasks = [];
          for (const cat in data) for (const id in data[cat]) {
            const v = data[cat][id], f = `${cat}-${id}.json`;
            tasks.push(v ? write(v, f) : remove(f));
          }
          await Promise.all(tasks);
        },
      },
    },
    saveCreds: async () => { await write(creds, "creds.json"); await write(creds, "creds.bak.json"); },
  };
}
const flushAll = () => Promise.allSettled([...pending]);
module.exports = { useAtomicAuthState, flushAll };
