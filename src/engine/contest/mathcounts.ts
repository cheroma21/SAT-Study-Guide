// Contest problem generators: every answer is computed from the numbers drawn, so the key is never typed by hand.
// `v` keeps the raw numbers so the tests can solve each problem again by a different method.
import { C, fact, fr, gcd, gen, GENERATORS as GENS, lcm, rt, type RawProblem, type Rng, type Topic } from './core'
const sup = (p: number, e: number): string => (e === 1 ? `${p}` : `${p}^{${e}}`);
const mc = (id: string, topic: Topic, level: 1 | 2 | 3, fn: (r: Rng) => RawProblem): void => gen(id, 'mc', topic, level, fn)
const label = (x: number, y: number, s: string): Record<string, unknown> => ({ kind: 'text', x, y, text: s })

// ---------- number theory ----------
mc('nt_factors', 'nt', 1, r => {
  const [p, q] = r.p([[2, 3], [2, 5], [2, 7], [3, 5]]), a = r.i(2, p === 2 ? 4 : 3), b = r.i(1, 2), n = p ** a * q ** b;
  return { v: { n }, q: `How many positive integers are factors of ${n}?`, unit: 'factors', a: `${(a + 1) * (b + 1)}`,
    hint: 'Write the prime factorization first. Each factor uses some number of each prime, possibly none.',
    sol: `~${n} = ${sup(p, a)} \\cdot ${sup(q, b)}~. A factor uses 0 to ${a} copies of ${p} and 0 to ${b} copies of ${q}, so there are ~(${a}+1)(${b}+1) = ${(a + 1) * (b + 1)}~ factors.` };
});
mc('nt_gcdlcm', 'nt', 1, r => {
  const g = r.i(3, 12), [x, y] = r.p([[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [2, 7], [3, 7], [5, 6]]), A = g * x, B = g * y;
  return { v: { A, g, L: lcm(A, B) }, q: `Two positive integers have a greatest common factor of ${g} and a least common multiple of ${lcm(A, B)}. One of the integers is ${A}. What is the other?`, a: `${B}`,
    hint: 'For any two positive integers, GCF times LCM equals the product of the two integers.',
    sol: `~${g} \\cdot ${lcm(A, B)} = ${A} \\cdot n~, so ~n = \\frac{${g * lcm(A, B)}}{${A}} = ${B}~.` };
});
mc('nt_rem', 'nt', 2, r => {
  const [m, n] = r.p([[5, 7], [4, 9], [7, 9], [5, 8], [6, 11], [7, 11], [8, 9], [5, 12]]), x = r.i(n + 2, m * n - 1), a = x % m, b = x % n;
  return { v: { m, n, a, b }, q: `What is the least positive integer that leaves a remainder of ${a} when divided by ${m} and a remainder of ${b} when divided by ${n}?`, a: `${x}`,
    hint: `List numbers that leave remainder ${b} when divided by ${n}, and check each one against ${m}.`,
    sol: `Numbers that leave remainder ${b} on division by ${n} are ${b}, ${b + n}, ${b + 2 * n}, and so on, going up by ${n}. The first one that also leaves remainder ${a} on division by ${m} is **${x}**. The next would be ${m * n} later.` };
});
mc('nt_units', 'nt', 2, r => {
  const d = r.p([2, 3, 7, 8]), a = r.i(1, 9) * 10 + d, e = r.i(21, 99), cyc = [1, 2, 3, 4].map(k => d ** k % 10), k = e % 4;
  return { v: { a, e }, q: `What is the units digit of ~${a}^{${e}}~?`, a: `${cyc[(e - 1) % 4]}`,
    hint: `Only the units digit ${d} matters. Write the units digits of its first few powers and look for a cycle.`,
    sol: `Units digits of powers of ${d} repeat ${cyc.join(', ')}. ${e} leaves remainder ${k} when divided by 4, so the units digit is the ${k === 0 ? 'last' : ['first', 'second', 'third'][k - 1]} in the cycle, **${cyc[(e - 1) % 4]}**.` };
});
mc('nt_zeros', 'nt', 2, r => {
  const n = r.i(26, 140), t = [5, 25, 125].map(p => Math.floor(n / p)), z = t[0] + t[1] + t[2];
  return { v: { n }, q: `How many zeros are at the end of ~${n}!~ when it is written out as an integer?`, unit: 'zeros', a: `${z}`,
    hint: 'Each trailing zero needs a factor of 2 and a factor of 5. The 5s run out first.',
    sol: `Count factors of 5. There are ${t[0]} multiples of 5, ${t[1]} multiples of 25${t[2] ? ` and ${t[2]} of 125` : ''}, each adding one more 5. The total is **${z}**.` };
});
mc('nt_base', 'nt', 2, r => {
  const b = r.i(5, 8), d = [r.i(1, b - 1), r.i(0, b - 1), r.i(0, b - 1)], n = d[0] * b * b + d[1] * b + d[2];
  return { v: { b, s: d.join('') }, q: `What is the base-ten value of ~${d.join('')}_{${b}}~?`, a: `${n}`,
    hint: `The place values from right to left are 1, ${b} and ${b * b}.`,
    sol: `~${d[0]} \\cdot ${b * b} + ${d[1]} \\cdot ${b} + ${d[2]} = ${n}~.` };
});
mc('nt_sqdiv', 'nt', 3, r => {
  const e = [r.i(3, 7), r.i(2, 5), r.i(2, 4)], c = e.map(x => Math.floor(x / 2) + 1), a = c[0] * c[1] * c[2];
  return { v: { e }, q: `How many positive factors of ~2^{${e[0]}} \\cdot 3^{${e[1]}} \\cdot 5^{${e[2]}}~ are perfect squares?`, unit: 'factors', a: `${a}`,
    hint: 'In a perfect square, every prime has an even exponent.',
    sol: `Each exponent must be even (0 counts). That gives ${c[0]} choices for 2, ${c[1]} for 3 and ${c[2]} for 5: ~${c.join(' \\cdot ')} = ${a}~.` };
});

mc('nt_sumdiv', 'nt', 3, r => {
  const [p, q] = r.p([[2, 3], [2, 5], [3, 5], [2, 7]]), a = r.i(2, p === 2 ? 4 : 3), b = r.i(1, 2), n = p ** a * q ** b, f = (p: number, e: number): number => (p ** (e + 1) - 1) / (p - 1), g = (p: number, e: number): string => Array.from({ length: e + 1 }, (_, i) => p ** i).join(' + ');
  return { v: { n }, q: `What is the sum of all the positive integer factors of ${n}?`, a: `${f(p, a) * f(q, b)}`,
    hint: 'Factor into primes. Multiplying out (1 + p + p² + …)(1 + q + …) produces every factor once.',
    sol: `~${n} = ${sup(p, a)} \\cdot ${sup(q, b)}~, so the sum is ~(${g(p, a)})(${g(q, b)}) = ${f(p, a)} \\cdot ${f(q, b)} = ${f(p, a) * f(q, b)}~.` };
});
mc('nt_frob', 'nt', 3, r => {
  const [p, q] = r.p([[4, 7], [5, 7], [5, 8], [6, 11], [7, 9], [4, 9], [7, 10], [8, 11], [5, 12]]), a = p * q - p - q;
  return { v: { p, q }, q: `A shop sells muffins only in boxes of ${p} and boxes of ${q}. What is the greatest number of muffins that cannot be bought exactly?`, unit: 'muffins', a: `${a}`,
    hint: `Once you can make ${p} totals in a row, you can make everything after them.`,
    sol: `${p} and ${q} have no common factor, so the greatest impossible total is ~${p} \\cdot ${q} - ${p} - ${q} = ${a}~. After it, the next ${p} totals in a row all work.` };
});

// ---------- counting ----------
mc('ct_word', 'ct', 1, r => {
  const w = r.p(['LEVEL', 'BANANA', 'PEPPER', 'KAYAK', 'COFFEE', 'TATTOO', 'EGGS', 'APPLE', 'CANAL', 'BOOK']), k: Record<string, number> = {};
  for (const c of w) k[c] = (k[c] || 0) + 1;
  const reps = Object.values(k).filter(x => x > 1), a = fact(w.length) / reps.reduce((x, y) => x * fact(y), 1);
  return { v: { w }, q: `In how many distinguishable ways can the letters of ${w} be arranged?`, unit: 'ways', a: `${a}`,
    hint: 'Arrange the letters as if all were different, then divide by the ways repeated letters can swap among themselves.',
    sol: `There are ${w.length} letters, with repeats of size ${reps.join(', ')}: ~\\frac{${w.length}!}{${reps.map(x => x + '!').join(' \\cdot ')}} = ${a}~.` };
});
mc('ct_shake', 'ct', 1, r => {
  const n = r.i(7, 25);
  return { v: { n }, q: `Everyone at a party shakes hands exactly once with everyone else. If there are ${C(n, 2)} handshakes, how many people are at the party?`, unit: 'people', a: `${n}`,
    hint: 'With n people, each shakes n − 1 hands, and that counts every handshake twice.',
    sol: `~\\frac{n(n-1)}{2} = ${C(n, 2)}~, so ~n(n-1) = ${n * (n - 1)} = ${n} \\cdot ${n - 1}~ and ~n = ${n}~.` };
});
mc('ct_comm', 'ct', 2, r => {
  const s = r.i(4, 7), e = r.i(4, 7), k = r.i(3, 4), j = r.i(1, k - 1), a = C(s, j) * C(e, k - j);
  return { v: { s, e, k, j }, q: `A team of ${k} students is chosen from ${s} seventh graders and ${e} eighth graders. How many different teams have exactly ${j} seventh grader${j > 1 ? 's' : ''}?`, unit: 'teams', a: `${a}`,
    hint: 'Choose the seventh graders and the eighth graders separately, then multiply.',
    sol: `~\\binom{${s}}{${j}} \\cdot \\binom{${e}}{${k - j}} = ${C(s, j)} \\cdot ${C(e, k - j)} = ${a}~.` };
});
mc('ct_paths', 'ct', 2, r => {
  const x = r.i(3, 6), y = r.i(2, 5), px = r.i(1, x - 1), py = r.i(1, y - 1), a = C(px + py, px) * C(x - px + y - py, x - px);
  return { v: { x, y, px, py }, q: `An ant walks on grid lines from (0, 0) to (${x}, ${y}), moving only 1 unit right or 1 unit up at each step. How many paths pass through the point (${px}, ${py})?`, unit: 'paths', a: `${a}`,
    hint: 'Split the walk in two: first to the required point, then from there to the end.',
    sol: `To (${px}, ${py}): ~\\binom{${px + py}}{${px}} = ${C(px + py, px)}~ paths. From there: ~\\binom{${x - px + y - py}}{${x - px}} = ${C(x - px + y - py, x - px)}~ paths. The product is **${a}**.` };
});
mc('ct_incl', 'ct', 2, r => {
  const [p, q] = r.p([[3, 5], [4, 6], [6, 8], [3, 7], [4, 10], [6, 9], [2, 7]]), N = r.i(8, 40) * 10, L = lcm(p, q), f = (d: number): number => Math.floor(N / d), a = f(p) + f(q) - f(L);
  return { v: { p, q, N }, q: `How many integers from 1 to ${N}, inclusive, are divisible by ${p} or by ${q}?`, unit: 'integers', a: `${a}`,
    hint: 'Add the two counts, then take away whatever you counted twice.',
    sol: `Multiples of ${p}: ${f(p)}. Multiples of ${q}: ${f(q)}. Multiples of both are multiples of ${L}: ${f(L)}. So ~${f(p)} + ${f(q)} - ${f(L)} = ${a}~.` };
});
mc('ct_stars', 'ct', 3, r => {
  const k = r.i(3, 4), n = r.i(k + 4, 13), a = C(n - 1, k - 1);
  return { v: { n, k }, q: `In how many ways can ${n} identical stickers be given to ${k} children so that each child gets at least one?`, unit: 'ways', a: `${a}`,
    hint: `Line the stickers up in a row. You need ${k - 1} dividers in the gaps between them.`,
    sol: `There are ${n - 1} gaps between ${n} stickers, and you pick ${k - 1} of them for dividers: ~\\binom{${n - 1}}{${k - 1}} = ${a}~.` };
});
mc('ct_apart', 'ct', 3, r => {
  const n = r.i(5, 7), a = fact(n) - 2 * fact(n - 1);
  return { v: { n }, q: `${['Five', 'Six', 'Seven'][n - 5]} friends sit in a row of ${n} chairs. Two of them, Ana and Ben, refuse to sit next to each other. How many seating arrangements are possible?`, unit: 'arrangements', a: `${a}`,
    hint: 'Count every arrangement, then subtract the ones where Ana and Ben are together. Glue them into one block.',
    sol: `All arrangements: ~${n}! = ${fact(n)}~. Together: ~2 \\cdot ${n - 1}! = ${2 * fact(n - 1)}~. Apart: ~${fact(n)} - ${2 * fact(n - 1)} = ${a}~.` };
});

mc('ct_rect', 'ct', 3, r => {
  const m = r.i(3, 6), n = r.i(3, 6), a = C(m + 1, 2) * C(n + 1, 2); let s = 0; for (let k = 1; k <= Math.min(m, n); k++) s += (m - k + 1) * (n - k + 1);
  return { v: { m, n }, q: `A ${m} by ${n} grid is made of unit squares. How many rectangles that are not squares can be traced along the grid lines?`, unit: 'rectangles', a: `${a - s}`,
    hint: 'A rectangle is fixed by two vertical lines and two horizontal lines. Count the squares separately.',
    sol: `All rectangles: ~\\binom{${m + 1}}{2} \\cdot \\binom{${n + 1}}{2} = ${a}~. Squares of every size: ${s}. The difference is **${a - s}**.` };
});

// ---------- probability ----------
mc('pr_dice', 'pr', 1, r => {
  const s = r.i(4, 10), n = 6 - Math.abs(7 - s), A = fr(n, 36);
  return { v: { s }, q: `Two fair six-sided dice are rolled. What is the probability that the sum is ${s}? Express your answer as a common fraction.`, ...A,
    hint: 'There are 36 equally likely ordered rolls. List the ones that work.', sol: `${n} of the 36 rolls add to ${s}, so the probability is ~${n === 1 ? '' : `\\frac{${n}}{36} = `}${A.t}~.` };
});
mc('pr_marb', 'pr', 2, r => {
  const x = r.i(3, 7), y = r.i(2, 6), T = C(x + y, 2), n = C(x, 2) + C(y, 2), A = fr(n, T);
  return { v: { x, y }, q: `A bag holds ${x} red and ${y} blue marbles. Two are drawn at random without replacement. What is the probability that they are the same color? Express your answer as a common fraction.`, ...A,
    hint: 'Count pairs: how many pairs in total, and how many pairs match?',
    sol: `There are ~\\binom{${x + y}}{2} = ${T}~ pairs. Matching pairs: ~${C(x, 2)} + ${C(y, 2)} = ${n}~. The probability is ~${A.t}~.` };
});
mc('pr_coin', 'pr', 2, r => {
  const n = r.i(4, 6), k = r.i(2, n - 1); let c = 0; for (let j = k; j <= n; j++) c += C(n, j);
  const A = fr(c, 2 ** n);
  return { v: { n, k }, q: `A fair coin is flipped ${n} times. What is the probability of getting at least ${k} heads? Express your answer as a common fraction.`, ...A,
    hint: `All ${2 ** n} sequences are equally likely. Add the counts for ${k} heads, ${k + 1} heads, and so on.`,
    sol: `Favorable sequences: ~${Array.from({ length: n - k + 1 }, (_, i) => C(n, k + i)).join(' + ')} = ${c}~ out of ~2^{${n}} = ${2 ** n}~. The probability is ~${A.t}~.` };
});
mc('pr_max', 'pr', 3, r => {
  const k = r.i(2, 6), n = k ** 3 - (k - 1) ** 3, A = fr(n, 216);
  return { v: { k }, q: `Three fair six-sided dice are rolled. What is the probability that the greatest number showing is exactly ${k}? Express your answer as a common fraction.`, ...A,
    hint: `Rolls where everything is at most ${k}, minus rolls where everything is at most ${k - 1}.`,
    sol: `At most ${k}: ~${k}^3 = ${k ** 3}~ rolls. At most ${k - 1}: ~${k - 1}^3 = ${(k - 1) ** 3}~. The greatest is exactly ${k} in ${n} of 216 rolls, so ~${A.t}~.` };
});
mc('pr_geo', 'pr', 3, r => {
  const [n, d] = r.p([[1, 2], [2, 3], [3, 4], [3, 5], [4, 5], [2, 5], [5, 6]]), A = fr(n * n, 2 * d * d);
  return { v: { n, d }, q: `Two real numbers are chosen at random between 0 and 1. What is the probability that their sum is less than ~\\frac{${n}}{${d}}~? Express your answer as a common fraction.`, ...A,
    hint: 'Plot the two numbers as a point in a 1 by 1 square. Which region works?',
    sol: `The points that work form a right triangle in the corner of the unit square with both legs ~\\frac{${n}}{${d}}~. Its area is ~\\frac12 \\cdot \\frac{${n * n}}{${d * d}} = ${A.t}~.` };
});
mc('pr_spin', 'pr', 1, r => {
  const n = r.i(3, 5) * 4, k = r.p([3, 4, 5]), c = Math.floor(n / k), A = fr(n - c, n);
  return { v: { n, k }, q: `A card is drawn at random from ${n} cards numbered 1 through ${n}. What is the probability that the number is not a multiple of ${k}? Express your answer as a common fraction.`, ...A,
    hint: 'Count the multiples, then subtract from the total.', sol: `There are ${c} multiples of ${k}, so ${n - c} cards work: ~\\frac{${n - c}}{${n}}${A.t === `\\frac{${n - c}}{${n}}` ? '' : ' = ' + A.t}~.` };
});

// ---------- algebra ----------
mc('al_shop', 'al', 1, r => {
  const p = r.i(2, 5), n = r.i(p + 1, 9), a = r.i(2, 5), b = r.i(2, 5), c = a + r.i(1, 3), d = b;
  return { v: { a, b, c, d, X: a * p + b * n, Y: c * p + d * n }, q: `${a} pens and ${b} notebooks cost \$${a * p + b * n}. ${c} pens and ${d} notebooks cost \$${c * p + d * n}. In dollars, how much does one notebook cost?`, unit: 'dollars', a: `${n}`,
    hint: 'The number of notebooks is the same both times. What explains the difference in cost?',
    sol: `${c - a} extra pen${c - a > 1 ? 's' : ''} cost ~${c * p + d * n} - ${a * p + b * n} = ${(c - a) * p}~ dollars, so a pen is ${p} dollars. Then ~${b}n = ${a * p + b * n} - ${a * p} = ${b * n}~ and ~n = ${n}~.` };
});
mc('al_op', 'al', 1, r => {
  const k = r.i(2, 5), x = r.i(2, 9), y = r.i(2, 9), z = r.i(2, 5), m = k * x - y, a = k * m - z;
  return { v: { k, x, y, z }, q: `The operation ★ is defined by ~a ★ b = ${k}a - b~. What is the value of ~(${x} ★ ${y}) ★ ${z}~?`.replace(/★/g, '\\star'), a: `${a}`,
    hint: 'Do the parentheses first, then use the result as the new first number.',
    sol: `~${x} \\star ${y} = ${k * x} - ${y} = ${m}~. Then ~${m < 0 ? `(${m})` : m} \\star ${z} = ${k * m} - ${z} = ${a}~.` };
});
mc('al_sumsq', 'al', 2, r => {
  const x = r.i(2, 11), y = r.i(2, 11), s = x + y, p = x * y, a = s * s - 2 * p;
  return { v: { s, p }, q: `If ~x + y = ${s}~ and ~xy = ${p}~, what is the value of ~x^2 + y^2~?`, a: `${a}`,
    hint: 'What do you get when you square x + y?', sol: `~(x+y)^2 = x^2 + 2xy + y^2~, so ~x^2 + y^2 = ${s}^2 - 2(${p}) = ${s * s} - ${2 * p} = ${a}~.` };
});
mc('al_recip', 'al', 2, r => {
  const b = r.i(7, 15), c = r.p([2, 3, 4, 6, 7, 9]), A = fr(b, c);
  return { v: { b, c }, q: `Let ~r~ and ~s~ be the solutions of ~x^2 - ${b}x + ${c} = 0~. What is the value of ~\\frac1r + \\frac1s~?${A.a.includes('/') ? ' Express your answer as a common fraction.' : ''}`, ...A,
    hint: 'Combine the two fractions. You need r + s and rs, not r and s themselves.',
    sol: `~\\frac1r + \\frac1s = \\frac{r+s}{rs}~. The sum of the solutions is ${b} and the product is ${c}, so the value is ~${A.t}~.` };
});
mc('al_consec', 'al', 2, r => {
  const n = r.p([5, 7, 9, 11]), m = r.i(12, 60), S = n * m;
  return { v: { n, S }, q: `The sum of ${n} consecutive integers is ${S}. What is the greatest of these integers?`, a: `${m + (n - 1) / 2}`,
    hint: 'With an odd number of consecutive integers, the middle one is the average.',
    sol: `The middle integer is ~${S} \\div ${n} = ${m}~. The greatest is ${(n - 1) / 2} more, **${m + (n - 1) / 2}**.` };
});
mc('al_cube', 'al', 3, r => {
  const k = r.i(3, 9), a = k ** 3 - 3 * k;
  return { v: { k }, q: `If ~x + \\frac1x = ${k}~, what is the value of ~x^3 + \\frac{1}{x^3}~?`, a: `${a}`,
    hint: 'Cube both sides and group the middle terms.', sol: `~\\left(x+\\frac1x\\right)^3 = x^3 + \\frac1{x^3} + 3\\left(x+\\frac1x\\right)~, so the value is ~${k}^3 - 3(${k}) = ${a}~.` };
});
mc('al_sfft', 'al', 3, r => {
  const p = r.i(2, 6), q = r.i(2, 6), n = r.p([12, 18, 20, 28, 30, 42, 24, 36]), k = n - p * q;
  let c = 0; for (let d = 1; d <= n; d++) if (n % d === 0 && d - q > 0 && n / d - p > 0) c++;
  if (c === 0 || k <= 0) return GENS.al_sfft.fn(r);
  const pairs = []; for (let d = 1; d <= n; d++) if (n % d === 0 && d - q > 0 && n / d - p > 0) pairs.push(`(${d - q}, ${n / d - p})`);
  return { v: { p, q, k }, q: `How many ordered pairs of positive integers ~(x, y)~ satisfy ~xy + ${p}x + ${q}y = ${k}~?`, unit: 'pairs', a: `${c}`,
    hint: `Add ${p * q} to both sides so the left side factors.`,
    sol: `Adding ${p * q} gives ~(x+${q})(y+${p}) = ${n}~. Try each factor pair of ${n} where the first factor is more than ${q} and the second is more than ${p}: ${pairs.join(', ')}. That is **${c}**.` };
});

// ---------- geometry ----------
const TRIP = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]];
mc('ge_right', 'ge', 1, r => {
  const [a, b, c] = r.p(TRIP), k = r.i(1, a > 5 ? 2 : 4);
  return { v: { a: a * k, c: c * k }, q: `A right triangle has a leg of length ${a * k} and a hypotenuse of length ${c * k}, as shown. What is its area, in square units?`, unit: 'units²', a: `${(a * b * k * k) / 2}`,
    fig: { type: 'drawing', width: 260, height: 180, alt: `Right triangle with a leg of ${a * k} and a hypotenuse of ${c * k}`, items: [{ kind: 'polygon', points: [[50, 20], [50, 150], [220, 150]], fill: 'accent', opacity: 0.12 }, { kind: 'polygon', points: [[50, 20], [50, 150], [220, 150]] }, { kind: 'polyline', points: [[50, 138], [62, 138], [62, 150]] }, label(32, 88, `$${a * k}$`), label(152, 74, `$${c * k}$`)] },
    hint: 'Find the other leg first. Look for a familiar right triangle.',
    sol: `The other leg is ~\\sqrt{${c * k}^2 - ${a * k}^2} = ${b * k}~. The area is ~\\frac12 \\cdot ${a * k} \\cdot ${b * k} = ${(a * b * k * k) / 2}~.` };
});
mc('ge_poly', 'ge', 1, r => {
  const n = r.p([5, 6, 8, 9, 10, 12, 15, 18, 20]), ang = 180 - 360 / n;
  return { v: { ang }, q: `Each interior angle of a regular polygon measures ${ang}°. How many diagonals does the polygon have?`, unit: 'diagonals', a: `${(n * (n - 3)) / 2}`,
    hint: 'Exterior angles are easier: they always add to 360°.',
    sol: `Each exterior angle is ~180 - ${ang} = ${360 / n}~ degrees, so there are ~360 \\div ${360 / n} = ${n}~ sides. Diagonals: ~\\frac{${n} \\cdot ${n - 3}}{2} = ${(n * (n - 3)) / 2}~.` };
});
const HER = [[13, 14, 15, 84], [10, 13, 13, 60], [9, 10, 17, 36], [13, 20, 21, 126], [10, 17, 21, 84], [15, 15, 18, 108], [5, 5, 6, 12], [17, 17, 16, 120], [7, 15, 20, 42]];
mc('ge_heron', 'ge', 2, r => {
  const [a, b, c, S] = r.p(HER), s = (a + b + c) / 2, [x, y, z] = r.sh([a, b, c]);
  return { v: { a, b, c }, q: `What is the area, in square units, of a triangle with side lengths ${x}, ${y} and ${z}?`, unit: 'units²', a: `${S}`,
    hint: 'Use Heron’s formula, or drop an altitude and look for two right triangles.',
    sol: `The semiperimeter is ${s}, so the area is ~\\sqrt{${s} \\cdot ${s - x} \\cdot ${s - y} \\cdot ${s - z}} = ${S}~.` };
});
mc('ge_simil', 'ge', 2, r => {
  const [p, q] = r.p([[2, 3], [3, 4], [2, 5], [3, 5], [1, 3], [4, 5]]), k = r.i(2, 6), A = p * p * k, B = q * q * k;
  return { v: { p, q, A }, q: `Two similar triangles have perimeters in the ratio ${p}:${q}. The smaller triangle has area ${A} cm². What is the area, in square centimeters, of the larger triangle?`, unit: 'cm²', a: `${B}`,
    hint: 'Areas scale by the square of the length ratio.', sol: `The area ratio is ~${p * p}:${q * q}~, so the larger area is ~${A} \\cdot \\frac{${q * q}}{${p * p}} = ${B}~.` };
});
mc('ge_sector', 'ge', 2, r => {
  const d = r.p([30, 40, 45, 60, 72, 90, 120, 135]), R0 = r.i(3, 12), F = fr(d * R0 * R0, 360), pi = F.a.includes('/') ? `${F.a}*pi` : `${F.a === '1' ? '' : F.a}pi`;
  const th = (d * Math.PI) / 180, x = 130 + 72 * Math.cos(th), y = 95 - 72 * Math.sin(th);
  return { v: { d, R0 }, q: `A sector of a circle has radius ${R0} inches and a central angle of ${d}°. What is the area of the sector, in square inches? Express your answer in terms of π.`, unit: 'in²', a: pi, t: `${F.t === '1' ? '' : F.t}\\pi`,
    fig: { type: 'drawing', width: 260, height: 190, alt: `Circle of radius ${R0} with a ${d} degree sector`, items: [{ kind: 'circle', cx: 130, cy: 95, r: 72 }, { kind: 'polygon', points: [[130, 95], ...Array.from({ length: 31 }, (_, i) => [130 + 72 * Math.cos((th * i) / 30), 95 - 72 * Math.sin((th * i) / 30)])], fill: 'accent', opacity: 0.2 }, { kind: 'polyline', points: [[202, 95], [130, 95], [x, y]] }, label(166, 110, `$${R0}$`), label(130 + 36 * Math.cos(th / 2), 95 - 36 * Math.sin(th / 2), `$${d}^\\circ$`)] },
    hint: 'What fraction of the whole circle is this?', sol: `The sector is ~\\frac{${d}}{360}~ of the circle: ~\\frac{${d}}{360} \\cdot \\pi \\cdot ${R0}^2 = ${F.t === '1' ? '' : F.t}\\pi~.` };
});
mc('ge_shoe', 'ge', 2, r => {
  let P: number[][], A2: number; do { P = [[r.i(0, 3), r.i(0, 3)], [r.i(5, 9), r.i(0, 4)], [r.i(1, 8), r.i(5, 7)]]; A2 = Math.abs((P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1])); } while (A2 < 10);
  const A = fr(A2, 2);
  return { v: { P }, q: `What is the area, in square units, of the triangle with vertices ${P.map(p => `(${p[0]}, ${p[1]})`).join(', ')}?${A2 % 2 ? ' Express your answer as a common fraction.' : ''}`, unit: 'units²', ...A,
    fig: { type: 'plot', xMin: -0.5, xMax: 9.5, yMin: -0.5, yMax: 7.5, xTickStep: 1, yTickStep: 1, equalAspect: true, lines: P.map((p, i) => ({ kind: 'segment', x1: `${p[0]}`, y1: `${p[1]}`, x2: `${P[(i + 1) % 3][0]}`, y2: `${P[(i + 1) % 3][1]}`, color: 'accent' })), points: P.map((p) => ({ x: `${p[0]}`, y: `${p[1]}`, label: `(${p[0]}, ${p[1]})` })) },
    hint: 'Draw the smallest rectangle around it with sides on grid lines, then subtract the corner pieces. The shoelace formula works too.',
    sol: `By the shoelace formula, twice the area is ${A2}, so the area is ~${A.t}~.` };
});
mc('ge_inrad', 'ge', 3, r => {
  const [a, b, c, S] = r.p(HER), A = fr(2 * S, a + b + c), [x, y, z] = r.sh([a, b, c]);
  return { v: { a, b, c }, q: `A circle is inscribed in a triangle with side lengths ${x}, ${y} and ${z}. What is the radius of the circle?${A.a.includes('/') ? ' Express your answer as a common fraction.' : ''}`, unit: 'units', ...A,
    hint: 'Area equals inradius times semiperimeter.', sol: `Heron’s formula gives area ${S}, and the semiperimeter is ${(a + b + c) / 2}. So ~r = \\frac{${S}}{${(a + b + c) / 2}}${A.t === `\\frac{${S}}{${(a + b + c) / 2}}` ? '' : ' = ' + A.t}~.` };
});
mc('ge_faces', 'ge', 3, r => {
  const x = r.i(2, 6), y = r.i(3, 8), z = r.i(4, 10);
  return { v: { A: x * y, B: y * z, C: x * z }, q: `Three faces of a rectangular box that meet at a corner have areas ${x * y}, ${y * z} and ${x * z} square inches. What is the volume of the box, in cubic inches?`, unit: 'in³', a: `${x * y * z}`,
    hint: 'Multiply the three areas together. What do you notice?', sol: `If the edges are a, b and c, the product of the areas is ~(abc)^2~. So ~V = \\sqrt{${x * y} \\cdot ${y * z} \\cdot ${x * z}} = ${x * y * z}~.` };
});
mc('ge_diag', 'ge', 3, r => {
  const s = r.i(2, 8), A = rt(3, s);
  return { v: { S: 6 * s * s }, q: `The total surface area of a cube is ${6 * s * s} cm². What is the length, in centimeters, of a diagonal that runs through the interior of the cube from one vertex to the opposite vertex? Express your answer in simplest radical form.`, unit: 'cm', ...A,
    hint: 'Find the edge, then use the Pythagorean theorem twice.', sol: `Each face has area ${s * s}, so the edge is ${s}. The diagonal is ~\\sqrt{${s}^2+${s}^2+${s}^2} = ${A.t}~.` };
});

