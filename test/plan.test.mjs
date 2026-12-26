// Target maths: what a new person gets from the facts they typed in setup.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../plan.js';
const { plan, paces, split, check, fromProfile } = globalThis.MacroPlan;

const asha = { sex: 'female', age: 29, height: 160, weight: 62, activity: 'light', goal: 'lose', pace: 'moderate' };
const ravi = { sex: 'male', age: 35, height: 175, weight: 78, activity: 'moderate', goal: 'maintain', pace: 'moderate' };
const kcal = (p) => p.protein * 4 + p.carbs * 4 + p.fats * 9;

test('burn follows Mifflin-St Jeor times activity', () => {
  // 10*62 + 6.25*160 - 5*29 - 161 = 1314, x 1.375
  assert.equal(plan(asha).tdee, 1807);
  // 10*78 + 6.25*175 - 5*35 + 5 = 1703.75, x 1.55
  assert.equal(plan(ravi).tdee, 2641);
  const mid = plan({ ...asha, sex: 'other' }).tdee;
  assert.ok(mid > plan(asha).tdee && mid < plan({ ...asha, sex: 'male' }).tdee);
});

test('protein is worked out, never asked for, and rises with activity and goal', () => {
  assert.equal(plan(asha).protein, 85);                                   // 1.4 g/kg x 62 kg
  assert.equal(plan({ ...asha, activity: 'sedentary' }).protein, 75);     // 1.2
  assert.equal(plan(ravi).protein, 110);                                  // 1.4
  assert.equal(plan({ ...ravi, goal: 'gain' }).protein, 125);             // 1.6
  assert.equal(plan({ ...ravi, goal: 'gain', activity: 'very' }).protein, 140); // 1.8
});

test('from 65, protein is at least 1.2 g/kg', () => {
  const s = { ...ravi, activity: 'sedentary', weight: 70 };
  assert.equal(plan({ ...s, age: 64 }).protein, 70);
  assert.equal(plan({ ...s, age: 65 }).protein, 85);
});

test('at higher weights protein counts weight only up to BMI 30', () => {
  const p = plan({ ...ravi, weight: 140, goal: 'lose' });
  assert.equal(p.protein, 145);                                           // 1.6 x 91.9 kg, not 224 g
  assert.equal(p.notes.weightCapped, true);
  assert.equal(plan(ravi).notes.weightCapped, false);
});

test('never goes under the calorie floor, and says so', () => {
  const small = { sex: 'female', age: 45, height: 152, weight: 52, activity: 'sedentary', goal: 'lose', pace: 'faster' };
  const p = plan(small);
  assert.equal(p.calories, 1200);
  assert.equal(p.notes.atFloor, true);
  assert.equal(plan({ ...small, sex: 'male' }).calories, 1500);
});

test('when burn is about the floor, it does not promise weight loss', () => {
  const s = { sex: 'female', age: 72, height: 150, weight: 48, activity: 'sedentary', goal: 'lose', pace: 'moderate' };
  const p = plan(s);
  assert.equal(p.calories, 1200);
  assert.equal(p.notes.noDeficit, true);
  assert.deepEqual(paces(s), []);
});

test('no calorie cut for someone already light for their height', () => {
  const p = plan({ ...asha, weight: 45 });                                // BMI 17.6
  assert.equal(p.goal, 'maintain');
  assert.equal(p.notes.underweight, true);
  assert.ok(p.calories >= p.tdee - 5);
  assert.deepEqual(paces({ ...asha, weight: 45 }), []);
  assert.equal(plan({ ...asha, weight: 45, goal: 'gain' }).goal, 'gain');
});

test('weight loss is held to 1% of body weight a week', () => {
  const s = { sex: 'male', age: 25, height: 170, weight: 60, activity: 'very', goal: 'lose', pace: 'faster' };
  const p = plan(s);
  assert.equal(p.notes.slowed, true);
  assert.ok(p.weeklyKg <= 0.61, String(p.weeklyKg));
});

test('only speeds that change the plan are offered, with their real rate', () => {
  assert.deepEqual(paces(ravi), []);
  const all = paces({ ...ravi, goal: 'lose' });
  assert.deepEqual(all.map((x) => x.pace), ['gentle', 'moderate', 'faster']);
  assert.ok(Math.abs(all[1].weeklyKg - 0.5) < 0.01);
  const tight = paces({ sex: 'female', age: 45, height: 155, weight: 55, activity: 'light', goal: 'lose' });
  assert.ok(tight.length < 3);
  assert.ok(tight.some((x) => x.pace === 'moderate'));
  for (const x of tight) if (x.pace !== 'moderate') assert.ok(Math.abs(x.calories - tight.find((y) => y.pace === 'moderate').calories) >= 100);
});

