// @ts-nocheck
// Solves every generated problem again by brute force (never with the generator's own formula) and checks that the app's
// grader accepts that answer. Then validates the bundled courses and plays every exam round from start to finish.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ContentValidator, katexError, mathSpans } from '@engine/content'
import { grade, instantiateTemplate } from '@engine/grading'
import { ExamBuilder, examExercises, gradeExam } from '@engine/study'
import { decodeExamRun, decodeExercise, decodePack, decodeProgress, decodeSkill, encodeExamRun, encodePack } from '@shared/schema'
import { gcd, rng } from './core'
import { GENERATORS, problemJSON } from './index'

const near=(a,b)=>Math.abs(a-b)<1e-6*Math.max(1,Math.abs(b));
const divs=n=>{let o=[];for(let d=1;d<=n;d++)if(n%d===0)o.push(d);return o};
const subsets=(n,f)=>{let c=0;for(let m=0;m<1<<n;m++)if(f(m))c++;return c};
const bits=m=>{let c=0;while(m){c+=m&1;m>>=1}return c};
const perms=(a)=>a.length<2?[a]:a.flatMap((x,i)=>perms([...a.slice(0,i),...a.slice(i+1)]).map(p=>[x,...p]));
const root=(f,lo,hi)=>{for(let i=0;i<200;i++){const m=(lo+hi)/2;f(m)>0===f(hi)>0?hi=m:lo=m}return(lo+hi)/2};
const S={
s_lin:v=>{for(let x=-50;x<50;x++)if(v.a*(x-v.b)===v.c*x+v.d)return x},
s_sys:v=>{for(let x=-20;x<20;x++)for(let y=-20;y<20;y++)if(v.a*x+v.b*y===v.p&&v.c*x+v.d*y===v.q)return x+y},
s_ineq:v=>{let g=0;while(v.f+v.p*(g+1)<=v.B)g++;return g},
s_nosol:v=>{const k=v.a*(v.b*v.k)/v.b;return v.d*v.b!==v.c*v.b*v.k?k:NaN},
s_inf:v=>v.m*(v.a*1+v.b),
s_feval:v=>v.a*v.x**2+v.b*v.x+v.c,
s_quad:v=>(-v.b+Math.sqrt(v.b**2-4*v.c))/2,
s_vert:v=>{let m=1e9;for(let x=-20;x<=20;x++)m=Math.min(m,v.a*x*x+v.b*x+v.c);return m},
s_disc:v=>root(c=>4*v.a*c-v.b**2,0,9999),
s_tan:v=>{let m=1e9;for(let x=-40;x<=40;x+=.5)m=Math.min(m,x*x+v.b*x+v.c-v.m*x);return m},
s_pct:v=>v.x*100/v.p,s_unit:v=>v.mph*5280/3600,
s_table:v=>v.g[1][0]/(v.g[1][0]+v.g[1][1]),
s_fit:v=>Math.abs(v.y-(v.m*v.x+v.b)),
s_pctrev:v=>{for(let p=1;;p++)if(near(p*(1+v.u/100),v.n))return p},
s_cyl:v=>Math.sqrt(v.V/v.h),s_circ:v=>Math.sqrt(v.c+(v.D/2)**2+(v.E/2)**2),
s_trig:v=>Math.tan(Math.asin(v.a/v.c)),
s_cof:v=>{for(let x=1;x<90;x++)if(near(Math.sin((v.a*x+v.b)*Math.PI/180),Math.cos((v.c*x+v.d)*Math.PI/180)))return x},
s_arc:v=>v.d/360*v.C0,s_rad2:v=>v.n*Math.PI/v.d*180/Math.PI,
s_scale:v=>v.f==='volume'?(Math.cbrt(v.A)*v.k)**3:(Math.sqrt(v.A)*v.k)**2};
// multiple choice: test each choice numerically, exactly one may hold
const num=(t,env)=>{let s=t.replace(/~/g,'').replace(/\\frac\{x\^\{(\d)\}\}\{x\^\{(\d)\}\}/,'(x**($1-$2))').replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g,'(($1)/($2))').replace(/\\sqrt\[(\d)\]\{x\^\{(\d)\}\}/g,'(x**($2/$1))').replace(/\\sqrt\{(\d+)\}/g,'*Math.sqrt($1)').replace(/\^\{([^}]+)\}/g,'**($1)').replace(/\^/g,'**').replace(/(\d)([a-z(])/g,'$1*$2').replace(/\)\(/g,')*(').replace(/^\*/,'');return Function(...Object.keys(env),'return '+s)(...Object.values(env))};
const M={
s_line:(v,c)=>[v.x1,v.x2].every((x,i)=>near(num(c.replace('y = ','').replace(/-x/,'-1*x'),{x}),[v.y1,v.y2][i])),
s_perp:(v,c)=>near(num(c,{})*(v.s*v.p/v.q),-1),
s_exp:(v,c)=>[0,v.n,2*v.n].every((t,i)=>near(num(c.replace(/P\(t\) = /,''),{t}),v.P*v.k**i)),
s_rad:(v,c)=>near(num(c,{x:7}),7**(v.m/v.n)),
s_factor:(v,c)=>near(num(c,{x:2.7}),v.a**2*2.7**2-v.b**2),
s_rat:(v,c)=>near(num(c,{x:1.3}),v.a/(1.3+v.p)+v.b/(1.3+v.q)),
s_growth:(v,c)=>near(num(c,{n:1000}),1000*(1+(v.up?1:-1)*v.p/100)),
s_3060:(v,c)=>near(num(c,{}),v.s/Math.tan(Math.PI/6))};

