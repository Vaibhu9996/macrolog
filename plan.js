/* MacroLog target maths.
   Turns facts a person knows (sex, age, height, weight, activity, goal) into daily calories, protein,
   carbs, fats and fiber. No page code here, so it can be tested on its own (test/plan.test.mjs).
   Loaded before app.js; everything hangs off MacroPlan.

   Where the numbers come from
   - Resting burn: Mifflin-St Jeor equation. Best of the common formulas in Frankenfield 2003, though still
     more than 10% off for about 1 in 5 people. https://pubmed.ncbi.nlm.nih.gov/12963943/
   - Activity multipliers 1.2 to 1.725: the usual app convention. A little below the FAO/WHO/UNU lifestyle bands
     (1.40-1.69 light, 1.70-1.99 active, 2.0+ vigorous), because people tend to overrate their activity.
     https://www.fao.org/4/Y5686e/y5686e07.htm
   - Protein: 0.83 g/kg is the Indian RDA (ICMR-NIN 2020, https://www.nin.res.in/rdabook/brief_note.pdf).
     Active people do better on 1.4-2.0 g/kg (ISSN, https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153).
     Muscle gain levels off near 1.6 g/kg (Morton 2018, https://pmc.ncbi.nlm.nih.gov/articles/PMC5867436/).
     At least 1.2 g/kg while losing weight, counting body weight only up to BMI 30
     (Weijs, https://pure.amsterdamumc.nl/ws/files/142148308/Protein-requirement-in-obesity.pdf).
     1.0-1.2 g/kg from age 65 (PROT-AGE, https://www.pubmed.gov/23867520/).
   - Calorie floor when losing: 1,200-1,500 a day for women and 1,500-1,800 for men
     (AHA/ACC/TOS obesity guideline, https://pmc.ncbi.nlm.nih.gov/articles/PMC5819889/table/T4). We use the low end.
   - Speed of loss: at most 1% of body weight a week (Helms 2014, https://pmc.ncbi.nlm.nih.gov/articles/PMC4033492/).
   - Fat 20-35%, protein up to 35% of calories, carbs at least 130 g a day (US National Academies DRI,
     https://www.nationalacademies.org/news/2002/09/report-offers-new-eating-and-physical-activity-targets-to-reduce-chronic-disease-risk).
     Fiber 14 g per 1,000 kcal is the same body's adequate intake. */