// ---------- sequences and data ----------
mc('sq_nth', 'sq', 1, r => {
  const d = r.i(3, 9), a1 = r.i(2, 12), i = r.i(3, 5), j = i + r.i(3, 5), n = r.i(20, 50), t = (k: number): number => a1 + (k - 1) * d;
  return { v: { i, j, n, x: t(i), y: t(j) }, q: `In an arithmetic sequence, term ${i} is ${t(i)} and term ${j} is ${t(j)}. What is term ${n}?`, a: `${t(n)}`,
    hint: `How many steps are there from term ${i} to term ${j}?`, sol: `${j - i} steps add ${t(j) - t(i)}, so each step adds ${d}. Term ${n} is ~${t(i)} + ${n - i} \\cdot ${d} = ${t(n)}~.` };
});
mc('st_mean', 'sq', 1, r => {
  const n = r.i(4, 6), m = r.i(80, 88), k = m + r.i(1, 2), x = (n + 1) * k - n * m;
  return { v: { n, m, k }, q: `The mean of Kai’s first ${n} test scores is ${m}. What score on the next test would raise the mean to ${k}?`, unit: 'points', a: `${x}`,
    hint: 'Work with totals, not means.', sol: `The total now is ~${n} \\cdot ${m} = ${n * m}~. It needs to be ~${n + 1} \\cdot ${k} = ${(n + 1) * k}~. The next score must be **${x}**.` };
});
mc('sq_sum', 'sq', 2, r => {
  const d = r.i(2, 6), a = r.i(1, 9), n = r.i(12, 30), l = a + (n - 1) * d, S = (n * (a + l)) / 2;
  return { v: { a, d, l }, q: `What is the value of the sum ~${a} + ${a + d} + ${a + 2 * d} + \\cdots + ${l}~, where each term is ${d} more than the one before?`, a: `${S}`,
    hint: 'Count the terms, then multiply by the average of the first and last.', sol: `There are ~\\frac{${l} - ${a}}{${d}} + 1 = ${n}~ terms with average ~\\frac{${a} + ${l}}{2}~. The sum is **${S}**.` };
});
mc('st_medrange', 'sq', 2, r => {
  const m = r.i(10, 30), mode = m + r.i(3, 6);
  const S = m + 2 * mode + (m - 1) + (m - 2);
  return { v: { m, mode }, q: `Five positive integers have a median of ${m} and a unique mode of ${mode}. What is the greatest possible sum of the five integers?`, a: `${S}`,
    hint: `Put them in order. Where do ${m} and the two copies of ${mode} go?`,
    sol: `In order they are ~a, b, ${m}, ${mode}, ${mode}~. The mode is unique, so ~a~, ~b~ and ${m} must all differ. The greatest choices are ${m - 2} and ${m - 1}. The sum is **${S}**.` };
});
mc('sq_geo', 'sq', 3, r => {
  const [n, d] = r.p([[1, 2], [1, 3], [2, 3], [3, 4], [2, 5], [1, 4], [3, 5]]), a = r.i(3, 12), A = fr(a * d, d - n);
  return { v: { a, n, d }, q: `What is the sum of the infinite geometric series with first term ${a} and common ratio ~\\frac{${n}}{${d}}~?${A.a.includes('/') ? ' Express your answer as a common fraction.' : ''}`, ...A,
    hint: 'Call the sum S. What does multiplying S by the ratio do?', sol: `~S = \\frac{a}{1-r} = \\frac{${a}}{1 - ${n}/${d}} = ${A.t}~.` };
});
mc('sq_tele', 'sq', 3, r => {
  const k = r.i(1, 4), n = r.i(9, 30), A = fr(n - k + 1, k * (n + 1));
  return { v: { k, n }, q: `What is the value of ~\\frac{1}{${k} \\cdot ${k + 1}} + \\frac{1}{${k + 1} \\cdot ${k + 2}} + \\cdots + \\frac{1}{${n} \\cdot ${n + 1}}~? Express your answer as a common fraction.`, ...A,
    hint: 'Each term splits into a difference of two unit fractions.', sol: `~\\frac{1}{m(m+1)} = \\frac1m - \\frac1{m+1}~, so everything cancels except ~\\frac{1}{${k}} - \\frac{1}{${n + 1}} = ${A.t}~.` };
});

