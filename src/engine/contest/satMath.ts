// Contest problem generators: every answer is computed from the numbers drawn, so the key is never typed by hand.
// `v` keeps the raw numbers so the tests can solve each problem again by a different method.
import { co, fr, gcd, gen, GENERATORS as GENS, sco, sg, type RawProblem, type Rng, type Topic } from './core'
const sm = (id: string, topic: Topic, level: 1 | 2 | 3, fn: (r: Rng) => RawProblem): void => gen(id, 'sat', topic, level, fn)
const nz = (r: Rng, lo: number, hi: number): number => { let x: number; do x = r.i(lo, hi); while (x === 0); return x; };
const T = (s: string): string => `~${s}~`;
const uniq = (right: string, cands: string[]): string[] => { const out = [right]; for (const c of cands) if (!out.includes(c) && out.length < 4) out.push(c); return out; };

// ---------- algebra ----------
sm('s_lin', 'sa', 1, r => {
  const x = nz(r, -8, 9), a = r.i(3, 7), c = r.i(1, a - 1), b = r.i(1, 6), d = a * (x - b) - c * x;
  return { v: { a, b, c, d }, q: `If ~${a}(x - ${b}) = ${co(c, 'x')} ${sg(d)}~, what is the value of ~x~?`.replace('+ 0', ''), a: `${x}`,
    hint: 'Distribute first, then collect the x terms on one side.', sol: `~${a}x - ${a * b} = ${co(c, 'x')} ${sg(d)}~, so ~${co(a - c, 'x')} = ${d + a * b}~ and ~x = ${x}~.`.replace(' + 0', '') };
});
sm('s_line', 'sa', 1, r => {
  const m = nz(r, -4, 5), b = nz(r, -7, 8), x1 = r.i(1, 3), x2 = x1 + r.i(1, 4), y = (x: number): number => m * x + b, f = (m: number, b: number): string => T(`y = ${co(m, 'x')} ${sg(b)}`);
  return { v: { x1, x2, y1: y(x1), y2: y(x2), m, b }, q: `Line ~\\ell~ in the ~xy~-plane passes through the points ~(${x1}, ${y(x1)})~ and ~(${x2}, ${y(x2)})~. Which equation defines line ~\\ell~?`,
    ch: uniq(f(m, b), [f(-m, b), f(m, -b), f(-m, -b), f(m + 1, b), f(m, b + 1)]),
    hint: 'Find the slope, or just test the points in each choice.', sol: `The slope is ~\\frac{${y(x2)} - ${y(x1) < 0 ? `(${y(x1)})` : y(x1)}}{${x2} - ${x1}} = ${m}~. Using ~(${x1}, ${y(x1)})~, the ~y~-intercept is ~${b}~.` };
});
sm('s_mean', 'sa', 1, r => {
  const f = r.i(3, 9) * 5, p = r.i(2, 9), [who, unit, start] = r.p([['a plumber', 'hour', 'a flat fee for the visit'], ['a kayak rental shop', 'hour', 'a flat fee before any time is counted'], ['a printing company', 'poster', 'a setup fee charged before any posters are printed']]);
  return { v: { f, p }, q: `The function ~C(x) = ${p}x + ${f}~ gives the total cost, in dollars, that ${who} charges for ~x~ ${unit}s. What is the best interpretation of ~${p}~ in this context?`,
    ch: [`The cost goes up by \$${p} for each additional ${unit}.`, `The cost is \$${p} before any ${unit}s are counted.`, `The total cost for ${f} ${unit}s is \$${p}.`, `The cost goes up by \$1 for every ${p} additional ${unit}s.`],
    hint: 'What happens to C when x goes up by 1?', sol: `~${p}~ multiplies ~x~, so each additional ${unit} adds \$${p}. The ${f} is ${start}.` };
});
sm('s_sys', 'sa', 2, r => {
  const x = nz(r, -5, 8), y = nz(r, -5, 8), a = r.i(2, 5), b = r.i(2, 5), c = r.i(1, 4), d = -r.i(1, 4);
  if (a * d - b * c === 0) return GENS.s_sys.fn(r);
  return { v: { a, b, c, d, p: a * x + b * y, q: c * x + d * y }, q: `~${co(a, 'x')} ${sco(b, 'y')} = ${a * x + b * y}~\n~${co(c, 'x')} ${sco(d, 'y')} = ${c * x + d * y}~\nThe solution to the given system of equations is ~(x, y)~. What is the value of ~x + y~?`, a: `${x + y}`,
    hint: 'Scale one equation so a variable cancels when you add or subtract.', sol: `Eliminating a variable gives ~x = ${x}~ and ~y = ${y}~. So ~x + y = ${x + y}~.` };
});
sm('s_perp', 'sa', 2, r => {
  const [p, q] = r.p([[2, 3], [3, 4], [5, 2], [3, 5], [4, 3], [5, 3]]), s = r.p([1, -1]), f = (n: number, d: number): string => T(fr(n, d).t);
  return { v: { p, q, s }, q: `Line ~k~ is defined by ~${p}x ${s > 0 ? '-' : '+'} ${q}y = ${r.i(4, 18)}~. Line ~n~ is perpendicular to line ~k~. What is the slope of line ~n~?`,
    ch: [f(-s * q, p), f(s * q, p), f(-s * p, q), f(s * p, q)],
    hint: 'Put line k in the form y = mx + b, then take the negative reciprocal of m.', sol: `Line ~k~ has slope ~${fr(s * p, q).t}~. The slope of a perpendicular line is the negative reciprocal, ~${fr(-s * q, p).t}~.` };
});
sm('s_ineq', 'sa', 2, r => {
  const f = r.i(2, 6) * 10, p = r.i(6, 14), B = f + p * r.i(8, 20) + r.i(1, p - 1), a = Math.floor((B - f) / p);
  return { v: { f, p, B }, q: `A club has \$${B} to spend on a party. The room costs \$${f}, and food costs \$${p} per guest. What is the greatest number of guests the club can afford?`, a: `${a}`,
    hint: 'Write an inequality, then think about which way to round.', sol: `~${f} + ${p}g \\le ${B}~ gives ~g \\le ${((B - f) / p).toFixed(2)}~. Guests come in whole numbers, so the greatest is **${a}**.` };
});
sm('s_nosol', 'sa', 3, r => {
  const a = r.i(2, 6), b = r.i(2, 7), k = r.i(2, 4), c = r.i(3, 9), d = c * k + r.i(1, 5);
  return { v: { a, b, c, d, k }, q: `~${a}x - ${b}y = ${c}~\n~kx - ${b * k}y = ${d}~\nIn the given system, ~k~ is a constant. The system has no solution. What is the value of ~k~?`, a: `${a * k}`,
    hint: 'No solution means parallel lines: same slope, different intercepts.', sol: `The ~y~ coefficient is multiplied by ${k}, so the ~x~ coefficient must be too: ~k = ${a} \\cdot ${k} = ${a * k}~. The constants are not in that ratio (~${c} \\cdot ${k} \\ne ${d}~), so the lines never meet.` };
});
sm('s_inf', 'sa', 3, r => {
  const a = r.i(2, 7), b = r.i(2, 9), m = r.i(2, 5);
  return { v: { a, b, m }, q: `~${m}(${a}x + ${b}) = px + q~\nIn the given equation, ~p~ and ~q~ are constants. The equation has infinitely many solutions. What is the value of ~p + q~?`, a: `${m * (a + b)}`,
    hint: 'Infinitely many solutions means both sides are the same expression.', sol: `The left side is ~${m * a}x + ${m * b}~. Both sides must match, so ~p = ${m * a}~, ~q = ${m * b}~ and ~p + q = ${m * (a + b)}~.` };
});

