// Full-moon times (Jean Meeus, "Astronomical Algorithms" ch. 49, main periodic terms - accurate to a few minutes).
// Sri Lankan Poya days follow the full moon, so this gives the date of the next Poya (the official calendar decides the exact day).
const rad = (d) => (d * Math.PI) / 180;

function fullMoonJDE(k) {
  const T = k / 1236.85;
  let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.00000015 * T * T * T + 0.00000000073 * T ** 4;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const M = rad(2.5534 + 29.1053567 * k - 0.0000014 * T * T);
  const Mp = rad(201.5643 + 385.81693528 * k + 0.0107582 * T * T);
  const F = rad(160.7108 + 390.67050284 * k - 0.0016118 * T * T);
  const O = rad(124.7746 - 1.56375588 * k + 0.0020672 * T * T);
  jde +=
    -0.40614 * Math.sin(Mp) + 0.17302 * E * Math.sin(M) + 0.01614 * Math.sin(2 * Mp) + 0.01043 * Math.sin(2 * F) +
    0.00734 * E * Math.sin(Mp - M) - 0.00515 * E * Math.sin(Mp + M) + 0.00209 * E * E * Math.sin(2 * M) -
    0.00111 * Math.sin(Mp - 2 * F) - 0.00057 * Math.sin(Mp + 2 * F) + 0.00056 * E * Math.sin(2 * Mp + M) -
    0.00042 * Math.sin(3 * Mp) + 0.00042 * E * Math.sin(M + 2 * F) + 0.00038 * E * Math.sin(M - 2 * F) -
    0.00024 * E * Math.sin(2 * Mp - M) - 0.00017 * Math.sin(O);
  return jde;
}
const jdToMs = (jde) => (jde - 2440587.5) * 86400000 - 69000; // minus ~69 s (TT -> UTC)

// the next `count` full moons at/after `from` (a Date) as Date objects
function nextFullMoons(from = new Date(), count = 3) {
  const approxK = Math.floor(((from.getUTCFullYear() + (from.getUTCMonth() + 1) / 12 - 2000) * 12.3685) - 1);
  const out = [];
  for (let k = approxK; out.length < count && k < approxK + 40; k++) {
    const t = jdToMs(fullMoonJDE(k + 0.5));
    if (t >= from.getTime()) out.push(new Date(t));
  }
  return out;
}
module.exports = { nextFullMoons };
