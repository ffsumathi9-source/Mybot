// Safe calculator (no eval). + - * / % ^ ( ) and sqrt abs round floor ceil sin cos tan log ln exp, pi, e
const FN = { sqrt: Math.sqrt, abs: Math.abs, round: Math.round, floor: Math.floor, ceil: Math.ceil, sin: Math.sin, cos: Math.cos, tan: Math.tan, log: Math.log10, ln: Math.log, exp: Math.exp };
const CONST = { pi: Math.PI, e: Math.E };

function calc(input) {
  const s = String(input).toLowerCase().replace(/\s+/g, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/,/g, "");
  if (!s) throw new Error("empty");
  if (s.length > 200) throw new Error("too long");
  let i = 0;
  const fail = () => { throw new Error("bad expression"); };

  function expr() {
    let v = term();
    while (s[i] === "+" || s[i] === "-") { const op = s[i++]; const r = term(); v = op === "+" ? v + r : v - r; }
    return v;
  }
  function term() {
    let v = power();
    while (s[i] === "*" || s[i] === "/" || s[i] === "%") {
      const op = s[i++]; const r = power();
      v = op === "*" ? v * r : op === "/" ? v / r : v % r;
    }
    return v;
  }
  function power() {
    const b = unary();
    if (s[i] === "^") { i++; return Math.pow(b, power()); }
    return b;
  }
  function unary() {
    if (s[i] === "-") { i++; return -unary(); }
    if (s[i] === "+") { i++; return unary(); }
    return primary();
  }
  function primary() {
    if (s[i] === "(") { i++; const v = expr(); if (s[i++] !== ")") fail(); return v; }
    const num = /^\d*\.?\d+(?:e[+-]?\d+)?/.exec(s.slice(i));
    if (num && !/^e(?![+-]?\d)/.test(s.slice(i))) { i += num[0].length; return parseFloat(num[0]); }
    const id = /^[a-z]+/.exec(s.slice(i));
    if (!id) fail();
    i += id[0].length;
    if (id[0] in CONST) return CONST[id[0]];
    if (id[0] in FN) { if (s[i++] !== "(") fail(); const v = expr(); if (s[i++] !== ")") fail(); return FN[id[0]](v); }
    return fail();
  }
  const v = expr();
  if (i !== s.length) fail();
  if (!Number.isFinite(v)) throw new Error("not a finite number");
  return Number(v.toPrecision(12));
}
module.exports = { calc };