(function (root) {
  'use strict';
  const KCAL_PER_KG = 7700;
  const ACTIVITY = { sedentary: 1.2, light: 1.375, moderate: 1.55, very: 1.725 };
  const PACES = ['gentle', 'moderate', 'faster'];
  const LOSE_PACE = { gentle: 275, moderate: 550, faster: 825 };  // kcal a day under burn: ~0.25 / 0.5 / 0.75 kg a week
  const GAIN_PACE = { gentle: 150, moderate: 300, faster: 450 };  // kcal a day over burn
  const PROTEIN_PER_KG = {
    lose:     { sedentary: 1.2, light: 1.4, moderate: 1.6, very: 1.8 },
    maintain: { sedentary: 1.0, light: 1.2, moderate: 1.4, very: 1.6 },
    gain:     { sedentary: 1.6, light: 1.6, moderate: 1.6, very: 1.8 },
  };
  const FLOOR = { female: 1200, male: 1500, other: 1350 };        // "other" sits midway, like the burn formula
  const LIMITS = { age: [18, 100], height: [120, 230], weight: [30, 300] };
  const PROTEIN_MAX_SHARE = 0.35, OWN_MIN = 0.8, OWN_MAX = 2.4;

  const to = (n, step) => Math.round(n / step) * step;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const bmi = (weight, height) => weight / Math.pow(height / 100, 2);

  /** Problems with what was typed, by field. Empty object = good to go. */
  function check(s) {
    const e = {}, bad = (k) => !(+s[k] >= LIMITS[k][0] && +s[k] <= LIMITS[k][1]);
    if (!FLOOR[s.sex]) e.sex = 'Pick one. "Rather not say" works too.';
    if (!+s.age) e.age = 'Add your age.';
    else if (+s.age < LIMITS.age[0]) e.age = 'MacroLog is for adults, 18 and over.';
    else if (bad('age')) e.age = 'Check your age.';
    if (!+s.height) e.height = 'Add your height.';
    else if (bad('height')) e.height = 'That height looks off. Check the number and the unit.';
    if (!+s.weight) e.weight = 'Add your weight.';
    else if (bad('weight')) e.weight = 'That weight looks off. Check the number and the unit.';
    if (!e.height && !e.weight) {
      const b = bmi(+s.weight, +s.height);
      if (b < 11 || b > 80) e.weight = 'Height and weight don\'t fit together. Check both.';
    }
    if (!ACTIVITY[s.activity]) e.activity = 'Pick the closest one.';
    if (!PROTEIN_PER_KG[s.goal]) e.goal = 'Pick a goal.';
    return e;
  }

  /** Share out calories once calories and protein are known: fats about 27%, carbs take the rest.
      On small targets fats give way (down to 20%) to keep carbs at 130 g. */
  function split(calories, protein) {
    const left = calories - protein * 4;
    let fats = calories * 0.27 / 9;
    if ((left - fats * 9) / 4 < 130) fats = clamp((left - 130 * 4) / 9, calories * 0.20 / 9, fats);
    fats = Math.max(0, Math.min(Math.round(fats), Math.floor(left / 9)));
    return { fats, carbs: Math.max(0, Math.round((left - fats * 9) / 4)), fiber: Math.min(40, Math.round(calories / 1000 * 14)) };
  }

  const proteinMax = (calories) => Math.floor(calories * PROTEIN_MAX_SHARE / 4 / 5) * 5;

  /** The whole plan. `s.proteinOwn` (g per kg) and `s.caloriesOwn` are the person's own choices, if they made any. */
  function plan(s) {
    const weight = +s.weight, height = +s.height, age = +s.age;
    const activity = ACTIVITY[s.activity] ? s.activity : 'light';
    const sexAdj = s.sex === 'female' ? -161 : s.sex === 'male' ? 5 : -78;
    const tdee = Math.round((10 * weight + 6.25 * height - 5 * age + sexAdj) * ACTIVITY[activity]);
    const floor = FLOOR[s.sex] || FLOOR.other;

    // Already light for their height: hold steady instead of building a deficit.
    const underweight = bmi(weight, height) < 18.5;
    const goal = s.goal === 'lose' && underweight ? 'maintain' : (PROTEIN_PER_KG[s.goal] ? s.goal : 'maintain');

    let shift = 0, slowed = false;
    if (goal === 'gain') shift = GAIN_PACE[s.pace] || GAIN_PACE.moderate;
    if (goal === 'lose') {
      const want = LOSE_PACE[s.pace] || LOSE_PACE.moderate, most = weight * 0.01 * KCAL_PER_KG / 7;
      slowed = want > most;
      shift = -Math.min(want, most);
    }
    const wanted = to(tdee + shift, 10);
    const suggestedCalories = Math.max(floor, wanted);
    const maxCalories = Math.max(to(tdee + 1000, 10), suggestedCalories);
    const calories = +s.caloriesOwn ? clamp(to(+s.caloriesOwn, 10), floor, maxCalories) : suggestedCalories;

    // Protein follows body weight, but weight above BMI 30 doesn't raise it.
    const refWeight = Math.min(weight, 30 * Math.pow(height / 100, 2));
    let perKg = PROTEIN_PER_KG[goal][activity];
    if (age >= 65) perKg = Math.max(perKg, 1.2);
    const fit = (g) => Math.min(to(g, 5), proteinMax(calories));
    const suggestedProtein = fit(perKg * refWeight);
    const own = +s.proteinOwn || 0;
    const protein = own ? fit(clamp(own * weight, OWN_MIN * refWeight, OWN_MAX * weight)) : suggestedProtein;

    const gap = tdee - calories;                                   // + = eating under burn
    return {
      calories, protein, ...split(calories, protein), tdee, goal, floor, maxCalories,
      suggestedCalories, suggestedProtein, perKg, ownProtein: !!own,
      minProtein: Math.min(Math.ceil(OWN_MIN * refWeight / 5) * 5, proteinMax(calories)),
      maxProtein: Math.min(Math.floor(OWN_MAX * weight / 5) * 5, proteinMax(calories)),
      gap, weeklyKg: gap * 7 / KCAL_PER_KG,
      notes: {
        underweight: s.goal === 'lose' && underweight,
        atFloor: calories === floor && wanted < floor,             // held at the minimum
        noDeficit: goal === 'lose' && gap < 50,                    // burn is so close to the minimum that there's no room to cut
        slowed,
        weightCapped: refWeight < weight,
      },
    };
  }

  /** Speeds worth offering, each with what it really gives. Steady is always there when there's room to cut or
      add; the others only when they change the day by 100 kcal or more. */
  function paces(s) {
    const at = (pace) => { const p = plan({ ...s, pace, caloriesOwn: null }); return { pace, calories: p.calories, weeklyKg: Math.abs(p.weeklyKg), p }; };
    const steady = at('moderate');
    if (steady.p.goal === 'maintain' || steady.p.notes.noDeficit) return [];
    return PACES.map(at)
      .filter((x) => x.pace === 'moderate' || Math.abs(x.calories - steady.calories) >= 100)
      .map(({ p, ...x }) => x);
  }

  /** What to start from when someone reopens their details. Older profiles stored a g/kg figure for everyone
      (1.6 unless they changed it): a changed one is their own choice and is kept, the untouched default isn't. */
  function fromProfile(p) {
    if (!p) return {};
    const { proteinPerKg, ...rest } = p;
    if (rest.proteinOwn == null && +proteinPerKg && +proteinPerKg !== 1.6) rest.proteinOwn = +proteinPerKg;
    return rest;
  }

  root.MacroPlan = { plan, paces, split, check, fromProfile, proteinMax, LIMITS, FLOOR, KCAL_PER_KG };
})(globalThis);