// ---------- rates and percents ----------
mc('rt_ratio', 'rt', 1, r => {
  const [p, q] = r.p([[2, 3], [3, 5], [4, 7], [5, 8], [3, 4], [5, 6]]), k = r.i(4, 15);
  return { v: { p, q, D: (q - p) * k }, q: `The ratio of cats to dogs at a shelter is ${p}:${q}. There are ${(q - p) * k} more dogs than cats. How many animals are there in all?`, unit: 'animals', a: `${(p + q) * k}`,
    hint: 'How many ratio parts make up the difference?', sol: `The difference is ${q - p} part${q - p > 1 ? 's' : ''}, so one part is ${k} animals. In all there are ${p + q} parts: ~${p + q} \\cdot ${k} = ${(p + q) * k}~.` };
});
mc('rt_pct', 'rt', 1, r => {
  const u = r.p([10, 20, 25, 50]), d = r.p([10, 20, 40, 50]), net = ((100 + u) * (100 - d)) / 100, P = r.p([40, 80, 120, 200]);
  return { v: { P, u, d }, q: `A \$${P} jacket is marked up ${u}%, and then the new price is reduced by ${d}%. What is the final price, in dollars?`, unit: 'dollars', a: `${+((P * net) / 100).toFixed(2)}`,
    hint: 'The second percent is taken from the new price, not the original.', sol: `~${P} \\cdot ${(100 + u) / 100} \\cdot ${(100 - d) / 100} = ${+((P * net) / 100).toFixed(2)}~.` };
});
mc('rt_work', 'rt', 2, r => {
  const [x, y] = r.p([[3, 6], [4, 12], [6, 12], [10, 15], [4, 6], [6, 9], [3, 5], [8, 12], [20, 30], [5, 20]]), A = fr(x * y, x + y);
  return { v: { x, y }, q: `Maya can paint a fence alone in ${x} hours. Leo can paint the same fence alone in ${y} hours. Working together at these rates, how many hours would they take?${A.a.includes('/') ? ' Express your answer as a common fraction.' : ''}`, unit: 'hours', ...A,
    hint: 'Add rates: what fraction of the fence does each paint in one hour?', sol: `In one hour they paint ~\\frac1{${x}} + \\frac1{${y}} = ${fr(x + y, x * y).t}~ of the fence, so they need ~${A.t}~ hours.` };
});
mc('rt_avg', 'rt', 2, r => {
  const [x, y] = r.p([[30, 60], [40, 60], [20, 30], [12, 24], [10, 15], [30, 45], [24, 40], [6, 12]]), a = (2 * x * y) / (x + y);
  return { v: { x, y }, q: `A cyclist rides up a road at ${x} miles per hour and returns along the same road at ${y} miles per hour. What is the average speed for the round trip, in miles per hour?`, unit: 'mi/h', a: `${a}`,
    hint: 'More time is spent at the slower speed. Pick a convenient distance and find total distance over total time.',
    sol: `Let the road be ${lcm(x, y)} miles. The times are ${lcm(x, y) / x} and ${lcm(x, y) / y} hours, so the average is ~\\frac{${2 * lcm(x, y)}}{${lcm(x, y) / x + lcm(x, y) / y}} = ${a}~.` };
});
mc('rt_mix', 'rt', 3, r => {
  const [p, q] = r.p([[30, 20], [40, 25], [50, 20], [60, 40], [45, 30], [25, 10], [80, 50]]), k = r.i(2, 8), V = (q / gcd(p, q)) * k, a = (V * p) / q - V;
  return { v: { p, q, V }, q: `How many liters of water must be added to ${V} liters of a ${p}% juice drink to make a ${q}% juice drink?`, unit: 'liters', a: `${a}`,
    hint: 'The amount of pure juice does not change.', sol: `The juice is ~${V} \\cdot ${p / 100} = ${+((V * p) / 100).toFixed(4)}~ liters. At ${q}% that fills ~${+((V * p) / 100).toFixed(4)} \\div ${q / 100} = ${V + a}~ liters, so add **${a}**.` };
});
mc('rt_clock', 'rt', 3, r => {
  const h = r.i(1, 11), m = r.i(1, 5) * 10, d0 = Math.abs(30 * h - 5.5 * m), a = Math.min(d0, 360 - d0);
  return { v: { h, m }, q: `What is the measure, in degrees, of the smaller angle between the hour and minute hands of a clock at ${h}:${m}?`, unit: 'degrees', a: `${a}`,
    hint: 'The hour hand moves too: half a degree every minute.', sol: `The hour hand is at ~30 \\cdot ${h} + \\frac{${m}}{2} = ${30 * h + m / 2}~ degrees and the minute hand at ~6 \\cdot ${m} = ${6 * m}~. They are ${d0} degrees apart${d0 > 180 ? `, so the smaller angle is ${a}` : ''}.` };
});
mc('rt_pipe', 'rt', 3, r => {
  const [x, y, z] = r.p([[4, 6, 12], [3, 6, 4], [6, 12, 8], [5, 10, 20], [4, 12, 6], [6, 10, 15], [8, 12, 6]]), A = fr(x * y * z, y * z + x * z - x * y);
  return { v: { x, y, z }, q: `One pipe fills an empty tank in ${x} hours and a second fills it in ${y} hours. A drain empties the full tank in ${z} hours. With both pipes and the drain open, how many hours does it take to fill the empty tank?${A.a.includes('/') ? ' Express your answer as a common fraction.' : ''}`, unit: 'hours', ...A,
    hint: 'Add the two filling rates and subtract the draining rate.', sol: `Each hour the tank gains ~\\frac1{${x}} + \\frac1{${y}} - \\frac1{${z}} = ${fr(y * z + x * z - x * y, x * y * z).t}~ of its volume, so it fills in ~${A.t}~ hours.` };
});
