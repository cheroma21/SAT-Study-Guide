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
nt_factors:v=>divs(v.n).length,
nt_gcdlcm:v=>{for(let n=1;;n++)if(gcd(n,v.A)===v.g&&n*v.A/gcd(n,v.A)===v.L)return n},
nt_rem:v=>{for(let n=1;;n++)if(n%v.m===v.a&&n%v.n===v.b)return n},
nt_units:v=>{let x=1;for(let i=0;i<v.e;i++)x=x*v.a%10;return x},
nt_zeros:v=>{let x=1n;for(let i=2n;i<=BigInt(v.n);i++)x*=i;return x.toString().match(/0*$/)[0].length},
nt_base:v=>parseInt(v.s,v.b),
nt_sumdiv:v=>divs(v.n).reduce((a,b)=>a+b),
nt_frob:v=>{let b=0;for(let t=1;t<300;t++){let ok=0;for(let i=0;i*v.p<=t;i++)if((t-i*v.p)%v.q===0)ok=1;if(!ok)b=t}return b},
ct_rect:v=>{let c=0;for(let a=0;a<v.m;a++)for(let b=a+1;b<=v.m;b++)for(let d=0;d<v.n;d++)for(let e=d+1;e<=v.n;e++)if(b-a!==e-d)c++;return c},
rt_pipe:v=>root(t=>t/v.x+t/v.y-t/v.z-1,0,999),
nt_sqdiv:v=>{let c=0;for(let i=0;i<=v.e[0];i++)for(let j=0;j<=v.e[1];j++)for(let k=0;k<=v.e[2];k++){const s=Math.round(Math.sqrt(2**i*3**j*5**k));if(s*s===2**i*3**j*5**k)c++}return c},
ct_word:v=>new Set(perms([...v.w]).map(x=>x.join(''))).size,
ct_shake:v=>v.n>1&&[...Array(v.n).keys()].reduce((a,b)=>a+b)===+v._q.match(/are (\d+) hand/)[1]?v.n:NaN,
ct_comm:v=>subsets(v.s+v.e,m=>bits(m)===v.k&&bits(m&((1<<v.s)-1))===v.j),
ct_paths:v=>{const g=(x,y,s)=>{if(x>v.x||y>v.y)return 0;s=s||(x===v.px&&y===v.py);if(x===v.x&&y===v.y)return s?1:0;return g(x+1,y,s)+g(x,y+1,s)};return g(0,0,false)},
ct_incl:v=>{let c=0;for(let i=1;i<=v.N;i++)if(i%v.p===0||i%v.q===0)c++;return c},
ct_stars:v=>{const g=(n,k)=>{if(k===0)return n===0?1:0;let s=0;for(let i=1;i<=n;i++)s+=g(n-i,k-1);return s};return g(v.n,v.k)},
ct_apart:v=>perms([...Array(v.n).keys()]).filter(p=>Math.abs(p.indexOf(0)-p.indexOf(1))>1).length,
pr_dice:v=>{let c=0;for(let a=1;a<7;a++)for(let b=1;b<7;b++)if(a+b===v.s)c++;return c/36},
pr_marb:v=>v.x/(v.x+v.y)*(v.x-1)/(v.x+v.y-1)+v.y/(v.x+v.y)*(v.y-1)/(v.x+v.y-1),
pr_coin:v=>subsets(v.n,m=>bits(m)>=v.k)/2**v.n,
pr_max:v=>{let c=0;for(let a=1;a<7;a++)for(let b=1;b<7;b++)for(let d=1;d<7;d++)if(Math.max(a,b,d)===v.k)c++;return c/216},
pr_geo:v=>{let s=0,N=20000,t=v.n/v.d;for(let i=0;i<N;i++)s+=Math.max(0,t-(i+.5)/N);const e=s/N;return Math.round(e*1e6)/1e6},
pr_spin:v=>{let c=0;for(let i=1;i<=v.n;i++)if(i%v.k)c++;return c/v.n},
al_shop:v=>{const D=v.a*v.d-v.b*v.c;return(v.a*v.Y-v.c*v.X)/D},
al_op:v=>{const f=(a,b)=>v.k*a-b;return f(f(v.x,v.y),v.z)},
al_sumsq:v=>{for(let x=1;x<v.s;x++)if(x*(v.s-x)===v.p)return x*x+(v.s-x)**2},
al_recip:v=>{const d=Math.sqrt(v.b**2-4*v.c);return 2/(v.b+d)+2/(v.b-d)},
al_consec:v=>{for(let a=-50;;a++){let s=0;for(let i=0;i<v.n;i++)s+=a+i;if(s===v.S)return a+v.n-1}},
al_cube:v=>{const x=(v.k+Math.sqrt(v.k**2-4))/2;return x**3+x**-3},
al_sfft:v=>{let c=0;for(let x=1;x<=v.k;x++)for(let y=1;y<=v.k;y++)if(x*y+v.p*x+v.q*y===v.k)c++;return c},
ge_right:v=>v.a*Math.sqrt(v.c**2-v.a**2)/2,
ge_poly:v=>{for(let n=3;;n++)if(near((n-2)*180/n,v.ang)){let c=0;for(let i=0;i<n;i++)for(let j=i+2;j<n;j++)if(!(i===0&&j===n-1))c++;return c}},
ge_heron:v=>{const C=Math.acos((v.a**2+v.b**2-v.c**2)/(2*v.a*v.b));return v.a*v.b*Math.sin(C)/2},
ge_simil:v=>v.A*(v.q/v.p)**2,
ge_sector:v=>.5*v.R0**2*(v.d*Math.PI/180),
ge_shoe:v=>{const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),[p,q,w]=v.P,a=d(p,q),b=d(q,w),c=d(p,w);return a*b*Math.sin(Math.acos((a*a+b*b-c*c)/(2*a*b)))/2},
ge_inrad:v=>{const t=(a,b,c)=>Math.tan(Math.acos((a*a+b*b-c*c)/(2*a*b))/2);return(v.a+v.b-v.c)/2*t(v.a,v.b,v.c)},
ge_faces:v=>{for(let x=1;x<60;x++)if(v.A%x===0&&v.C%x===0&&(v.A/x)*(v.C/x)===v.B)return x*v.A/x*v.C/x},
ge_diag:v=>Math.hypot(...Array(3).fill(Math.sqrt(v.S/6))),
sq_nth:v=>v.x+(v.y-v.x)/(v.j-v.i)*(v.n-v.i),
st_mean:v=>{for(let x=0;;x++)if((v.n*v.m+x)/(v.n+1)===v.k)return x},
sq_sum:v=>{let s=0;for(let x=v.a;x<=v.l;x+=v.d)s+=x;return s},
st_medrange:v=>{let best=0;const m=v.m,M=v.mode,H=M+4;for(let a=1;a<=m;a++)for(let b=a;b<=m;b++)for(let d=m;d<=H;d++)for(let e=d;e<=H;e++){const L=[a,b,m,d,e],c={};L.forEach(x=>c[x]=(c[x]||0)+1);const mx=Math.max(...Object.values(c)),k=Object.keys(c).filter(x=>c[x]===mx);if(k.length===1&&+k[0]===M&&mx>1)best=Math.max(best,a+b+m+d+e)}return best},
sq_geo:v=>{let s=0,t=v.a;for(let i=0;i<500;i++){s+=t;t*=v.n/v.d}return s},
sq_tele:v=>{let s=0;for(let i=v.k;i<=v.n;i++)s+=1/(i*(i+1));return s},
rt_ratio:v=>{for(let c=1;;c++){const d=c+v.D;if(c*v.q===d*v.p)return c+d}},
rt_pct:v=>{let p=v.P;p+=p*v.u/100;p-=p*v.d/100;return p},
rt_work:v=>root(t=>t/v.x+t/v.y-1,0,99),
rt_avg:v=>240/(120/v.x+120/v.y),
rt_mix:v=>root(w=>w-0-(v.V*v.p/v.q-v.V),0,9999)&&root(w=>v.q/100-v.V*v.p/100/(v.V+w),0,9999),
rt_clock:v=>{const t=v.h*60+v.m;let a=Math.abs(t*.5-t*6)%360;return Math.min(a,360-a)},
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
    const runs = /ct_word|ct_apart|ct_comm/.test(g.id) ? 25 : 120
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
  it('asks MathCounts answers for lowest terms and lets SAT answers be decimals', () => {
    const mc = decodeExercise({ id: 'a', skill: 's', prompt: [], answer: { kind: 'numeric', value: '3/4', form: 'reducedFraction' } })
    expect(grade(mc, { kind: 'text', text: '6/8' }).status).not.toBe('correct')
    const made = decodeExercise({ ...problemJSON('s_trig', 5n), id: 'b', skill: 's' })
    const [n, d] = made.answer.value.split('/').map(Number), v = n / d
    const typed = (v < 1 ? Math.trunc(v * 1e4) / 1e4 : Math.trunc(v * 1e3) / 1e3).toString()
    expect(grade(made, { kind: 'text', text: typed }).status, `${typed} for ${made.answer.value}`).toBe('correct')
  })
})

const ROOT = join(__dirname, '../../../resources/editions')
for (const [edition, id] of [['mathcounts', 'mathcounts'], ['sat', 'sat']]) describe(`${edition} course`, () => {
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
