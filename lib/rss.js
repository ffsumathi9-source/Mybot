const decode = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();

// tiny RSS reader: [{title, link}]
function parseRss(xml, max = 7) {
  const out = [];
  for (const m of String(xml).matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    const t = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(m[1]);
    const l = /<link\b[^>]*>([\s\S]*?)<\/link>/i.exec(m[1]);
    if (t) out.push({ title: decode(t[1]), link: l ? decode(l[1]) : "" });
    if (out.length >= max) break;
  }
  return out;
}
module.exports = { parseRss };
