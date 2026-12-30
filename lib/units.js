// Offline unit converter (includes Sri Lankan land units: perch, rood, acre)
const LEN = { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 };
const MASS = { mg: 1e-6, g: 0.001, kg: 1, lb: 0.45359237, oz: 0.028349523125, t: 1000 };
const VOL = { ml: 0.001, l: 1, gal: 3.785411784, cup: 0.2365882365, floz: 0.0295735295625 };
const SPEED = { ms: 1, kmh: 1 / 3.6, mph: 0.44704, kn: 0.514444 };
const AREA = { m2: 1, km2: 1e6, ha: 1e4, sqft: 0.09290304, perch: 25.29285264, rood: 1011.7141056, acre: 4046.8564224 };
const GROUPS = [LEN, MASS, VOL, SPEED, AREA];
const ALIAS = { inch: "in", inches: "in", foot: "ft", feet: "ft", mile: "mi", miles: "mi", kilometer: "km", kilometre: "km", kilometers: "km", kilometres: "km", meter: "m", metre: "m", meters: "m", metres: "m", pound: "lb", pounds: "lb", lbs: "lb", ounce: "oz", kilogram: "kg", kilograms: "kg", gram: "g", grams: "g", liter: "l", litre: "l", liters: "l", litres: "l", gallon: "gal", "km/h": "kmh", kph: "kmh", "m/s": "ms", sqm: "m2", acres: "acre", perches: "perch", hectare: "ha", hectares: "ha", celsius: "c", fahrenheit: "f", kelvin: "k", "°c": "c", "°f": "f" };

function convert(value, from, to) {
  from = ALIAS[from.toLowerCase()] || from.toLowerCase();
  to = ALIAS[to.toLowerCase()] || to.toLowerCase();
  const T = ["c", "f", "k"];
  if (T.includes(from) && T.includes(to)) {
    const c = from === "c" ? value : from === "f" ? (value - 32) * 5 / 9 : value - 273.15;
    return to === "c" ? c : to === "f" ? c * 9 / 5 + 32 : c + 273.15;
  }
  for (const g of GROUPS) if (from in g && to in g) return (value * g[from]) / g[to];
  throw new Error(`I can't convert ${from} to ${to}`);
}
module.exports = { convert, units: "mm cm m km in ft yd mi | mg g kg lb oz | ml l gal cup | kmh mph ms | m2 sqft perch rood acre ha | c f k" };