// ---------- advanced math ----------
sm('s_feval', 'sb', 1, r => {
  const a = r.i(2, 4), b = nz(r, -6, 6), c = nz(r, -9, 9), x = -r.i(2, 5), y = a * x * x + b * x + c;
  return { v: { a, b, c, x }, q: `The function ~f~ is defined by ~f(x) = ${a}x^2 ${sco(b, 'x')} ${sg(c)}~. What is the value of ~f(${x})~?`, a: `${y}`,
    hint: 'Put the negative number in parentheses before you square it.', sol: `~${a}(${x * x}) ${sg(b * x)} ${sg(c)} = ${y}~.` };
});
sm('s_quad', 'sb', 1, r => {
  const p = r.i(2, 11), q = -r.i(1, 11); if (p + q === 0) return GENS.s_quad.fn(r);
  return { v: { b: -(p + q), c: p * q }, q: `~x^2 ${sco(-(p + q), 'x')} ${sg(p * q)} = 0~\nWhat is the positive solution to the given equation?`, a: `${p}`,
    hint: `Find two numbers that multiply to ${p * q} and add to ${-(p + q)}.`, sol: `It factors as ~(x - ${p})(x + ${-q}) = 0~, so ~x = ${p}~ or ~x = ${q}~. The positive one is **${p}**.` };
});
sm('s_vert', 'sb', 2, r => {
  const a = r.i(1, 3), h = nz(r, -5, 6), k = nz(r, -12, 12), b = -2 * a * h, c = a * h * h + k;
  return { v: { a, b, c }, q: `The function ~g~ is defined by ~g(x) = ${co(a, 'x^2')} ${sco(b, 'x')} ${sg(c)}~. What is the minimum value of ~g(x)~?`.replace(' + 0~', '~'), a: `${k}`,
    hint: 'The minimum happens at x = −b/(2a). The question asks for the value there, not for x.', sol: `The vertex is at ~x = ${h}~, and ~g(${h}) = ${k}~. In vertex form, ~g(x) = ${a === 1 ? '' : a}(x ${sg(-h)})^2 ${sg(k)}~.` };
});
sm('s_exp', 'sb', 2, r => {
  const P = r.i(2, 9) * 100, k = r.p([2, 3]), n = r.i(4, 9), f = (b: number, e: string): string => T(`P(t) = ${P}(${b})^{${e}}`);
  return { v: { P, k, n }, q: `A culture starts with ${P} bacteria. The number of bacteria ${k === 2 ? 'doubles' : 'triples'} every ${n} hours. Which function gives the number of bacteria ~t~ hours after the start?`,
    ch: [f(k, `t/${n}`), f(k, `${n}t`), f(n, `t/${k}`), f(n, `${k}t`)],
    hint: `Test a time you know: after ${n} hours the count should be ${P * k}.`, sol: `The count is multiplied by ${k} once for each ${n} hours, which happens ~t/${n}~ times. Check: at ~t = ${n}~ the exponent is 1 and the count is ${P * k}.` };
});
sm('s_rad', 'sb', 2, r => {
  const [m, n] = r.p([[2, 3], [3, 4], [4, 5], [2, 5], [5, 3], [3, 5]]);
  return { v: { m, n }, q: `Which expression is equivalent to ~x^{${m}/${n}}~, where ~x > 0~?`, ch: [T(`\\sqrt[${n}]{x^{${m}}}`), T(`\\sqrt[${m}]{x^{${n}}}`), T(`\\frac{x^{${m}}}{x^{${n}}}`), T(`\\frac{${m}x}{${n}}`)],
    hint: 'In a fractional exponent, one part is a power and the other is a root.', sol: `The numerator is the power and the denominator is the root: ~x^{${m}/${n}} = \\sqrt[${n}]{x^{${m}}}~.` };
});
sm('s_disc', 'sb', 3, r => {
  const a = r.i(1, 4), m = r.i(2, 7), b = 2 * a * m;
  return { v: { a, b }, q: `~${co(a, 'x^2')} - ${b}x + c = 0~\nIn the given equation, ~c~ is a constant. The equation has exactly one real solution. What is the value of ~c~?`, a: `${a * m * m}`,
    hint: 'Exactly one real solution means the discriminant is zero.', sol: `~b^2 - 4ac = 0~ gives ~${b * b} = ${4 * a}c~, so ~c = ${a * m * m}~.` };
});
sm('s_tan', 'sb', 3, r => {
  const m = r.i(1, 6) * 2, b = r.i(1, 4) * 2, h = (m - b) / 2; if (h === 0) return GENS.s_tan.fn(r);
  const c = r.i(1, 9) + h * h, k = c - h * h;
  return { v: { b, c, m }, q: `~y = x^2 + ${b}x + ${c}~\n~y = ${m}x + k~\nIn the given system, ~k~ is a constant. The graphs of the equations intersect at exactly one point in the ~xy~-plane. What is the value of ~k~?`, a: `${k}`,
    hint: 'Set the two expressions for y equal, then use the discriminant.', sol: `~x^2 ${sco(b - m, 'x')} + (${c} - k) = 0~ has one solution when ~${(b - m) ** 2} = 4(${c} - k)~. So ~${c} - k = ${h * h}~ and ~k = ${k}~.` };
});
sm('s_factor', 'sb', 2, r => {
  const a = r.i(2, 5), b = r.i(2, 9); if (gcd(a, b) > 1) return GENS.s_factor.fn(r);
  return { v: { a, b }, q: `Which expression is equivalent to ~${a * a}x^2 - ${b * b}~?`, ch: [T(`(${a}x - ${b})(${a}x + ${b})`), T(`(${a}x - ${b})^2`), T(`(${a * a}x - ${b})(x + ${b})`), T(`${a}(${a}x - ${b * b})`)],
    hint: 'Both terms are perfect squares.', sol: `It is a difference of squares: ~(${a}x)^2 - ${b}^2 = (${a}x - ${b})(${a}x + ${b})~.` };
});
sm('s_rat', 'sb', 3, r => {
  const p = r.i(1, 6), q = r.i(1, 6), a = r.i(2, 6), b = r.i(2, 6); if (p === q) return GENS.s_rat.fn(r);
  const s = a + b, k = a * q + b * p, f = (n: number, c: number): string => T(`\\frac{${n}x + ${c}}{(x + ${p})(x + ${q})}`);
  return { v: { p, q, a, b }, q: `Which expression is equivalent to ~\\frac{${a}}{x + ${p}} + \\frac{${b}}{x + ${q}}~, where ~x > 0~?`,
    ch: uniq(f(s, k), [f(s, a * p + b * q), T(`\\frac{${s}}{2x + ${p + q}}`), T(`\\frac{${s}}{(x + ${p})(x + ${q})}`), f(s, k + 1)]),
    hint: 'Each numerator gets multiplied by the other denominator.', sol: `~${a}(x + ${q}) + ${b}(x + ${p}) = ${s}x + ${k}~ over the common denominator.` };
});