test('building muscle adds a small surplus', () => {
  const p = plan({ ...ravi, goal: 'gain' });
  assert.ok(p.calories - p.tdee >= 290 && p.calories - p.tdee <= 310);
  assert.ok(p.weeklyKg < 0);
});

test('own choices win, inside safe limits', () => {
  assert.equal(plan({ ...asha, proteinOwn: 2 }).protein, 110);            // 124 g would pass 35% of 1,260 kcal
  assert.equal(plan({ ...ravi, proteinOwn: 2 }).protein, 155);
  assert.equal(plan({ ...ravi, proteinOwn: 9 }).protein, 185);            // held at 2.4 g/kg
  assert.equal(plan({ ...asha, caloriesOwn: 700 }).calories, 1200);
  assert.equal(plan({ ...asha, caloriesOwn: 99999 }).calories, 2810);
  const g = plan({ ...ravi, proteinOwn: +(130 / 78).toFixed(4) });
  const heavy = plan({ ...ravi, weight: 200 });
  assert.ok(heavy.minProtein <= heavy.suggestedProtein && heavy.maxProtein >= heavy.suggestedProtein);
  assert.equal(g.protein, 130, 'a number set with the stepper comes back the same');
});

test('older profiles: a changed protein setting is kept, the old default is not', () => {
  assert.equal(fromProfile({ ...ravi, proteinPerKg: 2 }).proteinOwn, 2);
  assert.equal(fromProfile({ ...ravi, proteinPerKg: 1.6 }).proteinOwn, undefined);
  assert.equal(fromProfile({ ...ravi, proteinOwn: 1.8, proteinPerKg: 2 }).proteinOwn, 1.8);
  assert.deepEqual(fromProfile(null), {});
});

test('bad input is caught field by field', () => {
  assert.deepEqual(check(asha), {});
  assert.deepEqual(Object.keys(check({})).sort(), ['activity', 'age', 'goal', 'height', 'sex', 'weight']);
  assert.match(check({ ...asha, age: 16 }).age, /18/);
  assert.ok(check({ ...asha, height: 5.8 }).height);                      // feet typed as cm
  assert.ok(check({ ...asha, weight: 'abc' }).weight);
  assert.ok(check({ ...asha, weight: 290, height: 125 }).weight);
  assert.ok(check({ ...asha, age: NaN }).age);
});

test('every allowed person gets a sane plan', () => {
  let n = 0;
  for (const sex of ['female', 'male', 'other']) for (const goal of ['lose', 'maintain', 'gain'])
  for (const activity of ['sedentary', 'light', 'moderate', 'very']) for (const pace of ['gentle', 'moderate', 'faster'])
  for (const age of [18, 40, 65, 100]) for (const height of [120, 145, 160, 180, 230]) for (const weight of [30, 45, 60, 90, 150, 300]) {
    const s = { sex, goal, activity, pace, age, height, weight };
    if (Object.keys(check(s)).length) continue;
    n++;
    const p = plan(s), at = JSON.stringify(s) + JSON.stringify(p);
    for (const k of ['calories', 'protein', 'carbs', 'fats', 'fiber', 'tdee']) assert.ok(Number.isFinite(p[k]) && p[k] > 0, at);
    assert.ok(p.calories >= p.floor, at);
    assert.ok(Math.abs(kcal(p) - p.calories) <= 6, 'macros add up: ' + at);
    assert.ok(p.protein * 4 <= p.calories * 0.35 + 0.01, at);
    assert.ok(p.fats * 9 >= p.calories * 0.19 && p.fats * 9 <= p.calories * 0.3, at);
    assert.ok(p.carbs >= 125, at);
    if (goal === 'lose') assert.ok(p.weeklyKg <= weight * 0.0101, at);
  }
  assert.ok(n > 5000, String(n));
});

test('split keeps macros matched to calories, even for odd manual numbers', () => {
  const a = split(1800, 120);
  assert.ok(Math.abs(120 * 4 + a.carbs * 4 + a.fats * 9 - 1800) <= 4);
  const b = split(800, 250);                                              // more protein than calories allow
  assert.equal(b.fats, 0); assert.equal(b.carbs, 0);
});
