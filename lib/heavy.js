// Heavy jobs (downloading / converting / uploading media) use a lot of memory. Only a few may run at the same time
// across ALL users, so a couple of big videos can never push the small server out of memory.
const MAX = Number(process.env.HEAVY_CONCURRENCY || 2);
let active = 0;
const waiters = [];

async function runHeavy(fn, { waitMs = 120000 } = {}) {
  if (active >= MAX) {
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => { const i = waiters.indexOf(go); if (i >= 0) waiters.splice(i, 1); reject(new Error("busy")); }, waitMs);
      const go = () => { clearTimeout(t); resolve(); };
      waiters.push(go);
    });
  }
  active++;
  try { return await fn(); } finally { active--; const next = waiters.shift(); if (next) next(); }
}
module.exports = { runHeavy, state: () => ({ active, waiting: waiters.length, max: MAX }) };