// ---------- problem solving and data analysis ----------
sm('s_pct', 'sc', 1, r => {
  const p = r.p([15, 20, 30, 35, 40, 45, 60, 80]), n = r.i(3, 18) * 20;
  return { v: { p, x: (p * n) / 100 }, q: `${(p * n) / 100} is ${p}% of what number?`, a: `${n}`, hint: 'Write it as an equation: “is” means equals, “of” means times.', sol: `~${p / 100}n = ${(p * n) / 100}~, so ~n = ${n}~.` };
});
sm('s_growth', 'sc', 2, r => {
  const p = r.p([4, 6, 8, 12, 15, 18, 25]), up = r.p([true, false]), y = (v: string): string => T(v);
  const m = up ? 1 + p / 100 : 1 - p / 100, F = (x: number): string => y(`${+x.toFixed(3)}n`);
  return { v: { p, up }, q: `This year, a town has ~n~ registered cyclists. Next year, that number is expected to be ${p}% ${up ? 'greater' : 'less'}. Which expression represents the expected number of registered cyclists next year?`,
    ch: [F(m), F(p / 100), F(2 - m), F(up ? 1 + p / 1000 : 1 - p / 1000)],
    hint: 'Start from 100% of n.', sol: `${100}% ${up ? 'plus' : 'minus'} ${p}% is ${up ? 100 + p : 100 - p}%, so multiply by ${+m.toFixed(2)}.` };
});
sm('s_unit', 'sc', 2, r => {
  const k = r.i(2, 12), mph = k * 15;
  return { v: { mph }, q: `An object travels at a constant speed of ${mph} miles per hour. What is its speed, in feet per second? (1 mile = 5,280 feet)`, a: `${k * 22}`,
    hint: 'Multiply by feet per mile, then divide by seconds per hour.', sol: `~${mph} \\cdot \\frac{5280}{3600} = ${k * 22}~.` };
});
sm('s_table', 'sc', 2, r => {
  const g = [[r.i(8, 30), r.i(8, 30)], [r.i(8, 30), r.i(8, 30)]], row = g.map(x => x[0] + x[1]), A = fr(g[1][0], row[1]);
  return { v: { g }, q: 'The table shows how a group of students get to school. If a student is chosen at random from the tenth graders, what is the probability that the student takes the bus?', a: A.a, t: A.t,
    fig: { type: 'table', headers: ['Grade', 'Bus', 'Other', 'Total'], rows: [['Ninth', ...g[0], row[0]], ['Tenth', ...g[1], row[1]]].map((x) => x.map(String)) },
    hint: 'The student is already known to be a tenth grader. Which total is that?', sol: `Only the tenth-grade row counts: ~\\frac{${g[1][0]}}{${row[1]}}${A.t === `\\frac{${g[1][0]}}{${row[1]}}` ? '' : ' = ' + A.t}~.` };
});
sm('s_fit', 'sc', 2, r => {
  const m = r.i(2, 6) / 2 * r.p([1, -1]), b = r.i(26, 34), x = r.i(3, 7), d = r.p([-3, -2, 2, 3]), Y = m * x + b, P = Array.from({ length: 8 }, (_, i) => [i + 1, i + 1 === x ? Y + d : m * (i + 1) + b + r.p([-1, -0.5, 0.5, 1])]);
  return { v: { m, b, x, y: Y + d }, q: `The scatterplot shows data for two variables, ~x~ and ~y~, with a line of best fit ~y = ${m}x + ${b}~. The data point at ~x = ${x}~ has a ~y~-value of ${Y + d}. How much ${d > 0 ? 'greater' : 'less'} is this than the value the line predicts?`, a: `${Math.abs(d)}`,
    fig: { type: 'plot', xMin: 0, xMax: 9, yMin: 0, yMax: 60, xTickStep: 1, yTickStep: 10, curves: [{ expr: `${m}*x+${b}`, label: 'line of best fit', color: 'accent' }], points: P.map((p) => ({ x: `${p[0]}`, y: `${p[1]}`, color: 'ink' })) },
    hint: 'Put the x-value into the equation of the line.', sol: `The line predicts ~${m}(${x}) + ${b} = ${Y}~. The difference is ~${Math.max(Y, Y + d)} - ${Math.min(Y, Y + d)} = ${Math.abs(d)}~.` };
});
sm('s_out', 'sc', 2, r => {
  const b = r.i(10, 20), L = [b, b + 2, b + 2, b + 3, b + 5], big = b * 5;
  return { v: { L, big }, q: `A data set consists of the values ${L.join(', ')}. The value ${big} is added to the data set. Which statement best describes how the mean and the median change?`,
    ch: ['The mean increases by more than the median does.', 'The median increases by more than the mean does.', 'The mean and the median increase by the same amount.', 'The mean increases, and the median decreases.'],
    hint: 'The median only cares about position. The mean cares about size.', sol: `The median goes from ${b + 2} to ${b + 2.5}. The mean goes from ${(L.reduce((x, y) => x + y) / 5).toFixed(1)} to ${((L.reduce((x, y) => x + y) + big) / 6).toFixed(1)}. An extreme value pulls the mean much more.` };
});
sm('s_moe', 'sc', 3, r => {
  const m = r.i(35, 65), e = r.i(2, 5), n = r.i(3, 9) * 100;
  return { v: { m, e }, q: `From a random sample of ${n} voters in a city, a researcher estimates that ${m}% of all voters in the city support a new park, with an associated margin of error of ${e}%. Which conclusion is most appropriate?`,
    ch: [`It is plausible that between ${m - e}% and ${m + e}% of all voters in the city support the park.`, `Exactly ${m}% of all voters in the city support the park.`, `It is plausible that between ${m - e}% and ${m + e}% of voters in every city support a new park.`, `At least ${m + e}% of all voters in the city support the park.`],
    hint: 'What group was sampled, and how certain can an estimate be?', sol: `The margin of error gives a plausible range around the estimate, from ${m - e}% to ${m + e}%, and only for the population that was sampled.` };
});
sm('s_pctrev', 'sc', 3, r => {
  const u = r.p([20, 25, 50, 60, 100]), P = r.i(4, 20) * 10, n = (P * (100 + u)) / 100;
  return { v: { u, n }, q: `The price of a ticket increased by ${u}% from 2024 to 2025. The 2025 price is \$${n}. What was the 2024 price, in dollars?`, a: `${P}`,
    hint: `Do not take ${u}% off the new price. The ${u}% was of the old price.`, sol: `~${(100 + u) / 100}P = ${n}~, so ~P = ${P}~.` };
});