const num32 = (s) => Number(BigInt.asUintN(32, s ^ (s >> 32n)))
const right = (e) => (e.answer.kind === 'choice' ? { kind: 'choice', ids: e.answer.options.filter((o) => o.correct).map((o) => o.id) } : { kind: 'text', text: e.answer.value })
const texErrors = (md) => mathSpans(md).map((m) => katexError(typeof m === 'string' ? m : m.tex, !!m.display)).filter(Boolean)

describe('generators', () => {
  for (const g of Object.values(GENERATORS)) it(g.id, () => {
    const runs = 120
    for (let i = 1; i <= runs; i++) {
      const seed = BigInt(i) * 0x9e3779b97f4a7c15n & 0xffffffffffffffffn
      const raw = g.fn(rng(num32(seed))), e = decodeExercise({ ...problemJSON(g.id, seed), id: 'x', skill: 's' })
      const all = JSON.stringify(e)
      expect(/undefined|NaN|\+ -|- -/.test(all.replace(/- -\d+\)/g, '')), all).toBe(false)
      for (const b of [...e.prompt, ...e.solution]) if (b.type === 'text') expect(texErrors(b.md), b.md).toEqual([])
      expect(grade(e, right(e)).status, `${raw.q} ${raw.a}`).toBe('correct')
      if (e.answer.kind === 'choice') {
        expect(new Set(e.answer.options.map((o) => o.md)).size).toBe(4)
        if (M[g.id]) expect(raw.ch.map((c) => M[g.id](raw.v, c)), raw.q).toEqual([true, false, false, false])
      } else {
        const value = S[g.id]({ ...raw.v, _q: raw.q })
        const typed = Function('return ' + raw.a.replace(/sqrt/g, 'Math.sqrt').replace(/pi/g, '*Math.PI').replace(/\*\*/g, '*').replace(/^\*/, ''))()
        expect(near(value, typed), `${raw.q} key ${raw.a}, solver ${value}`).toBe(true)
        expect(grade(e, { kind: 'text', text: String(typed + 1) }).status).not.toBe('correct')
      }
    }
  })
  it('accepts decimal answers, rounded or cut off', () => {
    const made = decodeExercise({ ...problemJSON('s_trig', 5n), id: 'b', skill: 's' })
    const [n, d] = made.answer.value.split('/').map(Number), v = n / d
    const typed = (v < 1 ? Math.trunc(v * 1e4) / 1e4 : Math.trunc(v * 1e3) / 1e3).toString()
    expect(grade(made, { kind: 'text', text: typed }).status, `${typed} for ${made.answer.value}`).toBe('correct')
  })
})

const ROOT = join(__dirname, '../../../resources/editions')
for (const [edition, id] of [['sat', 'sat']]) describe(`${edition} course`, () => {
  const dir = join(ROOT, edition, id)
  const pack = decodePack(JSON.parse(readFileSync(join(dir, 'pack.json'), 'utf8')))
  const skills = readdirSync(join(dir, 'skills')).map((f) => decodeSkill(JSON.parse(readFileSync(join(dir, 'skills', f), 'utf8'))))
  it('has a skill file for every skill and keeps its rounds when saved', () => {
    expect(skills.map((s) => s.id).sort()).toEqual(pack.skills.map((s) => s.id).sort())
    expect(decodePack(encodePack(pack))).toEqual(pack)
  })
  for (const s of skills) it(`${s.id} passes the content checks`, () => {
    // a generator template is a stub until its seed is drawn, so its placeholder key is checked in the generator tests above
    const issues = ContentValidator.withMath().checkSkill({ ...s, templates: [] }, pack)
    expect(issues.filter((x) => x.severity !== 'info' && !x.path.endsWith(':exercises') && x.path !== 'exercises').map((x) => `${x.severity} ${x.path}: ${x.message}`)).toEqual([])
    expect(s.lesson.filter((b) => b.type === 'unknown')).toEqual([])
    for (const e of s.exercises) expect(grade(e, right(e)).status, e.id).toBe('correct')
    for (const t of s.templates) expect(instantiateTemplate(t, 12345n), t.id).toBeTruthy()
  })
  for (const round of pack.blueprint.rounds) it(`plays the ${round.id} round`, () => {
    for (const perfect of [true, false]) {
      let run = ExamBuilder.build(pack, skills, decodeProgress({}), { roundId: round.id, seed: 77n, now: new Date('2026-12-24T12:00:00Z') }).run
      expect(decodeExamRun(JSON.parse(JSON.stringify(encodeExamRun(run))))).toMatchObject({ round: round.title, segments: run.segments })
      const ex = examExercises(run, skills), answers = {}
      for (let k = 0; k < round.segments.length; k++) {
        const here = run.items.filter((x) => x.segment === k), want = round.segments[k].sections.reduce((a, x) => a + x.count, 0)
        expect(here.length, `${round.id} part ${k}`).toBe(want)
        expect(new Set(here.map((x) => x.exerciseID)).size).toBe(want)
        if (round.segments[k].harder) expect(here.every((x) => x.variant === (perfect ? 'harder' : 'base'))).toBe(true)
        if (perfect) for (const x of here) answers[x.exerciseID] = right(ex[x.exerciseID])
        if (k < round.segments.length - 1) run = ExamBuilder.nextSegment(run, ex, answers)
      }
      expect(ExamBuilder.nextSegment(run, ex, answers)).toBeUndefined()
      const g = gradeExam(ExamBuilder.settle(run), ex, answers, new Date()), total = round.segments.reduce((a, x) => a + x.sections.reduce((b, y) => b + y.count * y.pointsEach, 0), 0)
      expect(g.result.totalPoints).toBe(total)
      expect(g.result.scorePoints).toBe(perfect ? total : 0)
      expect(g.result.round).toBe(round.title)
    }
  })
})