// ---------- geometry and trigonometry ----------
sm('s_cyl', 'sd', 1, r => {
  const R0 = r.i(2, 7), h = r.i(3, 12);
  return { v: { V: R0 * R0 * h, h }, q: `A right circular cylinder has a volume of ~${R0 * R0 * h}\\pi~ cubic centimeters and a height of ${h} centimeters. What is the radius of the base, in centimeters?`, a: `${R0}`,
    hint: 'V = πr²h.', sol: `~\\pi r^2 \\cdot ${h} = ${R0 * R0 * h}\\pi~, so ~r^2 = ${R0 * R0}~ and ~r = ${R0}~.` };
});
sm('s_circ', 'sd', 2, r => {
  const h = nz(r, -6, 6), k = nz(r, -6, 6), R0 = r.i(2, 9), c = R0 * R0 - h * h - k * k;
  if (c === 0) return GENS.s_circ.fn(r);
  return { v: { D: -2 * h, E: -2 * k, c }, q: `~x^2 ${sco(-2 * h, 'x')} + y^2 ${sco(-2 * k, 'y')} = ${c}~\nThe given equation defines a circle in the ~xy~-plane. What is the radius of the circle?`, a: `${R0}`,
    hint: 'Complete the square for x and for y.', sol: `Add ${h * h} and ${k * k} to both sides: ~(x ${sg(-h)})^2 + (y ${sg(-k)})^2 = ${R0 * R0}~. The radius is ~\\sqrt{${R0 * R0}} = ${R0}~.` };
});
sm('s_trig', 'sd', 2, r => {
  const [a, b, c] = r.p([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]]), A = fr(a, b);
  return { v: { a, c }, q: `In triangle ~ABC~, angle ~C~ is a right angle and ~\\sin A = \\frac{${a}}{${c}}~. What is the value of ~\\tan A~?`, ...A,
    hint: 'Sketch the triangle, label opposite and hypotenuse, and find the third side.', sol: `The opposite side is ${a}k and the hypotenuse is ${c}k, so the adjacent side is ${b}k. ~\\tan A = ${A.t}~.` };
});
sm('s_cof', 'sd', 3, r => {
  const x = r.i(4, 14), a = r.i(2, 4), b = r.i(1, 9), c = r.i(1, 3), d = 90 - a * x - b - c * x; if (d < 1) return GENS.s_cof.fn(r);
  return { v: { a, b, c, d }, q: `Two acute angles have measures ~(${a}x + ${b})^\\circ~ and ~(${co(c, 'x')} + ${d})^\\circ~, and ~\\sin(${a}x + ${b})^\\circ = \\cos(${co(c, 'x')} + ${d})^\\circ~. What is the value of ~x~?`, a: `${x}`,
    hint: 'If the sine of one acute angle equals the cosine of another, what do the angles add to?', sol: `The angles are complementary: ~${a + c}x + ${b + d} = 90~, so ~x = ${x}~.` };
});
sm('s_arc', 'sd', 2, r => {
  const d = r.p([30, 45, 60, 90, 120, 72, 40]), k = r.i(1, 4), C0 = (360 / d) * k * 2;
  return { v: { d, C0 }, q: `Points ~A~ and ~B~ lie on a circle with center ~O~ and a circumference of ${C0}. The measure of angle ~AOB~ is ${d}°. What is the length of minor arc ~AB~?`, a: `${2 * k}`,
    hint: 'The arc is the same fraction of the circumference as the angle is of 360°.', sol: `~\\frac{${d}}{360} \\cdot ${C0} = ${2 * k}~.` };
});
sm('s_3060', 'sd', 2, r => {
  const s = r.i(3, 12), f = (o: number, m: number): string => T(`${o === 1 ? '' : o}${m === 1 ? '' : `\\sqrt{${m}}`}`);
  return { v: { s }, q: `In a right triangle, one angle measures 30° and the side opposite that angle has length ${s}. What is the length of the longer leg?`,
    ch: [f(s, 3), f(2 * s, 1), f(s, 2), f(2 * s, 3)],
    fig: { type: 'drawing', width: 260, height: 180, alt: `Right triangle with a 30 degree angle opposite a side of ${s}`, items: [{ kind: 'polygon', points: [[210, 60], [210, 150], [54, 150]], fill: 'accent', opacity: 0.12 }, { kind: 'polygon', points: [[210, 60], [210, 150], [54, 150]] }, { kind: 'polyline', points: [[210, 138], [198, 138], [198, 150]] }, { kind: 'text', x: 228, y: 105, text: `$${s}$` }, { kind: 'text', x: 98, y: 139, text: '$30^\\circ$' }] },
    hint: 'The sides of a 30-60-90 triangle are in the ratio 1 : √3 : 2.', sol: `The side opposite 30° is the shorter leg, ${s}. The longer leg is ~\\sqrt3~ times that: ~${s}\\sqrt3~.` };
});
sm('s_rad2', 'sd', 3, r => {
  const [n, d] = r.p([[2, 3], [3, 4], [5, 6], [7, 6], [4, 5], [5, 4], [7, 9]]);
  return { v: { n, d }, q: `An angle has a measure of ~\\frac{${n}\\pi}{${d}}~ radians. What is the measure of the angle, in degrees?`, a: `${(180 * n) / d}`,
    hint: 'π radians is 180°.', sol: `~\\frac{${n}}{${d}} \\cdot 180 = ${(180 * n) / d}~.` };
});
sm('s_scale', 'sd', 3, r => {
  const k = r.i(2, 5), A = r.i(3, 15), f = r.p(['volume', 'area']);
  return { v: { k, A, f }, q: f === 'volume' ? `Cube ~M~ has a volume of ${A} cubic inches. Each edge of cube ~N~ is ${k} times as long as an edge of cube ~M~. What is the volume of cube ~N~, in cubic inches?` : `Square ~M~ has an area of ${A} square inches. Each side of square ~N~ is ${k} times as long as a side of square ~M~. What is the area of square ~N~, in square inches?`,
    a: `${A * k ** (f === 'volume' ? 3 : 2)}`, hint: 'Lengths, areas and volumes scale by different powers.', sol: `${f === 'volume' ? 'Volume' : 'Area'} scales by ~${k}^${f === 'volume' ? 3 : 2} = ${k ** (f === 'volume' ? 3 : 2)}~, so the answer is ~${A} \\cdot ${k ** (f === 'volume' ? 3 : 2)} = ${A * k ** (f === 'volume' ? 3 : 2)}~.` };
});
