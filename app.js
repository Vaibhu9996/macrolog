"use strict";

/* ───────────────── data ───────────────── */
// Stand-in numbers until setup works out the person's own (see plan.js).
const DEFAULT_TARGETS = { calories:2000, protein:120, carbs:230, fats:65, fiber:30 };
const DEFAULT_MAINTENANCE = 2400;
const DEFAULT_WATER = 8;            // glasses of ~250 ml
const KCAL_PER_KG = MacroPlan.KCAL_PER_KG;   // approx energy stored in 1 kg of body fat
const GOAL_LABEL = { lose:"Lose weight", maintain:"Maintain", gain:"Build muscle" };

const MACROS = [
  { key:"protein", label:"Protein", unit:"g", color:"var(--protein)", ink:"var(--protein-ink)", raw:"#9BDB2A" },
  { key:"carbs",   label:"Carbs",   unit:"g", color:"var(--carbs)",   ink:"var(--carbs-ink)",   raw:"#46B1FF" },
  { key:"fats",    label:"Fats",    unit:"g", color:"var(--fats)",    ink:"var(--fats-ink)",    raw:"#FFAF38" },
  { key:"fiber",   label:"Fiber",   unit:"g", color:"var(--fiber)",   ink:"var(--fiber-ink)",   raw:"#A98BFF" },
];
const MACRO_BY = Object.fromEntries(MACROS.map(m=>[m.key,m]));

const MEALS = [
  { key:"breakfast", label:"Breakfast", color:"#FFC94D" },
  { key:"lunch",     label:"Lunch",     color:"#FF7A59" },
  { key:"snacks",    label:"Snacks",    color:"#2DD4BF" },
  { key:"dinner",    label:"Dinner",    color:"#7C6CF2" },
];
const MEAL_BY = Object.fromEntries(MEALS.map(m=>[m.key,m]));

// Food tags stay quiet so the macro colours carry the meaning.
const TAG_QUIET = {bg:"var(--field)", c:"var(--muted)"};
const TAG_STYLE = { protein:{bg:"var(--lime-soft)", c:"var(--lime-ink)"} };
const TAG_LABEL = { indian:"Indian", western:"Western", egg:"Egg", coffee:"Coffee", south:"S. Indian", chutney:"Chutney", hsc:"Harvest", maiz:"Maiz", protein:"Protein" };

/* values per 100g unless per:"piece". vegetarian / eggetarian */
const FOODS = [
  {name:"Roti / Chapati",per:"piece",cal:104,p:3,c:18,f:2.5,fib:2.7,tag:"indian"},
  {name:"Cooked Rice",per:100,cal:130,p:2.7,c:28,f:0.3,fib:0.4,tag:"indian"},
  {name:"Dal (cooked, tadka)",per:100,cal:116,p:6,c:16,f:3,fib:4,tag:"indian"},
  {name:"Paneer",per:100,cal:296,p:18,c:4,f:22,fib:0,tag:"indian"},
  {name:"Rajma (cooked)",per:100,cal:127,p:8.7,c:22,f:0.5,fib:7.4,tag:"indian"},
  {name:"Chana / Chickpeas (cooked)",per:100,cal:164,p:9,c:27,f:2.6,fib:8,tag:"indian"},
  {name:"Curd / Plain Yogurt",per:100,cal:61,p:3.5,c:4.7,f:3.3,fib:0,tag:"indian"},
  {name:"Idli",per:"piece",cal:58,p:2,c:12,f:0.4,fib:0.9,tag:"indian"},
  {name:"Dosa (plain)",per:"piece",cal:133,p:2.7,c:18,f:5,fib:1,tag:"indian"},
  {name:"Poha (cooked)",per:100,cal:130,p:2.5,c:27,f:1.8,fib:1.2,tag:"indian"},
  {name:"Mixed Veg Sabzi",per:100,cal:90,p:3,c:10,f:4.5,fib:4,tag:"indian"},
  {name:"Soya Chunks (cooked)",per:100,cal:173,p:18,c:8,f:0.5,fib:4,tag:"indian"},
  {name:"Tofu",per:100,cal:144,p:17,c:3,f:9,fib:1,tag:"indian"},
  {name:"Whole Egg (boiled)",per:"piece",cal:78,p:6.3,c:0.6,f:5.3,fib:0,tag:"egg"},
  {name:"Egg White",per:"piece",cal:17,p:3.6,c:0.2,f:0.1,fib:0,tag:"egg"},
  {name:"Egg Bhurji (2 eggs)",per:"piece",cal:220,p:14,c:4,f:16,fib:1,tag:"egg"},
  {name:"Rolled Oats (dry)",per:100,cal:389,p:17,c:66,f:7,fib:11,tag:"western"},
  {name:"Greek Yogurt (plain)",per:100,cal:59,p:10,c:3.6,f:0.4,fib:0,tag:"western"},
  {name:"Whey Protein (1 scoop)",per:"piece",cal:120,p:24,c:3,f:1.5,fib:0,tag:"western"},
  {name:"Peanut Butter",per:100,cal:588,p:25,c:20,f:50,fib:6,tag:"western"},
  {name:"Almonds",per:100,cal:579,p:21,c:22,f:50,fib:12.5,tag:"western"},
  {name:"Banana",per:"piece",cal:105,p:1.3,c:27,f:0.4,fib:3.1,tag:"western"},
  {name:"Apple",per:"piece",cal:95,p:0.5,c:25,f:0.3,fib:4.4,tag:"western"},
  {name:"Whole Wheat Bread",per:"piece",cal:80,p:4,c:14,f:1,fib:2,tag:"western"},
  {name:"Cheese Slice",per:"piece",cal:70,p:4,c:1,f:5.5,fib:0,tag:"western"},
  {name:"Milk (toned)",per:100,cal:50,p:3.2,c:4.7,f:2,fib:0,tag:"western"},
  {name:"Sweet Potato (boiled)",per:100,cal:86,p:1.6,c:20,f:0.1,fib:3,tag:"western"},
  {name:"Broccoli (cooked)",per:100,cal:35,p:2.4,c:7,f:0.4,fib:3.3,tag:"western"},
  {name:"Quinoa (cooked)",per:100,cal:120,p:4.4,c:21,f:1.9,fib:2.8,tag:"western"},
  {name:"Olive Oil",per:100,cal:884,p:0,c:0,f:100,fib:0,tag:"western"},
  {name:"Chia Seeds",per:100,cal:486,p:17,c:42,f:31,fib:34,tag:"western"},
  {name:"Chia Seeds (1 tbsp)",per:"piece",cal:58,p:2,c:5,f:3.7,fib:4.1,tag:"western"},
  {name:"Guava",per:"piece",cal:68,p:2.6,c:14,f:1,fib:5.4,tag:"indian"},
  {name:"Orange",per:"piece",cal:62,p:1.2,c:15,f:0.2,fib:3.1,tag:"western"},
  {name:"Papaya (cubed)",per:100,cal:43,p:0.5,c:11,f:0.3,fib:1.7,tag:"indian"},
  {name:"Pomegranate (1 cup)",per:"piece",cal:144,p:3,c:33,f:2,fib:7,tag:"indian"},
  {name:"Mango",per:"piece",cal:150,p:1.4,c:38,f:0.6,fib:4,tag:"indian"},
  {name:"Grapes (1 cup)",per:"piece",cal:104,p:1.1,c:27,f:0.2,fib:1.4,tag:"western"},
  {name:"Watermelon (cubed)",per:100,cal:30,p:0.6,c:8,f:0.2,fib:0.4,tag:"indian"},
  {name:"Blueberries (1 cup)",per:"piece",cal:84,p:1.1,c:21,f:0.5,fib:3.6,tag:"western"},
  {name:"Black Coffee (no sugar)",per:"piece",cal:2,p:0.3,c:0,f:0,fib:0,tag:"coffee"},
  {name:"Coffee w/ Milk & Sugar",per:"piece",cal:60,p:2,c:8,f:2,fib:0,tag:"coffee"},
  {name:"Cappuccino (regular)",per:"piece",cal:110,p:6,c:11,f:5,fib:0,tag:"coffee"},
  {name:"Latte (regular)",per:"piece",cal:135,p:8,c:13,f:6,fib:0,tag:"coffee"},
  {name:"Cold Coffee (cafe)",per:"piece",cal:200,p:6,c:30,f:6,fib:0,tag:"coffee"},
  {name:"Espresso (single)",per:"piece",cal:3,p:0.1,c:0.5,f:0,fib:0,tag:"coffee"},
  {name:"Filter Coffee (South Indian)",per:"piece",cal:80,p:2.5,c:10,f:3,fib:0,tag:"coffee"},
  {name:"Bulletproof Coffee",per:"piece",cal:230,p:1,c:1,f:25,fib:0,tag:"coffee"},
  {name:"Paneer Tikka (1 plate)",per:"piece",cal:320,p:20,c:12,f:22,fib:2,tag:"indian"},
  {name:"Broccoli Tikka (1 plate)",per:"piece",cal:180,p:8,c:16,f:10,fib:5,tag:"indian"},
  {name:"Mushroom Tikka (1 plate)",per:"piece",cal:160,p:9,c:12,f:9,fib:3,tag:"indian"},
  {name:"Soya Chaap Tikka (1 plate)",per:"piece",cal:340,p:22,c:18,f:18,fib:4,tag:"indian"},
  {name:"Tandoori Aloo (1 plate)",per:"piece",cal:240,p:5,c:34,f:9,fib:4,tag:"indian"},
  {name:"Dal Rice Combo (1 bowl)",per:"piece",cal:350,p:12,c:58,f:7,fib:6,tag:"indian"},
  {name:"Rajma Chawal (1 plate)",per:"piece",cal:420,p:15,c:72,f:8,fib:9,tag:"indian"},
  {name:"Chole Bhature (1 plate)",per:"piece",cal:650,p:16,c:80,f:30,fib:10,tag:"indian"},
  {name:"Veg Thali (restaurant)",per:"piece",cal:700,p:20,c:95,f:25,fib:12,tag:"indian"},
  {name:"Paneer Butter Masala (1 bowl)",per:"piece",cal:380,p:16,c:18,f:28,fib:3,tag:"indian"},
  {name:"Dal Makhani (1 bowl)",per:"piece",cal:330,p:12,c:30,f:18,fib:7,tag:"indian"},
  {name:"Veg Biryani (1 plate)",per:"piece",cal:450,p:10,c:70,f:14,fib:5,tag:"indian"},
  {name:"Masala Dosa (restaurant)",per:"piece",cal:290,p:6,c:42,f:11,fib:3,tag:"indian"},
  {name:"Pav Bhaji (1 plate)",per:"piece",cal:400,p:9,c:52,f:18,fib:7,tag:"indian"},
  {name:"Veg Hakka Noodles (1 plate)",per:"piece",cal:480,p:12,c:68,f:18,fib:5,tag:"western"},
  {name:"Veg Fried Rice (1 plate)",per:"piece",cal:440,p:9,c:70,f:14,fib:4,tag:"western"},
  {name:"Margherita Pizza (1 slice)",per:"piece",cal:200,p:8,c:26,f:7,fib:1.5,tag:"western"},
  {name:"Veg Burger",per:"piece",cal:350,p:11,c:42,f:15,fib:4,tag:"western"},
  {name:"Veg Sandwich (grilled)",per:"piece",cal:280,p:9,c:38,f:10,fib:4,tag:"western"},
  {name:"Paneer Wrap / Roll",per:"piece",cal:380,p:16,c:40,f:18,fib:3,tag:"indian"},
  {name:"Falafel (3 pcs)",per:"piece",cal:200,p:8,c:18,f:11,fib:5,tag:"western"},
  {name:"Hummus (2 tbsp)",per:"piece",cal:70,p:2,c:6,f:4.5,fib:2,tag:"western"},

  /* ── South Indian breakfast ── */
  {name:"Rava Idli",per:"piece",cal:90,p:2.5,c:15,f:2,fib:1,tag:"south"},
  {name:"Medu Vada",per:"piece",cal:150,p:4,c:18,f:7,fib:2,tag:"south"},
  {name:"Masala Vada (Paruppu Vada)",per:"piece",cal:130,p:5,c:14,f:6,fib:3,tag:"south"},
  {name:"Set Dosa",per:"piece",cal:120,p:3,c:20,f:3,fib:1,tag:"south"},
  {name:"Ghee Roast Dosa",per:"piece",cal:230,p:4,c:30,f:10,fib:1.5,tag:"south"},
  {name:"Rava Dosa",per:"piece",cal:180,p:3.5,c:26,f:6,fib:1.5,tag:"south"},
  {name:"Neer Dosa",per:"piece",cal:80,p:1.5,c:16,f:1,fib:0.5,tag:"south"},
  {name:"Onion Uttapam",per:"piece",cal:200,p:5,c:30,f:6,fib:2.5,tag:"south"},
  {name:"Tomato / Veg Uttapam",per:"piece",cal:190,p:5,c:29,f:5.5,fib:3,tag:"south"},
  {name:"Pesarattu (moong dosa)",per:"piece",cal:150,p:8,c:20,f:4,fib:4,tag:"south"},
  {name:"Adai (lentil dosa)",per:"piece",cal:170,p:8,c:24,f:5,fib:5,tag:"south"},
  {name:"Upma (1 bowl)",per:"piece",cal:250,p:5,c:40,f:8,fib:3,tag:"south"},
  {name:"Ven Pongal (1 bowl)",per:"piece",cal:320,p:8,c:45,f:11,fib:3,tag:"south"},
  {name:"Sweet Pongal (1 bowl)",per:"piece",cal:350,p:5,c:60,f:10,fib:2,tag:"south"},
  {name:"Appam",per:"piece",cal:120,p:2,c:22,f:2.5,fib:1,tag:"south"},
  {name:"Puttu (1 cup)",per:"piece",cal:200,p:4,c:40,f:2,fib:3,tag:"south"},
  {name:"Idiyappam (3 pcs)",per:"piece",cal:180,p:3,c:38,f:1,fib:2,tag:"south"},
  {name:"Kuzhi Paniyaram (4 pcs)",per:"piece",cal:200,p:5,c:30,f:6,fib:2,tag:"south"},
  {name:"Poori",per:"piece",cal:130,p:2.5,c:15,f:7,fib:1,tag:"south"},
  {name:"Poori + Potato Masala (2 poori)",per:"piece",cal:400,p:7,c:50,f:18,fib:4,tag:"south"},
  {name:"Kesari Bath (1 bowl)",per:"piece",cal:300,p:3,c:55,f:8,fib:1,tag:"south"},
  {name:"Bisi Bele Bath (1 bowl)",per:"piece",cal:380,p:10,c:55,f:12,fib:7,tag:"south"},
  {name:"Curd Rice (1 bowl)",per:"piece",cal:300,p:8,c:45,f:8,fib:1,tag:"south"},
  {name:"Lemon Rice (1 bowl)",per:"piece",cal:330,p:6,c:55,f:9,fib:2,tag:"south"},
  {name:"Tamarind Rice / Puliyodarai (1 bowl)",per:"piece",cal:350,p:6,c:58,f:10,fib:3,tag:"south"},
  {name:"Sambar Rice (1 bowl)",per:"piece",cal:350,p:10,c:55,f:9,fib:7,tag:"south"},
  {name:"Sambar (1 bowl)",per:"piece",cal:120,p:6,c:18,f:3,fib:5,tag:"south"},
  {name:"Rasam (1 bowl)",per:"piece",cal:50,p:2,c:8,f:1.5,fib:1,tag:"south"},

  /* ── Chutneys & accompaniments — the hidden calorie drivers ── */
  {name:"Coconut Chutney (2 tbsp)",per:"piece",cal:90,p:1.5,c:4,f:8,fib:1.5,tag:"chutney"},
  {name:"Tomato Chutney (2 tbsp)",per:"piece",cal:50,p:1,c:6,f:3,fib:1,tag:"chutney"},
  {name:"Peanut Chutney (2 tbsp)",per:"piece",cal:110,p:4,c:6,f:9,fib:1.5,tag:"chutney"},
  {name:"Onion / Kara Chutney (2 tbsp)",per:"piece",cal:60,p:1,c:7,f:3.5,fib:1,tag:"chutney"},
  {name:"Green Mint-Coriander Chutney (2 tbsp)",per:"piece",cal:25,p:1,c:4,f:0.5,fib:1,tag:"chutney"},
  {name:"Ginger Chutney / Allam Pachadi (2 tbsp)",per:"piece",cal:70,p:1,c:10,f:3,fib:1,tag:"chutney"},
  {name:"Molagapodi with oil/ghee (1 tbsp)",per:"piece",cal:90,p:3,c:6,f:6,fib:2,tag:"chutney"},
  {name:"Molagapodi dry (1 tbsp)",per:"piece",cal:45,p:3,c:5,f:1.5,fib:2,tag:"chutney"},
  {name:"Sweet Tamarind Chutney (2 tbsp)",per:"piece",cal:80,p:0.5,c:20,f:0,fib:1,tag:"chutney"},
  {name:"Dry Garlic Chutney (1 tbsp)",per:"piece",cal:40,p:1,c:4,f:2.5,fib:1,tag:"chutney"},
  {name:"Pickle / Achar (1 tbsp)",per:"piece",cal:40,p:0.3,c:3,f:3,fib:0.5,tag:"chutney"},
  {name:"Raita (1 bowl)",per:"piece",cal:90,p:4,c:8,f:4,fib:1,tag:"chutney"},
  {name:"Ghee (1 tsp)",per:"piece",cal:45,p:0,c:0,f:5,fib:0,tag:"chutney"},
  {name:"Butter (1 tsp)",per:"piece",cal:35,p:0,c:0,f:4,fib:0,tag:"chutney"},
  {name:"Coconut Oil (1 tsp)",per:"piece",cal:40,p:0,c:0,f:4.5,fib:0,tag:"chutney"},
  {name:"Sugar (1 tsp)",per:"piece",cal:16,p:0,c:4,f:0,fib:0,tag:"chutney"},
  {name:"Jaggery (1 tbsp)",per:"piece",cal:60,p:0,c:15,f:0,fib:0,tag:"chutney"},
  {name:"Honey (1 tbsp)",per:"piece",cal:64,p:0,c:17,f:0,fib:0,tag:"chutney"},

  /* ── Harvest Salad Co — veg, estimated per full portion ── */
  {name:"HSC Avo Crunch Salad",per:"piece",cal:420,p:9,c:24,f:32,fib:9,tag:"hsc"},
  {name:"HSC Beets by Dre Salad",per:"piece",cal:380,p:11,c:30,f:24,fib:8,tag:"hsc"},
  {name:"HSC Seoul Salad (tofu)",per:"piece",cal:360,p:16,c:28,f:20,fib:7,tag:"hsc"},
  {name:"HSC Spanish Temple Salad",per:"piece",cal:340,p:8,c:32,f:20,fib:8,tag:"hsc"},
  {name:"HSC Classic Caesar (grilled paneer)",per:"piece",cal:420,p:20,c:22,f:28,fib:4,tag:"hsc"},
  {name:"HSC Mediterranean Falafel Salad",per:"piece",cal:450,p:14,c:38,f:26,fib:9,tag:"hsc"},
  {name:"HSC Korean Kimchi Paneer Salad",per:"piece",cal:380,p:18,c:22,f:24,fib:5,tag:"hsc"},
  {name:"HSC Mediterranean Bowl (veg)",per:"piece",cal:520,p:16,c:60,f:22,fib:10,tag:"hsc"},
  {name:"HSC Bahn Mi Vietnamese Bowl (veg)",per:"piece",cal:500,p:14,c:62,f:20,fib:7,tag:"hsc"},
  {name:"HSC Satay Thai Bowl (tofu)",per:"piece",cal:540,p:18,c:58,f:24,fib:7,tag:"hsc"},
  {name:"HSC Mushroom Melt Panini",per:"piece",cal:480,p:18,c:48,f:22,fib:4,tag:"hsc"},
  {name:"HSC Chipotle Paneer & Mozzarella Panini",per:"piece",cal:560,p:26,c:48,f:28,fib:4,tag:"hsc"},
  {name:"HSC Veggie Marinara Panini",per:"piece",cal:470,p:16,c:52,f:20,fib:5,tag:"hsc"},
  {name:"HSC Pesto Avocado Panini",per:"piece",cal:520,p:14,c:46,f:30,fib:6,tag:"hsc"},
  {name:"HSC Vegan Rainbow Wrap",per:"piece",cal:450,p:12,c:58,f:18,fib:9,tag:"hsc"},
  {name:"HSC Avo Chipotle Wrap",per:"piece",cal:500,p:12,c:52,f:26,fib:8,tag:"hsc"},
  {name:"HSC Soft Shell Tacos (2, veg)",per:"piece",cal:360,p:12,c:42,f:15,fib:6,tag:"hsc"},
  {name:"HSC Quesadilla (veg)",per:"piece",cal:520,p:20,c:48,f:26,fib:4,tag:"hsc"},
  {name:"HSC Avocado Open Toast",per:"piece",cal:320,p:8,c:32,f:18,fib:6,tag:"hsc"},

  /* ── Maiz Mexican Kitchen — veg, estimated per full portion ── */
  {name:"Maiz Burrito Bowl — Chipotle Paneer",per:"piece",cal:620,p:26,c:68,f:26,fib:12,tag:"maiz"},
  {name:"Maiz Burrito Bowl — Grilled Mushroom",per:"piece",cal:520,p:16,c:70,f:18,fib:12,tag:"maiz"},
  {name:"Maiz Burrito Bowl — Tofu",per:"piece",cal:560,p:22,c:68,f:20,fib:12,tag:"maiz"},
  {name:"Maiz Burrito Bowl — Chickpea Bullets",per:"piece",cal:600,p:18,c:78,f:22,fib:14,tag:"maiz"},
  {name:"Maiz Burrito Bowl — Fajita Veg & Beans",per:"piece",cal:480,p:15,c:72,f:14,fib:14,tag:"maiz"},
  {name:"Maiz Burrito Wrap — Paneer",per:"piece",cal:720,p:28,c:82,f:30,fib:10,tag:"maiz"},
  {name:"Maiz Burrito Wrap — Mushroom",per:"piece",cal:620,p:18,c:84,f:22,fib:10,tag:"maiz"},
  {name:"Maiz Mexican Salad — Paneer",per:"piece",cal:480,p:24,c:34,f:28,fib:10,tag:"maiz"},
  {name:"Maiz Mexican Salad — Tofu",per:"piece",cal:430,p:20,c:34,f:24,fib:10,tag:"maiz"},
  {name:"Maiz Quesadilla — Paneer",per:"piece",cal:580,p:26,c:50,f:30,fib:4,tag:"maiz"},
  {name:"Maiz Quesadilla — Mushroom",per:"piece",cal:500,p:20,c:50,f:24,fib:4,tag:"maiz"},
  {name:"Maiz Hard Shell Tacos (2, veg)",per:"piece",cal:380,p:12,c:40,f:18,fib:6,tag:"maiz"},
  {name:"Maiz Soft Shell Tacos (2, veg)",per:"piece",cal:360,p:12,c:42,f:15,fib:6,tag:"maiz"},
  {name:"Maiz Little Bowl (veg)",per:"piece",cal:320,p:12,c:42,f:11,fib:7,tag:"maiz"},
  {name:"Maiz Little Wrap (veg)",per:"piece",cal:380,p:13,c:48,f:14,fib:6,tag:"maiz"},
  {name:"Maiz Keto Bowl (paneer, no rice)",per:"piece",cal:450,p:28,c:18,f:32,fib:8,tag:"maiz"},
  {name:"Maiz Vegan Bowl",per:"piece",cal:500,p:16,c:68,f:18,fib:14,tag:"maiz"},
  {name:"Maiz Nachos (veg)",per:"piece",cal:650,p:16,c:70,f:34,fib:8,tag:"maiz"},
  {name:"Maiz Guacamole (side)",per:"piece",cal:120,p:1.5,c:7,f:10,fib:5,tag:"maiz"},
  {name:"Maiz Sour Cream (side)",per:"piece",cal:60,p:1,c:2,f:6,fib:0,tag:"maiz"},
  {name:"Maiz Black Beans (side)",per:"piece",cal:130,p:8,c:22,f:1,fib:8,tag:"maiz"},
  {name:"Maiz Cilantro Lime Rice (side)",per:"piece",cal:220,p:4,c:46,f:3,fib:1,tag:"maiz"},
  {name:"Maiz Churros (2 pcs)",per:"piece",cal:300,p:4,c:40,f:14,fib:1,tag:"maiz"},

  /* ── High-protein dishes ── */
  {name:"Paneer Bhurji (1 bowl)",per:"piece",cal:330,p:20,c:8,f:25,fib:2,tag:"protein"},
  {name:"Palak Paneer (1 bowl)",per:"piece",cal:320,p:16,c:14,f:24,fib:4,tag:"protein"},
  {name:"Kadai Paneer (1 bowl)",per:"piece",cal:340,p:16,c:16,f:26,fib:4,tag:"protein"},
  {name:"Matar Paneer (1 bowl)",per:"piece",cal:330,p:15,c:22,f:22,fib:6,tag:"protein"},
  {name:"Shahi Paneer (1 bowl)",per:"piece",cal:400,p:15,c:18,f:32,fib:3,tag:"protein"},
  {name:"Low-fat Paneer",per:100,cal:200,p:22,c:5,f:10,fib:0,tag:"protein"},
  {name:"Paneer Paratha",per:"piece",cal:330,p:12,c:36,f:15,fib:3,tag:"protein"},
  {name:"Egg Curry (2 eggs)",per:"piece",cal:300,p:14,c:10,f:22,fib:2,tag:"protein"},
  {name:"Veg Omelette (2 eggs)",per:"piece",cal:210,p:13,c:3,f:16,fib:0.5,tag:"protein"},
  {name:"Masala Omelette (2 eggs)",per:"piece",cal:220,p:13,c:5,f:16,fib:1,tag:"protein"},
  {name:"Scrambled Eggs (2)",per:"piece",cal:200,p:13,c:2,f:15,fib:0,tag:"protein"},
  {name:"Egg White Omelette (4 whites)",per:"piece",cal:90,p:15,c:1,f:1.5,fib:0,tag:"protein"},
  {name:"Egg Paratha",per:"piece",cal:300,p:12,c:32,f:13,fib:3,tag:"protein"},
  {name:"Egg Fried Rice (1 plate)",per:"piece",cal:450,p:16,c:62,f:14,fib:3,tag:"protein"},
  {name:"Soya Chunks Curry (1 bowl)",per:"piece",cal:250,p:22,c:15,f:10,fib:6,tag:"protein"},
  {name:"Soya Keema (1 bowl)",per:"piece",cal:260,p:24,c:14,f:11,fib:6,tag:"protein"},
  {name:"Tofu Stir-fry (1 bowl)",per:"piece",cal:280,p:22,c:12,f:16,fib:4,tag:"protein"},
  {name:"Tofu Scramble (1 bowl)",per:"piece",cal:240,p:20,c:8,f:15,fib:3,tag:"protein"},
  {name:"Tempeh",per:100,cal:190,p:19,c:9,f:11,fib:6,tag:"protein"},
  {name:"Moong Dal Chilla (2 pcs)",per:"piece",cal:220,p:12,c:30,f:5,fib:6,tag:"protein"},
  {name:"Besan Chilla (2 pcs)",per:"piece",cal:240,p:11,c:28,f:9,fib:6,tag:"protein"},
  {name:"Sprouts Salad (1 bowl)",per:"piece",cal:150,p:9,c:24,f:2,fib:8,tag:"protein"},
  {name:"Chana Chaat (1 bowl)",per:"piece",cal:220,p:10,c:35,f:4,fib:10,tag:"protein"},
  {name:"Rajma Curry (1 bowl)",per:"piece",cal:250,p:13,c:40,f:4,fib:12,tag:"protein"},
  {name:"Chole / Chana Masala (1 bowl)",per:"piece",cal:280,p:12,c:42,f:8,fib:11,tag:"protein"},
  {name:"Dal Fry (1 bowl)",per:"piece",cal:230,p:12,c:32,f:6,fib:8,tag:"protein"},
  {name:"Moong Dal (1 bowl)",per:"piece",cal:200,p:14,c:30,f:3,fib:9,tag:"protein"},
  {name:"Masoor Dal (1 bowl)",per:"piece",cal:210,p:13,c:32,f:3,fib:9,tag:"protein"},
  {name:"Chana Dal (1 bowl)",per:"piece",cal:240,p:13,c:36,f:4,fib:10,tag:"protein"},
  {name:"Lentil Soup (1 bowl)",per:"piece",cal:180,p:11,c:28,f:3,fib:9,tag:"protein"},
  {name:"Hung Curd",per:100,cal:100,p:10,c:5,f:4,fib:0,tag:"protein"},
  {name:"Protein Shake (whey + 250ml milk)",per:"piece",cal:250,p:32,c:15,f:6,fib:0,tag:"protein"},
  {name:"Protein Bar",per:"piece",cal:200,p:20,c:22,f:6,fib:3,tag:"protein"},
  {name:"Peanut Butter Toast (2 slices)",per:"piece",cal:350,p:14,c:34,f:18,fib:5,tag:"protein"},
  {name:"Edamame (1 cup)",per:"piece",cal:190,p:17,c:15,f:8,fib:8,tag:"protein"},
  {name:"Roasted Chana (30g)",per:"piece",cal:110,p:6,c:17,f:2,fib:5,tag:"protein"},
  {name:"Peanuts (30g)",per:"piece",cal:170,p:7,c:5,f:14,fib:2.5,tag:"protein"},
  {name:"Mixed Nuts (30g)",per:"piece",cal:180,p:6,c:6,f:16,fib:2.5,tag:"protein"},
  {name:"Pumpkin Seeds (30g)",per:"piece",cal:160,p:9,c:4,f:13,fib:2,tag:"protein"},
  {name:"Flax Seeds (1 tbsp)",per:"piece",cal:55,p:2,c:3,f:4.5,fib:3,tag:"protein"},
  {name:"Dhokla (4 pcs)",per:"piece",cal:200,p:8,c:32,f:4,fib:3,tag:"protein"},
  {name:"Methi Thepla",per:"piece",cal:120,p:3,c:18,f:4,fib:2,tag:"indian"},
  {name:"Aloo Paratha",per:"piece",cal:290,p:6,c:40,f:11,fib:3,tag:"indian"},
];

/* ───────────────── storage (database-backed, per-user, with offline mirror) ───────────────── */
const NS = "macrolog:";
const API = "/api/kv";
let cache = {};
let offline = false;
function lastUser(){ try{ return localStorage.getItem(NS+"lastUser")||""; }catch(e){ return ""; } }
function mirrorKey(u){ return NS+"mirror:"+(u||lastUser()||"anon"); }
function readMirror(){ try{ const r=localStorage.getItem(mirrorKey()); return r?JSON.parse(r):{}; }catch(e){ return {}; } }
function writeMirror(){ try{ localStorage.setItem(mirrorKey(state.user&&state.user.email), JSON.stringify(cache)); }catch(e){} }
function forgetLocal(){ try{ const u=lastUser(); if(u) localStorage.removeItem(NS+"mirror:"+u); localStorage.removeItem(NS+"lastUser"); localStorage.removeItem(NS+"setup"); }catch(e){} }
const store = {
  // Load the signed-in user's whole dataset once into an in-memory cache.
  async load(){
    try{
      const r = await fetch(API, { credentials:"same-origin" });
      if(r.status===401){ forgetLocal(); return "unauthorized"; }
      if(!r.ok) throw new Error("http "+r.status);
      const j = await r.json();
      cache = j.data || {};
      state.user = j.user || null;
      try{ if(state.user) localStorage.setItem(NS+"lastUser", state.user.email); }catch(e){}
      writeMirror(); offline = false;
      return "ok";
    }catch(e){
      cache = readMirror(); offline = true;   // fall back to last-known data on this device
      return "offline";
    }
  },
  get(k){ return (k in cache) ? cache[k] : null; },
  all(){ return cache; },
  // Write-through: update cache + device mirror now, push to the database in the background.
  set(k,v){ this.setAll({[k]:v}); },
  // Several keys in one request, so they are saved together or not at all.
  setAll(entries){
    Object.assign(cache, entries); writeMirror();
    fetch(API, { method:"POST", credentials:"same-origin", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ entries }) })
      .then(r=>{ offline = !r.ok; if(r.status===401) location.reload(); }).catch(()=>{ offline = true; });
  },
};

/* ───────────────── helpers ───────────────── */
const pad = n => String(n).padStart(2,"0");
const fmtKey = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const todayKey = () => fmtKey(new Date());
const round = n => Math.round(n*10)/10;
const emptyDay = () => ({breakfast:[],lunch:[],snacks:[],dinner:[]});
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2));
const dayShift = (key,n) => { const d=new Date(key+"T00:00"); d.setDate(d.getDate()+n); return fmtKey(d); };
function mealForNow(){ const h=new Date().getHours(); return h<11?"breakfast":h<16?"lunch":h<19?"snacks":"dinner"; }
/* Height and weight units. Everything is stored in cm and kg; this is only what people type and see.
   Weight stays in kg unless the person picked lb in setup. */
const LB=2.20462262;
const wUnit = () => (store.get("units")||{}).w==="lb" ? "lb" : "kg";
const wVal = (kg,u=wUnit()) => u==="lb" ? kg*LB : kg;
const wKg  = (v,u=wUnit()) => u==="lb" ? Math.round(v/LB*100)/100 : round(v);
function guessUnits(){
  let tz=""; try{ tz=Intl.DateTimeFormat().resolvedOptions().timeZone||""; }catch(e){}
  const lang=navigator.language||"", us=/^America\//.test(tz) && /^en-US/i.test(lang);
  const feet=us || /Kolkata|Calcutta|London/.test(tz) || /-(IN|GB)$/i.test(lang);
  return {h:feet?"ft":"cm", w:us?"lb":"kg"};
}
function dayHasFood(day){ return !!day && MEALS.some(m=>(day[m.key]||[]).length>0); }
function streak(){
  let n=0, k=todayKey();
  if(!dayHasFood(store.get("day:"+k))) k=dayShift(k,-1);   // today not logged yet doesn't break it
  while(dayHasFood(store.get("day:"+k)) && n<3650){ n++; k=dayShift(k,-1); }
  return n;
}
let toastTimer=null;
function toast(msg){
  let el=document.getElementById("toast");
  if(!el){ el=document.createElement("div"); el.id="toast"; el.className="toast"; el.setAttribute("role","status"); document.body.appendChild(el); }
  el.textContent=msg; el.classList.add("on"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove("on"),2200);
}
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

function totalsOf(day){
  const t={calories:0,protein:0,carbs:0,fats:0,fiber:0};
  MEALS.forEach(m => (day[m.key]||[]).forEach(it=>{
    t.calories+=it.calories; t.protein+=it.protein; t.carbs+=it.carbs; t.fats+=it.fats; t.fiber+=it.fiber;
  }));
  return t;
}
function compute(food, qty){
  if(food.per==="piece"){
    const n=qty;
    return {qtyLabel:`${n} pc`, calories:food.cal*n, protein:food.p*n, carbs:food.c*n, fats:food.f*n, fiber:food.fib*n};
  }
  const k=qty/100;
  return {qtyLabel:`${qty} g`, calories:food.cal*k, protein:food.p*k, carbs:food.c*k, fats:food.f*k, fiber:food.fib*k};
}

/* ───────────────── icons ───────────────── */
const I = (p,sz=22,sw=2)=>`<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICONS = {
  today:p=>I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',p),
  trends:p=>I('<path d="M3 3v18h18"/><path d="M7 14l3.5-4 3 3L21 7"/>',p),
  summary:p=>I('<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8h6M9 12h6M9 16h3"/>',p),
  settings:p=>I('<path d="M4 6h10M4 12h7M4 18h12"/><circle cx="18" cy="6" r="2.2"/><circle cx="15" cy="12" r="2.2"/><circle cx="20" cy="18" r="2.2"/>',p),
  plus:s=>I('<path d="M12 5v14M5 12h14"/>',s),
  x:s=>I('<path d="M6 6l12 12M18 6L6 18"/>',s),
  search:s=>I('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/>',s),
  trash:s=>I('<path d="M4 7h16M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M6 7l1 13a1 1 0 001 1h8a1 1 0 001-1l1-13"/>',s),
  star:s=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 5.9L12 16.9 6.6 19.3l1.2-5.9L3.4 9.3l6-.7z"/></svg>`,
  starFill:s=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 5.9L12 16.9 6.6 19.3l1.2-5.9L3.4 9.3l6-.7z"/></svg>`,
  spark:s=>I('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/><circle cx="12" cy="12" r="2.5"/>',s),
  chevL:s=>I('<path d="M15 18l-6-6 6-6"/>',s),
  chevR:s=>I('<path d="M9 18l6-6-6-6"/>',s),
  chevD:s=>I('<path d="M6 9l6 6 6-6"/>',s),
  flame:s=>I('<path d="M12 3c1 3 4 4.5 4 8a4 4 0 11-8 0c0-1.5.8-2.5 1.5-3.3C10 9 11 7 12 3z"/>',s),
  cal:s=>I('<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 9h18M8 3v4M16 3v4"/>',s),
  check:s=>I('<path d="M5 12l5 5L20 6"/>',s),
  rotate:s=>I('<path d="M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8"/><path d="M3 4v4h4"/>',s),
  edit:s=>I('<path d="M4 6h10M4 12h7M4 18h12"/><circle cx="18" cy="6" r="2.2"/><circle cx="15" cy="12" r="2.2"/><circle cx="20" cy="18" r="2.2"/>',s),
  trophy:s=>I('<path d="M7 4h10v4a5 5 0 01-10 0V4zM7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3M9 17h6M10 21h4M12 17v4"/>',s),
  bulb:s=>I('<path d="M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.6.6 1 1.3 1 2.1V16h6v-.4c0-.8.4-1.5 1-2.1A6 6 0 0012 3z"/>',s),
  drop:s=>I('<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/>',s),
  minus:s=>I('<path d="M5 12h14"/>',s),
  copy:s=>I('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',s),
  scale:s=>I('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 9a5 5 0 018 0l-3 3"/>',s),
  download:s=>I('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',s),
  clock:s=>I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',s),
  pencil:s=>I('<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',s),
  profile:p=>I('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',p),
  logout:s=>I('<path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 17l-5-5 5-5M5 12h11"/>',s),
  trendDown:s=>I('<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',s),
  mic:s=>I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',s),
  barcode:s=>I('<path d="M3 7V5a2 2 0 012-2h2M17 3h2a2 2 0 012 2v2M21 17v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2"/><path d="M7 8v8M10 8v8M13.5 8v8M17 8v8"/>',s),
  stack:s=>I('<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',s),
  bookmark:s=>I('<path d="M6 4h12v17l-6-4-6 4z"/>',s),
  camera:s=>I('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13" r="3.5"/>',s),
};

/* ───────────────── state ───────────────── */
const state = { date:todayKey(), day:emptyDay(), targets:{...DEFAULT_TARGETS}, maintenance:DEFAULT_MAINTENANCE, favorites:[], recents:[], meals:[], profile:null, waterGoal:DEFAULT_WATER, tab:"today", user:null };

function loadDay(){ state.day = store.get("day:"+state.date) || emptyDay(); }
function saveDay(){ store.set("day:"+state.date, state.day); }

const snapOf = it => ({name:it.name, qtyLabel:it.qtyLabel, calories:+it.calories||0, protein:+it.protein||0, carbs:+it.carbs||0, fats:+it.fats||0, fiber:+it.fiber||0});
function rememberRecent(it){
  const snap=snapOf(it);
  state.recents=[snap, ...state.recents.filter(r=>!(r.name===snap.name && r.qtyLabel===snap.qtyLabel))].slice(0,15);
  store.set("recents", state.recents);
}
function addItem(mealKey, item, quiet){
  if(!store.get("hintDone")) store.set("hintDone",true);
  state.day[mealKey] = [...state.day[mealKey], {...snapOf(item), id:newId()}];
  saveDay(); rememberRecent(item); render();
  if(!quiet) toast(`Added to ${MEAL_BY[mealKey].label}`);
}
const findItem = (mealKey,id) => (state.day[mealKey]||[]).find(i=>String(i.id)===String(id));
function removeItem(mealKey, id){
  state.day[mealKey] = state.day[mealKey].filter(i=>String(i.id)!==String(id));
  saveDay(); render();
}
function updateItem(fromMeal, id, toMeal, patch){
  const it=findItem(fromMeal,id); if(!it) return;
  const next={...it, ...patch};
  state.day[fromMeal]=state.day[fromMeal].filter(i=>String(i.id)!==String(id));
  state.day[toMeal]=[...state.day[toMeal], next];
  saveDay(); render();
}
function copyDay(fromKey){
  const src=store.get("day:"+fromKey); if(!dayHasFood(src)) return;
  MEALS.forEach(m=>{ state.day[m.key]=[...state.day[m.key], ...(src[m.key]||[]).map(i=>({...snapOf(i), id:newId()}))]; });
  saveDay(); render(); toast("Copied yesterday's meals");
}
function isFav(it){ return state.favorites.some(f=>f.name===it.name && f.qtyLabel===it.qtyLabel); }
function toggleFav(it){
  const ex = isFav(it);
  const snap = {name:it.name, qtyLabel:it.qtyLabel, calories:it.calories, protein:it.protein, carbs:it.carbs, fats:it.fats, fiber:it.fiber};
  state.favorites = ex
    ? state.favorites.filter(f=>!(f.name===it.name && f.qtyLabel===it.qtyLabel))
    : [snap, ...state.favorites].slice(0,12);
  store.set("favorites", state.favorites); render();
}
let lastMeal = mealForNow();

/* ───────────────── saved meals ───────────────── */
// Kept small so all saved meals fit in one 64 KB storage value.
const MAX_MEALS=25, MAX_MEAL_ITEMS=15;
function mealSum(m){ return m.items.reduce((t,i)=>({calories:t.calories+(+i.calories||0), protein:t.protein+(+i.protein||0)}),{calories:0,protein:0}); }
function mealMeta(m){ const t=mealSum(m); return `${m.items.length} ${m.items.length===1?"item":"items"} · ${Math.round(t.calories)} kcal · ${Math.round(t.protein)}g protein`; }
function upsertMeal(meal){
  const m={id:meal.id||newId(), name:(String(meal.name||"").trim()||"My meal").slice(0,40), items:meal.items.slice(0,MAX_MEAL_ITEMS).map(snapOf)};
  state.meals = state.meals.some(x=>x.id===m.id) ? state.meals.map(x=>x.id===m.id?m:x) : [m, ...state.meals].slice(0,MAX_MEALS);
  store.set("meals", state.meals); return m;
}
function deleteMeal(id){ state.meals=state.meals.filter(m=>m.id!==id); store.set("meals", state.meals); }
function addItems(mealKey, items, msg){
  if(!store.get("hintDone")) store.set("hintDone",true);
  state.day[mealKey]=[...state.day[mealKey], ...items.map(i=>({...snapOf(i), id:newId()}))];
  saveDay(); render(); toast(msg||`Added to ${MEAL_BY[mealKey].label}`);
}
function logMeal(mealKey, m){ addItems(mealKey, m.items, `${m.name} added to ${MEAL_BY[mealKey].label}`); }
function suggestMealName(base){
  const names=new Set(state.meals.map(m=>m.name.toLowerCase()));
  if(!names.has(base.toLowerCase())) return base;
  for(let n=2;n<50;n++){ if(!names.has(`${base} ${n}`.toLowerCase())) return `${base} ${n}`; }
  return base;
}

/* Editable list of food items: used for typed/spoken meals and saved meals.
   Each row keeps per-unit values so changing the amount scales every macro. */
const MK=["calories","protein","carbs","fats","fiber"];
const MK_LABEL={calories:"kcal",protein:"Protein",carbs:"Carbs",fats:"Fats",fiber:"Fiber"};
const fmtQty = q => String(Math.round(q*100)/100);
const isWeightUnit = u => /^(g|gm|gms|gram|grams|ml)$/i.test(String(u||"").trim());
function toRow(it){
  let qty, unit, numbered=true;
  if(it.qty!=null){ qty=+it.qty||1; unit=String(it.unit||"").trim(); }
  else { const m=String(it.qtyLabel||"").match(/^\s*(\d+(?:\.\d+)?)\s*(.*)$/); if(m){ qty=parseFloat(m[1])||1; unit=m[2].trim(); } else { qty=1; unit=String(it.qtyLabel||"").trim(); numbered=false; } }
  const base={}; MK.forEach(k=>base[k]=(+it[k]||0)/qty);
  return {name:String(it.name||"Food"), qty, unit, numbered, base};
}
function rowVals(r){ const o={}; MK.forEach(k=>o[k]=r.base[k]*r.qty); return o; }
function rowLabel(r){
  if(r.numbered) return `${fmtQty(r.qty)} ${r.unit}`.trim();
  return r.qty===1 ? (r.unit||"1 serving") : `${fmtQty(r.qty)} × ${r.unit||"serving"}`;
}
function rowSnap(r){ const v=rowVals(r); MK.forEach(k=>v[k]=round(v[k])); return snapOf({name:((r.name||"").trim()||"Food").slice(0,60), qtyLabel:rowLabel(r).slice(0,30), ...v}); }
function stepQty(r, dir){
  if(isWeightUnit(r.unit)) return Math.max(5, Math.round(r.qty+25*dir));
  if(dir<0) return r.qty<=1 ? Math.max(0.5, r.qty-0.5) : (r.qty%1 ? Math.floor(r.qty) : r.qty-1);
  return r.qty<1 ? r.qty+0.5 : (r.qty%1 ? Math.ceil(r.qty) : r.qty+1);
}
function rowsTotal(rows){ const t={calories:0,protein:0}; rows.forEach(r=>{ const v=rowVals(r); t.calories+=v.calories; t.protein+=v.protein; }); return t; }
function totalHtml(rows){ const t=rowsTotal(rows); return `<span>${rows.length} ${rows.length===1?"item":"items"}</span><span>${fmt(t.calories)} kcal · ${Math.round(t.protein)}g protein</span>`; }
function rowKc(r){ const v=rowVals(r); return `${Math.round(v.calories)} kcal · ${round(v.protein)}g P`; }
function editorHtml(rows, open){
  if(!rows.length) return `<div class="nores" style="padding:18px 10px">No items left. Start over to try again.</div>`;
  return rows.map((r,i)=>{ const v=rowVals(r); return `<div class="pi" data-row="${i}">
    <div class="pi-top"><input class="pi-name" data-name="${i}" value="${esc(r.name)}" maxlength="60" aria-label="Food name">
      <button class="pi-rm pressable" data-rm="${i}" aria-label="Remove ${esc(r.name)}">${ICONS.x(15)}</button></div>
    <div class="pi-bot">
      <div class="pi-step"><button class="pressable" data-dq="-1" data-i="${i}" aria-label="Less">${ICONS.minus(14)}</button><span class="pi-q num">${fmtQty(r.qty)}</span><button class="pressable" data-dq="1" data-i="${i}" aria-label="More">${ICONS.plus(14)}</button></div>
      <span class="pi-unit">${esc(r.unit||"")}</span>
      <button class="pi-kc num pressable" data-more="${i}" aria-expanded="${open===i}" aria-label="Edit nutrition"><span id="pikc${i}">${rowKc(r)}</span>${ICONS.chevD(13)}</button>
    </div>
    ${open===i?`<div class="pi-macros">${MK.map(k=>`<label>${MK_LABEL[k]}<input type="number" inputmode="decimal" data-mk="${k}" data-i="${i}" value="${k==="calories"?Math.round(v[k]):round(v[k])}"></label>`).join("")}</div>`:""}
  </div>`; }).join("");
}
/* Wire an editor inside `box`. ed = {rows, open}. onChange runs after any change. */
function bindEditor(box, ed, onChange){
  const redraw=()=>{ box.innerHTML=editorHtml(ed.rows, ed.open); onChange(); };
  box.addEventListener("click", e=>{
    const rm=e.target.closest("[data-rm]"); if(rm){ ed.rows.splice(+rm.dataset.rm,1); ed.open=-1; redraw(); return; }
    const dq=e.target.closest("[data-dq]"); if(dq){ const r=ed.rows[+dq.dataset.i]; r.qty=stepQty(r, parseInt(dq.dataset.dq)); redraw(); return; }
    const mo=e.target.closest("[data-more]"); if(mo){ const i=+mo.dataset.more; ed.open=ed.open===i?-1:i; redraw(); }
  });
  box.addEventListener("input", e=>{
    const t=e.target;
    if(t.dataset.name!=null){ ed.rows[+t.dataset.name].name=t.value; onChange(); return; }
    if(t.dataset.mk){ const r=ed.rows[+t.dataset.i]; r.base[t.dataset.mk]=Math.max(0,parseFloat(t.value)||0)/(r.qty||1);
      const kc=document.getElementById("pikc"+t.dataset.i); if(kc) kc.textContent=rowKc(r); onChange(); }
  });
}

/* Save a set of items as a meal (from Today). */
function openSaveMeal(items, base){
  const name=suggestMealName(base);
  openSheet(`<div class="grip"></div>
    <div class="sheet-head"><div class="sheet-title">Save as a meal</div><button class="sheet-x pressable" data-act="close" aria-label="Close">${ICONS.x(18)}</button></div>
    <div class="sheet-body">
      <div class="field"><label>Meal name</label><input id="smName" maxlength="40" value="${esc(name)}"></div>
      <div class="sm-list">${items.map(i=>`<div class="sm-row"><span>${esc(i.name)} <small>${esc(i.qtyLabel)}</small></span><span class="num">${Math.round(i.calories)} kcal</span></div>`).join("")}</div>
      <button class="btn-primary pressable" data-act="smSave">${ICONS.bookmark(17)} Save meal</button>
      <div class="photo-fine">It'll show up in Quick add on Today and at the top of Search, ready to log in one tap.</div>
    </div>`);
  sheet.querySelector('[data-act="close"]').addEventListener("click",closeSheet);
  sheet.querySelector('[data-act="smSave"]').addEventListener("click",()=>{
    const m=upsertMeal({name:document.getElementById("smName").value, items});
    closeSheet(); render(); toast(`Saved “${m.name}”`);
  });
}

/* Edit or delete a saved meal (from Profile). */
function openMealEdit(id){
  const m=state.meals.find(x=>x.id===id); if(!m) return;
  const ed={rows:m.items.map(toRow), open:-1};
  let name=m.name, armed=false;
  openSheet(`<div class="grip"></div>
    <div class="sheet-head"><div class="sheet-title">Edit saved meal</div><button class="sheet-x pressable" data-act="close" aria-label="Close">${ICONS.x(18)}</button></div>
    <div class="sheet-body">
      <div class="field"><label>Meal name</label><input id="meName" maxlength="40" value="${esc(name)}"></div>
      <div class="pi-list" id="meList">${editorHtml(ed.rows, ed.open)}</div>
      <div class="pi-total num" id="meTotal">${totalHtml(ed.rows)}</div>
      <button class="btn-primary pressable" data-act="meSave">${ICONS.check(17)} Save changes</button>
      <button class="btn-danger pressable" data-act="meDel">${ICONS.trash(15)} Delete this meal</button>
    </div>`, "tall");
  const upd=()=>{ document.getElementById("meTotal").innerHTML=totalHtml(ed.rows); };
  bindEditor(document.getElementById("meList"), ed, upd);
  document.getElementById("meName").addEventListener("input",e=>{ name=e.target.value; });
  sheet.querySelector('[data-act="close"]').addEventListener("click",closeSheet);
  sheet.querySelector('[data-act="meSave"]').addEventListener("click",()=>{
    if(!ed.rows.length){ deleteMeal(id); closeSheet(); render(); toast("Meal deleted"); return; }
    upsertMeal({id, name, items:ed.rows.map(rowSnap)}); closeSheet(); render(); toast("Meal saved");
  });
  const del=sheet.querySelector('[data-act="meDel"]');
  del.addEventListener("click",()=>{
    if(!armed){ armed=true; del.innerHTML=`${ICONS.trash(15)} Tap again to delete`; return; }
    deleteMeal(id); closeSheet(); render(); toast("Meal deleted");
  });
}

/* ───────────────── suggestion engine ───────────────── */
function suggestIdeas(t){
  const rem = {
    calories: state.targets.calories - t.calories,
    protein:  state.targets.protein  - t.protein,
    carbs:    state.targets.carbs    - t.carbs,
    fats:     state.targets.fats     - t.fats,
    fiber:    state.targets.fiber    - t.fiber,
  };
  const pGap=rem.protein, cGap=rem.calories;
  const scored = FOODS.map(f=>{
    const portion = f.per==="piece" ? (f.cal<60?3:f.cal<130?2:1) : 150;
    const k = f.per==="piece" ? portion : portion/100;
    const c = {calories:f.cal*k, protein:f.p*k, carbs:f.c*k, fats:f.f*k, fiber:f.fib*k};
    const protScore = pGap>0 ? Math.min(c.protein,pGap)*3 : -c.protein;
    const fibScore  = rem.fiber>0 ? Math.min(c.fiber,rem.fiber)*1.2 : 0;
    const calPen = cGap>0 ? Math.max(0,c.calories-cGap)*0.4 : c.calories*0.5;
    const fatPen = rem.fats>0 ? Math.max(0,c.fats-rem.fats)*0.6 : c.fats*0.6;
    return {food:f, qtyLabel:f.per==="piece"?`${portion} pc`:`${portion} g`, ...c, score:protScore+fibScore-calPen-fatPen};
  });
  scored.sort((a,b)=>b.score-a.score);
  return {rem, ideas:scored.slice(0,4)};
}

/* ───────────────── status / pace copy ───────────────── */
// True while someone is on the stand-in numbers: setup skipped and nothing typed in Profile.
const onStandard = () => !state.profile && !store.get("targets");
const goal = () => (state.profile&&state.profile.goal) || "lose";
function calorieStatus(t){
  const tgt=state.targets.calories, diff=Math.round(tgt-t.calories);
  if(t.calories===0) return {cls:"neutral", text:"Log a meal to start tracking"};
  if(diff>=0){
    if(goal()!=="lose") return {cls:diff>300?"neutral":"good", text:`${diff} kcal left to reach your target`};
    if(diff>=300 && t.calories<tgt*0.6) return {cls:"neutral", text:`${diff} kcal under. Eat a little more today`};
    if(diff>=250) return {cls:"good", text:`${diff} kcal under. Strong deficit today`};
    return {cls:"good", text:`${diff} kcal under. On pace for your goal`};
  }
  const over=Math.abs(diff);
  if(over<=150) return {cls:"good", text:`${over} kcal over. Still a solid day`};
  return {cls:"over", text:`${over} kcal over target`};
}

/* ───────────────── brand mark ───────────────── */
// The plate ring with a bite taken out: the day's ring, and the food you logged.
function logoSVG(s=30){
  const id="lgm"+s;
  return `<svg class="logo" width="${s}" height="${s}" viewBox="0 0 64 64" aria-hidden="true">
    <rect x=".75" y=".75" width="62.5" height="62.5" rx="15" fill="#0C100E" stroke="#2A322D" stroke-width="1.5"/>
    <mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64"><rect width="64" height="64" fill="#fff"/>
      <circle cx="48.5" cy="15.5" r="8.5" fill="#000"/><circle cx="53" cy="28" r="7" fill="#000"/></mask>
    <circle cx="31" cy="33" r="16" fill="none" stroke="#C4F042" stroke-width="11" mask="url(#${id})"/></svg>`;
}
// Small progress ring used by tiles, the week strip and trends.
function ringMini(size, sw, ratio, color, track="var(--track)"){
  const r=(size-sw)/2, C=2*Math.PI*r, off=C*(1-Math.max(0,Math.min(ratio,1)));
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" style="stroke:${track}" stroke-width="${sw}"/>
    ${ratio>0?`<circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" style="stroke:${color}" stroke-width="${sw}" stroke-linecap="round"
      stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}" transform="rotate(-90 ${size/2} ${size/2})"
      style="transition:stroke-dashoffset .7s cubic-bezier(.3,1,.4,1)"/>`:""}
  </svg>`;
}
const fmt = n => Math.round(n).toLocaleString();

/* ───────────────── RENDER: tab bar ───────────────── */
function renderTabbar(){
  const tab=([k,l,ic])=>`<button class="tab ${state.tab===k?"on":""}" data-act="tab" data-tab="${k}" aria-label="${l}" ${state.tab===k?'aria-current="page"':""}>${ic(23)}<span class="tlabel">${l}</span></button>`;
  document.getElementById("tabbar").innerHTML =
    tab(["today","Today",ICONS.today]) + tab(["trends","Trends",ICONS.trends]) +
    `<button class="fab pressable" data-act="quickAdd" aria-label="Log food with a photo">${ICONS.camera(26)}</button>` +
    tab(["summary","Review",ICONS.summary]) + tab(["settings","Profile",ICONS.profile]);
}

/* ───────────────── RENDER: Today ───────────────── */
function dateLabel(){
  if(state.date===todayKey()) return "Today";
  const d=new Date(state.date+"T00:00");
  const y=new Date(); y.setDate(y.getDate()-1);
  if(state.date===fmtKey(y)) return "Yesterday";
  return d.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"short"});
}
function topbar(){
  const st=streak();
  return `<div class="topbar">
    <div class="brand-row">${logoSVG(30)}<span class="wordmark">macrolog</span></div>
    <div class="top-actions">
      ${st>=1?`<span class="streak-pill num" title="Days in a row with food logged">${ICONS.flame(14)} ${st}</span>`:""}
      ${state.tab==="today"?`<label class="cal-btn pressable" aria-label="Pick a date">${ICONS.cal(17)}<input type="date" id="dateInput" max="${todayKey()}" value="${state.date}"></label>`:""}
    </div>
  </div>`;
}
function weekStrip(){
  const today=todayKey();
  let end=today;
  if(state.date<dayShift(today,-6)){ end=dayShift(state.date,3); if(end>today) end=today; }
  const tgt=state.targets.calories;
  return `<div class="week" role="tablist" aria-label="Pick a day">${Array.from({length:7},(_,i)=>{
    const k=dayShift(end,i-6), d=new Date(k+"T00:00");
    const day=k===state.date?state.day:store.get("day:"+k);
    const cal=day?totalsOf(day).calories:0, ratio=cal/tgt;
    const col=ratio>1.08?"var(--over)":"var(--lime)";
    const on=k===state.date;
    return `<button class="wd pressable ${on?"on":""}" data-act="pickDay" data-k="${k}" role="tab" aria-selected="${on}" aria-label="${d.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"short"})}">
      <span class="wl">${d.toLocaleDateString(undefined,{weekday:"short"}).slice(0,2)}</span>
      <span class="wn num">${ringMini(34,3,ratio,col,on?"var(--plate-track)":"var(--track)")}<span style="position:relative">${d.getDate()}</span></span>
    </button>`;
  }).join("")}</div>`;
}
function greeting(){
  const first=(state.user&&state.user.name||"").split(" ")[0];
  const hi=first && state.date===todayKey() ? `Hi ${first}` : "";
  if(onStandard()) return hi || "Your day";     // they haven't told us a goal, so don't claim one
  return (hi?hi+" · ":"") + `Goal: ${GOAL_LABEL[goal()].toLowerCase()}`;
}

function plateHero(t){
  const tgt=state.targets.calories, eaten=Math.round(t.calories), left=Math.round(tgt-t.calories);
  const over=left<0, ratio=t.calories/tgt, st=calorieStatus(t);
  return `<section class="plate" aria-label="Calories">
    <div class="plate-top">
      <div style="flex:1;min-width:0">
        <div class="plate-big num ${over?"over":""}">${fmt(Math.abs(left))}</div>
        <div class="plate-lbl">${over?"kcal over target":"kcal left today"}</div>
        <div class="plate-rows">
          <div class="plate-row"><span>Eaten</span><b class="num">${fmt(eaten)}</b></div>
          <div class="plate-row"><span>Target</span><b class="num">${fmt(tgt)}</b></div>
          <div class="plate-row"><span>You burn about</span><b class="num">${fmt(state.maintenance)}</b></div>
        </div>
      </div>
      <div class="ringbox">
        ${ringMini(132,12,ratio,over?"var(--over)":"var(--lime)","var(--plate-track)")}
        <div class="ring-center">
          <div class="num" style="font-size:24px;font-weight:700;letter-spacing:-.04em">${Math.round(ratio*100)}%</div>
          <div class="ring-pct">of target</div>
        </div>
      </div>
    </div>
    <div class="plate-status ${st.cls} num"><span class="sdot"></span>${esc(st.text)}</div>
  </section>`;
}
function macroTiles(t){
  return `<div class="grid-tiles">${MACROS.map(m=>{
    const v=t[m.key], target=state.targets[m.key], ratio=v/target, left=Math.round(target-v);
    const over=ratio>1.1;
    const ring=`<span class="mring">${ringMini(m.key==="protein"?58:40, m.key==="protein"?6:4.5, ratio, over?"var(--over)":m.color)}<span class="mletter" style="color:${m.ink}">${m.label[0]}</span></span>`;
    const leftTxt=over?`<span style="color:var(--over-ink)">${Math.abs(left)}g over</span>`:left>0?`<span style="color:${m.ink}">${left}g left</span>`:`<span style="color:${m.ink}">Target hit</span>`;
    if(m.key==="protein") return `<div class="mtile hero-p">${ring}
      <div><div class="mname">Protein · your focus</div><div class="mval num">${Math.round(v)}<small> / ${target}g</small></div></div>
      <div class="mside"><div class="mleft num" style="font-size:14px">${leftTxt}</div><div class="mname num">${Math.round(Math.min(ratio,9.99)*100)}% done</div></div>
    </div>`;
    return `<div class="mtile">${ring}
      <div style="min-width:0"><div class="mname">${m.label}</div><div class="mval num">${Math.round(v)}<small> / ${target}g</small></div><div class="mleft num">${leftTxt}</div></div>
    </div>`;
  }).join("")}</div>`;
}
function suggestCard(t){
  const pGap=Math.round(state.targets.protein-t.protein), cGap=Math.round(state.targets.calories-t.calories);
  const sub = cGap<=0 ? "You've reached today's calories" : pGap>10 ? `Picks to close your ${pGap}g protein gap` : `Balanced picks for your last ${fmt(cGap)} kcal`;
  return `<button class="suggest pressable" data-act="suggest">
    <span class="sg-ico">${ICONS.spark(18)}</span>
    <span class="sg-t">Suggest my next meal<small>${sub}</small></span>${ICONS.chevR(18)}
  </button>`;
}
function deficitCard(t){
  const m=state.maintenance, consumed=t.calories;
  const deficit=m-consumed;                 // + = deficit (loss), − = surplus (gain)
  const surplus=deficit<0;
  const kgDay=Math.abs(deficit)/KCAL_PER_KG, kgWeek=Math.abs(deficit)*7/KCAL_PER_KG;
  const eatenPct=Math.max(0,Math.min(consumed/m,1))*100;
  if(consumed===0){
    return `<div class="card">
      <div class="sec-label">${ICONS.flame(14)} Energy balance<span class="aside num">burn ~${fmt(m)} kcal</span></div>
      <div class="hint">Log a meal to see your deficit and how fast it moves the scale.</div>
    </div>`;
  }
  return `<div class="card">
    <div class="sec-label">${ICONS.flame(14)} Energy balance<span class="aside num">burn ~${fmt(m)} kcal</span></div>
    <div class="bal-head">
      <div class="bal-big num">${surplus?"+":"−"}${fmt(Math.abs(deficit))}<small>kcal ${surplus?"surplus":"deficit"}</small></div>
      <span class="bal-kg num ${surplus&&goal()==="lose"?"over":""}">${surplus?"+":"−"}${wVal(kgWeek).toFixed(2)} ${wUnit()}/wk</span>
    </div>
    <div class="bal-bar ${surplus?"over":""}"><i style="width:${surplus?100:eatenPct}%"></i></div>
    <div class="bal-cap num"><span>Eaten <b>${fmt(consumed)}</b></span><span>${wVal(kgDay).toFixed(2)} ${wUnit()} ${surplus?"gained":"lost"} today</span></div>
    <div class="def-note">The weekly figure assumes every day looks like today. About ${wUnit()==="lb"?"3,500 kcal is 1 lb":"7,700 kcal is 1 kg"} of body weight.</div>
  </div>`;
}
function waterCard(){
  const n=+store.get("water:"+state.date)||0, goalN=state.waterGoal;
  const glasses=Array.from({length:Math.max(goalN,n)},(_,i)=>`<span class="glass ${i<n?"full":""}"></span>`).join("");
  return `<div class="card">
    <div class="water">
      <div class="water-info">
        <div class="sec-label" style="margin-bottom:4px">${ICONS.drop(14)} Water</div>
        <div class="water-v num">${n}<small> / ${goalN} glasses · ${+(n*0.25).toFixed(2)} L</small></div>
        <div class="water-glasses" aria-label="${n} of ${goalN} glasses">${glasses}</div>
      </div>
      <button class="round-btn pressable" data-act="water" data-d="-1" aria-label="Remove a glass" ${n<=0?"disabled":""}>${ICONS.minus(18)}</button>
      <button class="round-btn solid pressable" data-act="water" data-d="1" aria-label="Add a glass">${ICONS.plus(18)}</button>
    </div>
  </div>`;
}

function renderToday(){
  const t=totalsOf(state.day);
  const isToday=state.date===todayKey();

  const mealChips = state.meals.map(m=>{ const tt=mealSum(m); return `<button class="fav-chip meal-chip pressable" data-act="mealAdd" data-id="${esc(m.id)}" aria-label="Add ${esc(m.name)}">
        <span class="fplus">${ICONS.stack(15)}</span>
        <span><span class="fn">${esc(m.name)}</span><span class="fc num">${m.items.length} ${m.items.length===1?"item":"items"} · ${Math.round(tt.calories)} kcal</span></span>
      </button>`; }).join("");
  const favHtml = (state.favorites.length || state.meals.length) ? `
    <div class="block-head"><span class="bt">Quick add</span><span class="bs">${state.meals.length&&state.favorites.length?"Saved meals and favourites":state.meals.length?"Your saved meals":"Your favourites"}</span></div>
    <div class="fav-scroll">${mealChips}${state.favorites.map((f,i)=>
      `<button class="fav-chip pressable" data-act="favAdd" data-i="${i}" aria-label="Add ${esc(f.name)}">
        <span class="fplus">${ICONS.plus(15)}</span>
        <span><span class="fn">${esc(f.name.split("(")[0].trim())}</span><span class="fc num">${Math.round(f.calories)} kcal · ${Math.round(f.protein)}g protein</span></span>
      </button>`).join("")}
    </div>` : "";

  const prevKey=dayShift(state.date,-1);
  const copyHtml = (!dayHasFood(state.day) && dayHasFood(store.get("day:"+prevKey)))
    ? `<button class="copy-day pressable" data-act="copyPrev">${ICONS.copy(16)} Copy ${isToday?"yesterday's":"the previous day's"} meals</button>` : "";

  const mealsHtml = MEALS.map(m=>{
    const items=state.day[m.key];
    const cals=Math.round(items.reduce((s,i)=>s+i.calories,0));
    const prot=Math.round(items.reduce((s,i)=>s+i.protein,0));
    const body = items.length===0
      ? `<button class="empty-add pressable" data-act="add" data-meal="${m.key}">${ICONS.plus(15)} Add ${m.label.toLowerCase()}</button>`
      : items.map(it=>`<button class="fitem pressable" data-act="edit" data-meal="${m.key}" data-id="${esc(it.id)}" aria-label="Edit ${esc(it.name)}">
          <span class="fi-info"><span class="fi-name" style="display:block">${esc(it.name)}${isFav(it)?`<span class="fi-star">${ICONS.starFill(13)}</span>`:""}</span>
            <span class="fi-meta num" style="display:block">${esc(it.qtyLabel)} · C${round(it.carbs)} F${round(it.fats)}</span></span>
          <span class="fi-kcal num">${Math.round(it.calories)} kcal<small>${round(it.protein)}g protein</small></span>
        </button>`).join("")
        + (items.length>=2 ? `<button class="meal-save pressable" data-act="saveMealFrom" data-meal="${m.key}">${ICONS.bookmark(14)} Save as a meal</button>` : "");
    return `<div class="meal">
      <div class="meal-head">
        <button class="meal-tap pressable" data-act="add" data-meal="${m.key}">
          <span class="meal-dot" style="background:${m.color}"></span>
          <span class="meal-name">${m.label}</span>
          <span class="meal-kcal num">${items.length?`${cals} kcal · ${prot}g P`:""}</span>
        </button>
        <button class="meal-add pressable" data-act="add" data-meal="${m.key}" aria-label="Add to ${m.label}">${ICONS.plus(19)}</button>
      </div>
      <div class="meal-body">${body}</div>
    </div>`;
  }).join("");

  document.getElementById("view").innerHTML = `
    ${topbar()}
    ${weekStrip()}
    <div class="day-head">
      <div><div class="eyebrow">${esc(greeting())}</div><div class="h-title">${esc(dateLabel())}</div></div>
      ${isToday?"":`<button class="back-today pressable" data-act="goToday">Back to today</button>`}
    </div>
    ${setupNudge()}
    ${plateHero(t)}
    ${macroTiles(t)}
    ${suggestCard(t)}
    ${favHtml}
    <div class="block-head"><span class="bt">Meals</span><span class="bs num">${fmt(t.calories)} kcal · ${Math.round(t.protein)}g protein</span></div>
    ${copyHtml}
    <div class="meals">${mealsHtml}</div>
    <div class="stack" style="margin-top:12px">
      ${waterCard()}
      ${deficitCard(t)}
    </div>
  `;

  const di=document.getElementById("dateInput");
  if(di) di.addEventListener("change", e=>{ if(e.target.value && e.target.value<=todayKey()){ state.date=e.target.value; loadDay(); render(); } });
}

/* ───────────────── RENDER: Trends ───────────────── */
function getWeek(){
  const days=[];
  for(let i=6;i>=0;i--){
    const d=new Date(); d.setDate(d.getDate()-i);
    const key=fmtKey(d);
    const day=store.get("day:"+key)||emptyDay();
    const t=totalsOf(day);
    days.push({key, label:d.toLocaleDateString(undefined,{weekday:"short"}), ...t, logged:t.calories>0});
  }
  return days;
}
function pageHead(eyebrow, title){
  return `${topbar()}<div class="day-head"><div><div class="eyebrow">${esc(eyebrow)}</div><div class="h-title">${esc(title)}</div></div></div>`;
}
function renderTrends(){
  const week=getWeek();
  const logged=week.filter(d=>d.logged);
  const avg=k=> logged.length?Math.round(logged.reduce((s,d)=>s+d[k],0)/logged.length):0;
  const tgtC=state.targets.calories, tgtP=state.targets.protein;
  const maxCal=Math.max(tgtC*1.15,...week.map(d=>d.calories),1);
  const H=108, tk=todayKey();

  let inner;
  if(logged.length===0){
    inner=`<div class="empty-screen"><div class="ei">${ICONS.trends(30)}</div>
      <div class="et">No meals logged this week</div>
      <div class="es">Log meals on Today and your weekly picture builds here.</div></div>`;
  } else {
    const bars=week.map(d=>{
      const h=d.calories>0?Math.max(6,(d.calories/maxCal)*H):6;
      const over=d.calories>tgtC*1.05, near=d.calories>=tgtC*0.9&&!over;
      const col=!d.logged?"var(--track)":over?"var(--over)":near?"var(--protein)":"var(--ink)";
      return `<div class="col ${d.key===tk?"today":""}">
        <div class="cv num">${d.logged?fmt(d.calories):""}</div>
        <div class="barwrap"><div class="tgtline" style="bottom:${(tgtC/maxCal)*H}px"></div><div class="bar" style="height:${h}px;background:${col}"></div></div>
        <div class="cd">${d.label.slice(0,2)}</div>
      </div>`;
    }).join("");
    const hitDays=week.filter(d=>d.protein>=tgtP*0.9).length;
    const pdots=week.map(d=>{
      const r=d.protein/tgtP, hit=r>=0.9;
      return `<div class="pdot"><span class="pd">${ringMini(38,4,r,hit?"var(--protein)":"var(--carbs)")}${hit?`<span style="position:relative;color:var(--protein-ink)">${ICONS.check(15)}</span>`:""}</span>
        <span class="pv num">${d.logged?Math.round(d.protein):"–"}</span><span class="pl">${d.label.slice(0,2)}</span></div>`;
    }).join("");
    inner=`
      <div class="tstats">
        <div class="tstat dark"><div class="v num">${fmt(avg("calories"))}</div><div class="l">avg kcal a day</div></div>
        <div class="tstat"><div class="v num" style="color:var(--protein-ink)">${avg("protein")}<small>g</small></div><div class="l">avg protein</div></div>
        <div class="tstat"><div class="v num">${streak()}</div><div class="l">day streak</div></div>
      </div>
      <div class="card" style="margin-top:12px">
        <div class="sec-label">Calories<span class="aside num">target ${fmt(tgtC)}</span></div>
        <div class="chartwrap">${bars}</div>
        <div class="legend">
          <span class="leg"><span class="dot" style="background:var(--protein)"></span>On target</span>
          <span class="leg"><span class="dot" style="background:var(--ink)"></span>Under</span>
          <span class="leg"><span class="dot" style="background:var(--over)"></span>Over</span>
        </div>
      </div>
      <div class="card">
        <div class="sec-label">Protein<span class="aside num">hit ${hitDays} of 7 days · target ${tgtP}g</span></div>
        <div class="pdots">${pdots}</div>
      </div>`;
  }
  document.getElementById("view").innerHTML = `
    ${pageHead(`Last 7 days · ${logged.length} of 7 logged`, "Trends")}
    ${inner}
    ${weightCard()}`;
}
function weightCard(){
  const w=store.get("weights")||{};
  const keys=Object.keys(w).sort().slice(-30);
  const u=wUnit(), pts=keys.map(k=>({k, v:round(wVal(+w[k]))}));
  const todayV=w[todayKey()]?round(wVal(+w[todayKey()])):"";
  let chart="", now="";
  if(pts.length>=1){
    const last=pts[pts.length-1].v;
    const change=pts.length>=2?round(last-pts[0].v):0;
    now=`<div class="wt-now"><span class="v num">${last}<small> ${u}</small></span>
      ${pts.length>=2?`<span class="delta num ${change>0?"up":""}">${change>0?"+":change<0?"−":""}${Math.abs(change)} ${u}</span>`:""}</div>`;
  }
  if(pts.length>=2){
    const vs=pts.map(p=>p.v), lo=Math.min(...vs), hi=Math.max(...vs), span=(hi-lo)||1;
    const W=300,H=90, step=W/(pts.length-1);
    const xy=pts.map((p,i)=>[i*step, H-8-((p.v-lo)/span)*(H-20)]);
    const line=xy.map(([x,y],i)=>`${i?"L":"M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
    const area=`${line} L${W} ${H} L0 ${H} Z`;
    const [lx,ly]=xy[xy.length-1];
    chart=`<svg class="wt-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="wtg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9BDB2A" stop-opacity=".35"/><stop offset="1" stop-color="#9BDB2A" stop-opacity="0"/></linearGradient></defs>
        <path d="${area}" fill="url(#wtg)"/>
        <path d="${line}" fill="none" style="stroke:var(--ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
        <circle cx="${lx}" cy="${ly}" r="4" style="fill:var(--lime);stroke:var(--ink)" stroke-width="2" vector-effect="non-scaling-stroke"/>
      </svg>
      <div class="wt-meta num"><span>${new Date(pts[0].k+"T00:00").toLocaleDateString(undefined,{day:"numeric",month:"short"})}</span><span>${pts.length} weigh-ins</span><span>Today</span></div>`;
  } else {
    chart=`<div class="hint" style="margin-top:4px">Log your weight a couple of times a week to see the trend here.</div>`;
  }
  return `<div class="card">
    <div class="sec-label">${ICONS.scale(14)} Weight</div>
    ${now}${chart}
    <div class="wt-row" style="margin:16px 0 0">
      <div class="field"><label for="wtIn">Today's weight (${u})</label><input id="wtIn" type="number" inputmode="decimal" step="0.1" min="${u==="lb"?44:20}" max="${u==="lb"?880:400}" value="${todayV}"></div>
      <button class="wt-save pressable" data-act="saveWeight">Save</button>
    </div>
  </div>`;
}

/* ───────────────── RENDER: Review (end of day) ───────────────── */
function dayScore(t){
  const T=state.targets;
  const pPct=t.protein/T.protein, cPct=t.calories/T.calories, fibPct=t.fiber/T.fiber;
  let cal;
  if(cPct>=0.85 && cPct<=1.05) cal=40;
  else if(cPct<0.85) cal=40*Math.max(0,1-(0.85-cPct)/0.45);
  else cal=40*Math.max(0,1-(cPct-1.05)/0.3);
  return Math.round(Math.min(pPct,1)*40 + cal + Math.min(fibPct,1)*20);
}
function buildSummary(t){
  const T=state.targets;
  const pPct=t.protein/T.protein, cPct=t.calories/T.calories, fibPct=t.fiber/T.fiber;
  const proteinHit=pPct>=0.9, calUnder=cPct<0.6, calOver=cPct>1.08;
  let verdict;
  if(calUnder) verdict={big:"Fuel up",sub:"You're well under target. Eat a bit more to recover and protect muscle."};
  else if(calOver && !proteinHit) verdict={big:"Over today",sub:"A little over on calories. Tomorrow is a fresh start."};
  else if(proteinHit && !calOver) verdict={big:"Strong day",sub:"You hit your protein and stayed on target. Days like this add up."};
  else if(!proteinHit && !calOver) verdict={big:"Push protein",sub:"Calories looked good. Nudge protein higher tomorrow to hold on to muscle."};
  else verdict={big:"Solid day",sub:"A balanced day overall. Keep the streak going."};

  const diff=Math.round(T.calories-t.calories);
  let pace;
  if(t.calories===0) pace="";
  else if(goal()!=="lose") pace = diff>=-150 ? "On pace for your goal" : "Above target today";
  else if(diff>=250) pace="Strong deficit";
  else if(diff>=-150) pace="On pace for your goal";
  else pace="Lighter deficit today";

  const grades=MACROS.map(m=>{
    const v=t[m.key], target=T[m.key], r=v/target;
    let stat,col,bg;
    if(r>=0.9&&r<=1.1){stat="On target";col="var(--good)";bg="var(--good-soft)";}
    else if(r<0.9){stat=`${Math.round((1-r)*100)}% under`;col="var(--muted)";bg="var(--field)";}
    else {stat=`${Math.round((r-1)*100)}% over`;col="var(--over-ink)";bg="var(--over-soft)";}
    return {m,v,target,r,stat,col,bg};
  });

  const mealCals=MEALS.map(m=>({m, cal:state.day[m.key].reduce((s,i)=>s+i.calories,0)}));
  const totalCal=mealCals.reduce((s,x)=>s+x.cal,0)||1;

  const all=[];
  MEALS.forEach(m=> state.day[m.key].forEach(it=> all.push({...it, meal:m.label})));
  const top=all.sort((a,b)=>b.calories-a.calories).slice(0,3);

  return {verdict, diff, pace, grades, mealCals, totalCal, top, fibPct, proteinHit, score:dayScore(t)};
}
function renderSummary(){
  const t=totalsOf(state.day);
  if(t.calories===0){
    document.getElementById("view").innerHTML=`
      ${pageHead(dateLabel(), "Daily review")}
      <div class="empty-screen"><div class="ei">${ICONS.summary(30)}</div>
        <div class="et">Nothing logged yet</div>
        <div class="es">Log a few meals and your review shows up here: a day score, your balance and what to change tomorrow.</div></div>`;
    return;
  }
  const s=buildSummary(t);
  const consumed=Math.round(t.calories);

  const gradesHtml=s.grades.map(g=>`
    <div class="macro-grade">
      <span class="mring" style="position:relative;width:40px;height:40px;display:grid;place-items:center;flex-shrink:0">${ringMini(40,4,g.r,g.r>1.1?"var(--over)":g.m.color)}<span style="position:relative;font-size:12px;font-weight:700;color:${g.m.ink}">${g.m.label[0]}</span></span>
      <div class="mg-info"><div class="mg-name">${g.m.label}</div><div class="mg-val num">${round(g.v)} of ${g.target}g</div></div>
      <span class="mg-stat" style="color:${g.col};background:${g.bg}">${g.stat}</span>
    </div>`).join("");

  const distSeg=s.mealCals.filter(x=>x.cal>0).map(x=>
    `<div class="dist-seg" style="width:${x.cal/s.totalCal*100}%;background:${x.m.color}"></div>`).join("");
  const legend=s.mealCals.filter(x=>x.cal>0).map(x=>
    `<span class="leg"><span class="dot" style="background:${x.m.color}"></span>${x.m.label} <span class="num" style="color:var(--muted)">${Math.round(x.cal/s.totalCal*100)}%</span></span>`).join("");

  const topHtml=s.top.map((it,i)=>`
    <div class="contrib">
      <span class="rank">${i+1}</span>
      <span class="cn">${esc(it.name)}<span class="cm">${esc(it.meal)} · ${round(it.protein)}g protein</span></span>
      <span class="cc num">${Math.round(it.calories)} kcal</span>
    </div>`).join("");

  let insight;
  if(s.proteinHit && s.fibPct>=0.8) insight="Protein and fiber both on point. That helps recovery and keeps you full through a deficit.";
  else if(!s.proteinHit) insight=`You're ${Math.round((1-t.protein/state.targets.protein)*100)}% short on protein. A scoop of whey or 150 g of paneer would close the gap.`;
  else if(s.fibPct<0.7) insight="Fiber is a little low. A guava, some chia or extra vegetables tomorrow will help digestion and fullness.";
  else insight="Consistent days like this are what move the scale. Keep it up.";

  const m=state.maintenance, def=m-t.calories, sp=def<0;
  const kd=Math.abs(def)/KCAL_PER_KG, kw=Math.abs(def)*7/KCAL_PER_KG, col=sp?"var(--over-ink)":"var(--good)";

  document.getElementById("view").innerHTML=`
    ${pageHead(dateLabel(), "Daily review")}

    <section class="verdict">
      <div class="score">${ringMini(104,9,s.score/100,"var(--lime)","var(--plate-track)")}<div class="sv num">${s.score}<small>day score</small></div></div>
      <div><div class="vbig">${s.verdict.big}</div><div class="vsub">${s.verdict.sub}</div></div>
    </section>

    <div class="balance" style="margin-top:12px">
      <div class="bcard"><div class="bl">Eaten</div><div class="bv num">${fmt(consumed)}</div><div class="bx num">of ${fmt(state.targets.calories)} kcal</div></div>
      <div class="bcard"><div class="bl">${s.diff>=0?"Under target":"Over target"}</div>
        <div class="bv num" style="color:${s.diff>=0?"var(--good)":"var(--over-ink)"}">${s.diff>=0?"−":"+"}${fmt(Math.abs(s.diff))}</div>
        <div class="bx">${s.pace}</div></div>
    </div>

    <div class="card">
      <div class="sec-label">${ICONS.flame(14)} ${sp?"Weight-gain estimate":"Weight-loss estimate"}<span class="aside num">vs ~${fmt(m)} burn</span></div>
      <div class="def-stats">
        <div class="def-cell"><div class="def-v num" style="color:${col}">${fmt(Math.abs(def))}</div><div class="def-l">${sp?"surplus kcal":"deficit kcal"}</div></div>
        <div class="def-cell"><div class="def-v num" style="color:${col}">${wVal(kd).toFixed(2)}<span class="def-u">${wUnit()}</span></div><div class="def-l">${sp?"gain today":"loss today"}</div></div>
        <div class="def-cell"><div class="def-v num" style="color:${col}">${wVal(kw).toFixed(2)}<span class="def-u">${wUnit()}</span></div><div class="def-l">${sp?"gain a week":"loss a week"}</div></div>
      </div>
    </div>

    <div class="card"><div class="sec-label">Macro report</div>${gradesHtml}</div>

    <div class="card">
      <div class="sec-label">Where your calories came from</div>
      <div class="dist-bar">${distSeg}</div>
      <div class="legend">${legend}</div>
    </div>

    <div class="card"><div class="sec-label">${ICONS.trophy(14)} Biggest contributors</div>${topHtml}</div>

    <div class="insight">${ICONS.bulb(19)}<span>${insight}</span></div>
  `;
}

/* ───────────────── your details → your plan (setup + Profile) ─────────────────
   People type only what they know about themselves. plan.js does the maths. */
let settingsTab=null;                       // decided the first time Profile opens
const BLANK_PROFILE={sex:"", age:"", height:"", weight:"", activity:"", goal:"", pace:"moderate"};
let draft={...BLANK_PROFILE};               // facts in cm and kg
let typed={};                               // what's in the boxes, in the units the person chose
const FIELDS=["goal","sex","age","height","weight","activity"];

function fillTyped(){
  const cm=+draft.height, kg=+draft.weight, inches=Math.round(cm/2.54);
  typed.cm=cm?round(cm):""; typed.ft=cm?Math.floor(inches/12):""; typed.inch=cm?inches%12:"";
  typed.wt=kg?round(wVal(kg,typed.u.w)):"";
}
function readTyped(k){
  if(k==="cm") draft.height=typed.cm;
  if(k==="ft"||k==="inch") draft.height = typed.ft===""&&typed.inch==="" ? "" : round((+typed.ft||0)*30.48+(+typed.inch||0)*2.54);
  if(k==="wt") draft.weight = typed.wt==="" ? "" : wKg(+typed.wt, typed.u.w);
}
function startDraft(){
  draft={...BLANK_PROFILE, ...MacroPlan.fromProfile(state.profile)};
  if(state.profile){                        // start from the latest weigh-in, not the weight from setup day
    const w=store.get("weights")||{}, last=Object.keys(w).sort().pop();
    if(last && +w[last]>0) draft.weight=+w[last];
  }
  typed={u:{...(state.profile?{h:guessUnits().h,w:"kg"}:guessUnits()), ...(store.get("units")||{})}};
  fillTyped();
}

const ICON_GOAL=()=>({lose:ICONS.trendDown(20), maintain:ICONS.minus(20), gain:ICONS.trophy(20)});
const ACT_OPTS=[
  ["sedentary","Mostly sitting","Desk job or driving, little exercise"],
  ["light","Lightly active","Exercise 1 or 2 days a week, or on your feet part of the day"],
  ["moderate","Active","Exercise 3 to 5 days a week, or on your feet most of the day"],
  ["very","Very active","Hard training 6 or 7 days a week, or physical work all day"]];
const errBox = k => `<div class="ferr" id="err_${k}" role="alert"></div>`;
function choiceRow(key, opts, cls=""){
  return `<div class="choice-grid ${cls}" role="radiogroup">${opts.map(([v,l,s])=>
    `<button type="button" class="choice ${draft[key]===v?"on":""}" role="radio" aria-checked="${draft[key]===v}" data-pf="${key}" data-v="${v}">${l}${s?`<small class="num">${s}</small>`:""}</button>`).join("")}</div>`;
}
function optList(key, opts){
  return `<div class="opt-list" role="radiogroup">${opts.map(([v,t,s,ic])=>
    `<button type="button" class="opt pressable ${draft[key]===v?"on":""}" role="radio" aria-checked="${draft[key]===v}" data-pf="${key}" data-v="${v}">
      <span class="oi">${ic}</span><span><span class="ot" style="display:block">${t}</span><span class="os" style="display:block">${s}</span></span>
    </button>`).join("")}</div>${errBox(key)}`;
}
function unitSwitch(k, opts){
  return `<span class="unit-sw" role="group" aria-label="Unit">${opts.map(([v,l])=>`<button type="button" class="${typed.u[k]===v?"on":""}" aria-pressed="${typed.u[k]===v}" data-unit="${k}" data-v="${v}">${l}</button>`).join("")}</span>`;
}
function bodyFields(){
  const inp=(id,k,label,mode,unit)=>`<span class="uin"><input id="${id}" type="number" inputmode="${mode}" min="0" step="any" data-ty="${k}" value="${typed[k]}" aria-label="${label}"><i>${unit}</i></span>`;
  return `<div class="field"><label>Sex, for the calorie formula</label></div>
    ${choiceRow("sex",[["female","Female"],["male","Male"],["other","Rather not say"]])}${errBox("sex")}
    <div class="field"><label for="pf_age">Age</label>
      <span class="uin"><input id="pf_age" type="number" inputmode="numeric" min="18" max="100" data-pn="age" value="${draft.age}"><i>years</i></span>${errBox("age")}</div>
    <div class="field"><div class="flab"><label for="${typed.u.h==="ft"?"pf_ft":"pf_cm"}">Height</label>${unitSwitch("h",[["ft","ft"],["cm","cm"]])}</div>
      ${typed.u.h==="ft"?`<div class="grid2">${inp("pf_ft","ft","Height, feet","numeric","ft")}${inp("pf_in","inch","Height, inches","decimal","in")}</div>`:inp("pf_cm","cm","Height in centimetres","decimal","cm")}${errBox("height")}</div>
    <div class="field"><div class="flab"><label for="pf_wt">Weight</label>${unitSwitch("w",[["kg","kg"],["lb","lb"]])}</div>
      ${inp("pf_wt","wt",`Weight in ${typed.u.w==="lb"?"pounds":"kilograms"}`,"decimal",typed.u.w)}${errBox("weight")}</div>`;
}
function profileForm(){
  return `${bodyFields()}
    <div class="field" style="margin-top:12px"><label for="pf_act">How active are you?</label>
      <select id="pf_act" data-ps="activity">
        ${draft.activity?"":`<option value="" selected disabled>Pick the closest one</option>`}
        ${ACT_OPTS.map(([v,l,s])=>`<option value="${v}" ${draft.activity===v?"selected":""}>${l}: ${s.charAt(0).toLowerCase()+s.slice(1)}</option>`).join("")}
      </select>${errBox("activity")}</div>
    <div class="field"><label>Goal</label></div>
    ${choiceRow("goal",[["lose","Lose weight"],["maintain","Maintain"],["gain","Build muscle"]])}${errBox("goal")}`;
}
/* Shows what's wrong next to each box. True when these fields are all fine. */
function showErrors(root, keys){
  const e=MacroPlan.check(draft); let first=null;
  keys.forEach(k=>{ const el=root.querySelector("#err_"+k); if(!el) return; el.textContent=e[k]||""; if(e[k]&&!first) first=el; });
  if(first){
    first.scrollIntoView({block:"center",behavior:"smooth"});
    first.closest(".field")?.querySelector("input")?.focus({preventScroll:true});
  }
  return !keys.some(k=>e[k]);
}
function bindForm(root, rerender, onPick){
  const clear=k=>{ const el=root.querySelector("#err_"+k); if(el) el.textContent=""; };
  root.querySelectorAll("[data-pf]").forEach(b=>b.addEventListener("click",()=>{
    const k=b.dataset.pf; draft[k]=b.dataset.v; clear(k);
    b.parentElement.querySelectorAll("[data-pf]").forEach(x=>{ const on=x===b; x.classList.toggle("on",on); x.setAttribute("aria-checked",on); });
    if(onPick) onPick(k);
  }));
  root.querySelectorAll("[data-pn]").forEach(i=>i.addEventListener("input",()=>{ draft[i.dataset.pn]=i.value; clear(i.dataset.pn); if(onPick) onPick(i.dataset.pn); }));
  root.querySelectorAll("[data-ty]").forEach(i=>i.addEventListener("input",()=>{ const k=i.dataset.ty; typed[k]=i.value; readTyped(k); const f=k==="wt"?"weight":"height"; clear(f); if(onPick) onPick(f); }));
  root.querySelectorAll("[data-ps]").forEach(i=>i.addEventListener("change",()=>{ draft[i.dataset.ps]=i.value; clear(i.dataset.ps); }));
  root.querySelectorAll("[data-unit]").forEach(b=>b.addEventListener("click",()=>{
    if(typed.u[b.dataset.unit]===b.dataset.v) return;
    typed.u[b.dataset.unit]=b.dataset.v; fillTyped(); rerender();
  }));
}

/* ── the plan: what we worked out, why, and room to change it ── */
const PLAN_UI={adjust:false};
function planBody(prev){
  const opts=MacroPlan.paces(draft);
  if(opts.length && !opts.some(o=>o.pace===draft.pace)) draft.pace="moderate";
  const r=MacroPlan.plan(draft), n=r.notes, u=typed.u.w;
  const rate=kg=>{ const v=Math.abs(wVal(kg,u)); return `${v<0.095?v.toFixed(2):String(Math.round(v*(u==="lb"?10:20))/(u==="lb"?10:20))} ${u}`; };
  const gap=Math.abs(Math.round(r.gap/10)*10);
  const sum = gap<50 ? "Eating about the same keeps you steady."
    : r.gap>0 ? `Eating about ${fmt(gap)} less should take off roughly ${rate(r.weeklyKg)} a week.`
    : `Eating about ${fmt(gap)} more should add roughly ${rate(r.weeklyKg)} a week.`;
  const note = n.underweight ? "You're already light for your height, so this plan keeps you steady instead of cutting calories. If you want to lose more, speak to a doctor first."
    : n.noDeficit ? `Your body burns close to the least you should eat, so food alone won't shift much. Moving more will help more than eating less.`
    : n.atFloor && !+draft.caloriesOwn ? `We don't go below ${fmt(r.floor)} kcal a day, because less than that makes it hard to get enough nutrients.`
    : n.slowed && draft.pace==="faster" ? "We've eased this a little. Losing more than 1% of your weight a week tends to cost muscle." : "";
  const food=name=>FOODS.find(f=>f.name===name), dal=food("Moong Dal (1 bowl)"), pan=food("Paneer");
  const per=round(r.perKg), kgWord=u==="lb"?`${Math.round(r.perKg/LB*100)/100} g for each lb`:`${per} g for each kg`;
  const pWhy = r.ownProtein ? `Your own number. We'd suggest ${r.suggestedProtein} g.`
    : `${n.weightCapped?`Based on your height and weight`:`${kgWord} you weigh`}${r.goal==="lose"?", so you lose fat and keep muscle":r.goal==="gain"?", which is what muscle needs to grow":", to keep the muscle you have"}. A bowl of moong dal has about ${dal.p} g, 100 g of paneer about ${pan.p} g.`;
  const rows=[["protein","Protein",pWhy],["carbs","Carbs","Your main fuel: roti, rice, fruit."],["fats","Fats","For hormones and feeling full: ghee, oil, nuts."],["fiber","Fiber","Good for digestion: dal, vegetables, fruit."]];
  const step=(k,l,v,unit,lo,hi)=>`<div class="adj-row"><span>${l}</span>
      <button type="button" class="round-btn pressable" data-adj="${k}" data-d="-1" aria-label="Less ${l.toLowerCase()}" ${v<=lo?"disabled":""}>${ICONS.minus(18)}</button>
      <b class="num" aria-live="polite">${fmt(v)}<small> ${unit}</small></b>
      <button type="button" class="round-btn pressable" data-adj="${k}" data-d="1" aria-label="More ${l.toLowerCase()}" ${v>=hi?"disabled":""}>${ICONS.plus(18)}</button></div>`;
  const changed=!!(+draft.caloriesOwn||+draft.proteinOwn);
  return `
    <div class="ob-result">
      <div class="rk">Eat about</div>
      <div class="rv num">${fmt(r.calories)}<small>kcal a day</small></div>
      <div class="rx num">You burn about ${fmt(Math.round(r.tdee/10)*10)} a day. ${sum}</div>
      ${prev?`<div class="rx rp num">Your targets now: ${fmt(prev.calories)} kcal and ${Math.round(prev.protein)} g protein.</div>`:""}
    </div>
    ${note?`<div class="ob-note">${ICONS.bulb(17)}<span>${note}</span></div>`:""}
    ${opts.length>1&&!+draft.caloriesOwn?`<div class="field" style="margin-top:14px"><label>Speed. Steady suits most people.</label></div>
      ${choiceRow("pace",opts.map(o=>[o.pace,{gentle:"Gentle",moderate:"Steady",faster:"Faster"}[o.pace],`${rate(o.weeklyKg)} a week`]),opts.length===2?"two":"")}`:""}
    <div class="why-list">${rows.map(([k,l,w])=>`<div class="why ${k==="protein"?"hero":""}"><span class="dot" style="background:${MACRO_BY[k].color}"></span>
      <span class="wt"><b>${l}</b><small>${w}</small></span><b class="wv num">${r[k]}<small> g</small></b></div>`).join("")}</div>
    ${PLAN_UI.adjust?`<div class="adj"><div class="adj-h">Change your numbers</div>
      ${step("calories","Calories",r.calories,"kcal",r.floor,r.maxCalories)}
      ${step("protein","Protein",r.protein,"g",r.minProtein,r.maxProtein)}
      <p class="hint">Carbs and fats adjust to fit.</p>
      ${changed?`<button type="button" class="btn-ghost pressable" data-adj="reset">${ICONS.rotate(13)} Back to what we worked out</button>`:""}</div>`
      :`<button type="button" class="btn-ghost pressable" data-adj="open">Have your own numbers? Change them</button>`}
    <p class="ob-fine">Estimates for healthy adults, not medical advice. If you're pregnant, breastfeeding or have a condition such as kidney disease or diabetes, ask your doctor for your numbers.</p>`;
}
function bindPlan(root, rerender){
  root.querySelectorAll('[data-pf="pace"]').forEach(b=>b.addEventListener("click",()=>{ draft.pace=b.dataset.v; rerender(); }));
  root.querySelectorAll("[data-adj]").forEach(b=>b.addEventListener("click",()=>{
    const k=b.dataset.adj, d=+b.dataset.d, r=MacroPlan.plan(draft);
    if(k==="open") PLAN_UI.adjust=true;
    else if(k==="reset"){ delete draft.caloriesOwn; delete draft.proteinOwn; }
    else if(k==="calories") draft.caloriesOwn=Math.min(r.maxCalories,Math.max(r.floor,(d>0?Math.floor(r.calories/50)+1:Math.ceil(r.calories/50)-1)*50));
    else if(k==="protein") draft.proteinOwn=Math.round(Math.min(r.maxProtein,Math.max(r.minProtein,r.protein+d*5))/draft.weight*1e4)/1e4;
    rerender(k==="open"?".adj":null);
    if(d) root.querySelector(`[data-adj="${k}"][data-d="${d}"]`)?.focus({preventScroll:true});
  }));
}
/* Save the details, the targets and today's weight in one go. */
function applyPlan(d, extra={}){
  const r=MacroPlan.plan(d);
  const prof={sex:d.sex, age:+d.age, height:+d.height, weight:+d.weight, activity:d.activity, goal:r.goal, pace:d.pace||"moderate"};
  if(+d.proteinOwn) prof.proteinOwn=+d.proteinOwn;
  state.profile=prof;
  state.targets={calories:r.calories,protein:r.protein,carbs:r.carbs,fats:r.fats,fiber:r.fiber};
  state.maintenance=r.tdee;
  store.setAll({profile:prof, targets:state.targets, maintenance:r.tdee, ...extra});
}
function saveDraftPlan(extra={}){
  const w={...(store.get("weights")||{})}, last=Object.keys(w).sort().pop();
  if(!last || Math.abs(+w[last]-draft.weight)>0.05){ w[todayKey()]=+draft.weight; extra={...extra, weights:w}; }
  applyPlan(draft, {...extra, units:typed.u});
}

/* First run: three short questions, then the plan. */
const SETUP_KEY=NS+"setup";                 // unfinished answers, kept on this device until setup is done
function openOnboarding(){
  startDraft(); PLAN_UI.adjust=false;
  let step=0, timer=null;
  const STEPS=4, me=(state.user&&state.user.email)||"";
  try{ const s=JSON.parse(localStorage.getItem(SETUP_KEY)||"null");
    if(s && s.me===me && !state.profile){ draft={...draft,...s.draft}; typed.u={...typed.u,...s.u}; fillTyped(); step=Math.min(+s.step||0,STEPS-1); } }catch(e){}
  const keep=()=>{ try{ localStorage.setItem(SETUP_KEY,JSON.stringify({me,draft,u:typed.u,step})); }catch(e){} };
  const drop=()=>{ try{ localStorage.removeItem(SETUP_KEY); }catch(e){} };
  const NEED=[["goal"],["sex","age","height","weight"],["activity"]];
  const okTo=n=>{ const e=MacroPlan.check(draft); return !NEED.slice(0,n).flat().some(k=>e[k]); };
  while(step>0 && !okTo(step)) step--;
  function content(){
    const ic=ICON_GOAL();
    if(step===0) return `<div class="ob-q">What's your goal?</div>
      <p class="ob-lead">Three quick questions, then we work out your calories, protein and the rest for you.</p>
      ${optList("goal",[["lose","Lose fat","Eat a little less than you burn and keep your muscle",ic.lose],["maintain","Stay where I am","Eat about as much as you burn",ic.maintain],["gain","Build muscle","Eat a little more, with extra protein",ic.gain]])}`;
    if(step===1) return `<div class="ob-q">A bit about you</div>
      <p class="ob-lead">This tells us how much your body burns and how much protein it needs. Your best guess is fine.</p>${bodyFields()}`;
    if(step===2) return `<div class="ob-q">How active are you?</div>
      <p class="ob-lead">Think of a normal week. If you're between two, pick the lower one.</p>
      ${optList("activity",ACT_OPTS.map(([v,t,s],i)=>[v,t,s,`<span class="num" style="font-weight:700">${i+1}</span>`]))}`;
    return `<div class="ob-q">Your daily plan</div>
      <p class="ob-lead">Worked out from your answers. You can change it any time in Profile.</p>${planBody()}`;
  }
  function next(){
    clearTimeout(timer);
    if(!showErrors(sheet, NEED[step])) return;
    step++; keep(); mount();
  }
  function skip(){
    clearTimeout(timer); keep(); store.set("onboarded",true); closeSheet(); render();
    if(!store.get("toured")) setTimeout(startTour,380);
  }
  function mount(scrollTo){
    const top=scrollTo!==undefined?sheet.querySelector(".ob-body")?.scrollTop:0;
    sheet.className="sheet tall setup";
    sheet.innerHTML=`<div class="grip"></div><div class="ob">
      <div class="ob-top">
        ${step>0?`<button class="sheet-x pressable" data-ob="back" aria-label="Back">${ICONS.chevL(18)}</button>`:""}
        <div class="ob-progress"><i style="width:${(step+1)/STEPS*100}%"></i></div>
        <span class="ob-step num">${step+1} of ${STEPS}</span>
        <button class="sheet-x pressable" data-ob="skip" aria-label="Skip setup for now">${ICONS.x(18)}</button>
      </div>
      <div class="ob-body">${content()}</div>
      <div class="ob-foot">
        ${step<STEPS-1?`<button class="btn-primary pressable" data-ob="next">${step===STEPS-2?"See my plan":"Continue"} ${ICONS.chevR(17)}</button>`
          :`<button class="btn-primary btn-lime pressable" data-ob="save">${ICONS.check(17)} Start logging</button>`}
        ${step===0?`<button class="btn-ghost pressable" data-ob="skip">Skip for now</button>`:""}
      </div></div>`;
    const body=sheet.querySelector(".ob-body");
    if(top) body.scrollTop=top;
    if(scrollTo) body.querySelector(scrollTo)?.scrollIntoView({block:"center"});
    if(step===STEPS-1) bindPlan(sheet, sel=>{ keep(); mount(sel||null); });
    // One tap answers the single-choice screens; the short pause shows what was picked.
    else bindForm(sheet, ()=>{ keep(); mount(null); }, k=>{ keep(); if(k==="goal"||k==="activity"){ clearTimeout(timer); timer=setTimeout(next,220); } });
    sheet.querySelectorAll('[data-ob="skip"]').forEach(b=>b.addEventListener("click",skip));
    sheet.querySelector('[data-ob="back"]')?.addEventListener("click",()=>{ clearTimeout(timer); step--; keep(); mount(); });
    sheet.querySelector('[data-ob="next"]')?.addEventListener("click",next);
    sheet.querySelectorAll(".ob-body input").forEach(i=>i.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); next(); } }));
    sheet.querySelector('[data-ob="save"]')?.addEventListener("click",()=>{
      saveDraftPlan({onboarded:true}); drop(); closeSheet(); render();
      if(!store.get("toured")) setTimeout(startTour,380); else toast("Your plan is set. Log your first meal");
    });
  }
  runSheetCleanup(); sheetGen++; mount(); scrim.classList.add("on");
}
/* From Profile: show the new numbers next to the current ones, save only if they say so. */
function openPlanSheet(){
  delete draft.caloriesOwn; PLAN_UI.adjust=false;
  const prev={...state.targets}, first=onStandard();
  function mount(scrollTo){
    const top=sheet.querySelector(".ob-body")?.scrollTop||0;
    openSheet(`<div class="grip"></div><div class="ob">
      <div class="sheet-head"><div class="sheet-title">Your new plan</div><button class="sheet-x pressable" data-pl="close" aria-label="Close">${ICONS.x(18)}</button></div>
      <div class="ob-body" style="padding-top:4px">${planBody(first?null:prev)}</div>
      <div class="ob-foot"><button class="btn-primary btn-lime pressable" data-pl="save">${ICONS.check(17)} Use these targets</button>
        <button class="btn-ghost pressable" data-pl="close">Keep what I have</button></div></div>`,"tall");
    const body=sheet.querySelector(".ob-body");
    if(scrollTo!==undefined) body.scrollTop=top;
    if(scrollTo) body.querySelector(scrollTo)?.scrollIntoView({block:"center"});
    bindPlan(sheet, sel=>mount(sel||null));
    sheet.querySelectorAll('[data-pl="close"]').forEach(b=>b.addEventListener("click",closeSheet));
    sheet.querySelector('[data-pl="save"]').addEventListener("click",()=>{
      saveDraftPlan({onboarded:true}); closeSheet(); settingsTab="manual"; render(); document.getElementById("screen").scrollTop=0; toast("New targets saved");
    });
  }
  mount();
}
/* Shown on Today to people who skipped setup: the numbers they see aren't theirs yet. */
function setupNudge(){
  if(!onStandard() || !store.get("onboarded") || store.get("nudgeOff") || state.date!==todayKey()) return "";
  return `<div class="nudge"><button class="nudge-go pressable" data-act="setup"><span class="sg-ico">${ICONS.spark(18)}</span>
    <span class="sg-t">Get your own targets<small>These are standard numbers. Answer three questions and we'll work out yours.</small></span></button>
    <button class="nudge-x" data-act="hideNudge" aria-label="Hide">${ICONS.x(15)}</button></div>`;
}

/* ───────────────── RENDER: Profile (targets + account) ───────────────── */
function savedMealsCard(){
  const list = state.meals.length
    ? `<div class="menu-list">${state.meals.map(m=>`<button class="menu-item pressable" data-act="editMeal" data-id="${esc(m.id)}">
        <span class="mi">${ICONS.stack(16)}</span><span class="mi-t"><span style="display:block">${esc(m.name)}</span><span class="mi-s num">${esc(mealMeta(m))}</span></span>
        <span class="chev">${ICONS.chevR(16)}</span></button>`).join("")}</div>`
    : `<div class="about">Save foods you eat together, like your usual lunch or a home recipe, and log them in one tap. Describe a meal and turn on <b>Save as a meal</b>, or tap <b>Save as a meal</b> under any meal on Today.</div>`;
  return `<div class="card"><div class="sec-label">Saved meals${state.meals.length?`<span class="aside">${state.meals.length}</span>`:""}</div>${list}</div>`;
}
function renderSettings(){
  const T=state.targets;
  if(settingsTab===null){ settingsTab=onStandard()?"calc":"manual"; if(settingsTab==="calc") startDraft(); }
  const tabBtns=`<div class="seg" role="tablist">
    <button class="${settingsTab==="manual"?"on":""}" role="tab" aria-selected="${settingsTab==="manual"}" data-act="stab" data-st="manual">Edit numbers</button>
    <button class="${settingsTab==="calc"?"on":""}" role="tab" aria-selected="${settingsTab==="calc"}" data-act="stab" data-st="calc">Work it out for me</button>
  </div>`;

  let body;
  if(settingsTab==="manual"){
    const rows=[["calories","Calories","kcal","var(--ink)"],["protein","Protein","g","var(--protein)"],["carbs","Carbs","g","var(--carbs)"],["fats","Fats","g","var(--fats)"],["fiber","Fiber","g","var(--fiber)"],["maintenance","You burn about","kcal","var(--faint)"],["water","Water","glasses","var(--water)"]];
    const val=k=>k==="maintenance"?state.maintenance:k==="water"?state.waterGoal:T[k];
    body=`
      ${rows.map(([k,l,u,c])=>`<div class="tgt-row"><label for="tf_${k}"><span class="dot" style="background:${c}"></span>${l}</label>
        <input id="tf_${k}" class="num" type="number" inputmode="decimal" min="0" data-tf="${k}" value="${val(k)}"><span class="u">${u}</span></div>`).join("")}
      <div class="hint" style="margin:10px 0 4px">"You burn about" ${state.profile?"is worked out from your details. ":"is an estimate. "}Your energy balance on Today is measured against it.</div>
      <div id="calCheck" class="num hint" style="text-align:center;margin:8px 0 14px"></div>
      <button class="btn-primary pressable" data-act="saveTargets">${ICONS.check(17)} Save targets</button>
      <button class="btn-ghost pressable" data-act="resetTargets">${ICONS.rotate(13)} ${state.profile?"Go back to the numbers MacroLog worked out":"Reset to standard targets"}</button>`;
  } else {
    body=`<div id="pfBox">${profileForm()}</div>
      <button class="btn-primary pressable" data-act="doRecalc">${ICONS.spark(17)} Work out my targets</button>
      <p class="hint" style="text-align:center;margin-top:12px">You'll see the new numbers before anything changes.</p>`;
  }

  const u=state.user;
  const head = `<div class="card">
      ${u?`<div class="profile-head">
        ${u.picture?`<img class="acct-pic" src="${esc(u.picture)}" alt="" referrerpolicy="no-referrer">`:`<div class="acct-pic acct-fallback">${esc(String(u.name||u.email||"?").charAt(0).toUpperCase())}</div>`}
        <div style="min-width:0"><div class="acct-name">${esc(u.name||"Signed in")}</div><div class="acct-email">${esc(u.email||"")}</div></div>
      </div>`:""}
      <div class="goal-strip" ${u?"":'style="margin-top:0"'}>
        <div class="gs"><b>${onStandard()?"Not set":esc(GOAL_LABEL[goal()])}</b><span>Goal</span></div>
        <div class="gs"><b class="num">${fmt(T.calories)}</b><span>kcal a day</span></div>
        <div class="gs"><b class="num" style="color:var(--protein-ink)">${T.protein}g</b><span>protein</span></div>
      </div>
    </div>`;
  const account = u ? `<div class="card">
      <div class="sec-label">Account</div>
      <div class="menu-list">
        ${u.isOwner?`<a class="menu-item pressable" href="/stats/"><span class="mi">${ICONS.trends(16)}</span>Stats: sign-ups and usage<span class="chev">${ICONS.chevR(16)}</span></a>`:""}
        <button class="menu-item pressable" data-act="tour"><span class="mi">${ICONS.spark(16)}</span>Replay the app tour<span class="chev">${ICONS.chevR(16)}</span></button>
        <a class="menu-item pressable" href="/api/account" download><span class="mi">${ICONS.download(16)}</span>Export my data<span class="chev">${ICONS.chevR(16)}</span></a>
        <button class="menu-item pressable" data-act="logout"><span class="mi">${ICONS.logout(16)}</span>Sign out<span class="chev">${ICONS.chevR(16)}</span></button>
        <button class="menu-item danger pressable" data-act="deleteAcct"><span class="mi">${ICONS.trash(16)}</span>Delete my account and data</button>
      </div>
    </div>` : "";
  document.getElementById("view").innerHTML=`
    ${pageHead("Your goals and account","Profile")}
    ${head}
    <div class="card"><div class="sec-label">Daily targets</div>${tabBtns}${body}</div>
    ${savedMealsCard()}
    ${account}
    <div class="card">
      <div class="sec-label">About MacroLog</div>
      <div class="about">
        <b>Your log is saved to your account</b> and syncs across every device you sign in on. Photo and typed-meal estimates are AI-generated, so check them before saving.
        <div style="margin-top:14px;font-weight:600;color:var(--ink)">Add it to your home screen</div>
        <div class="steps">
          <div class="step"><span class="n"></span><span class="t"><b>iPhone:</b> open in Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>.</span></div>
          <div class="step"><span class="n"></span><span class="t"><b>Android:</b> open in Chrome, tap the <b>⋮</b> menu, then <b>Add to Home screen</b>.</span></div>
        </div>
      </div>
      <div class="foot-links"><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a></div>
    </div>`;

  if(settingsTab==="manual"){
    updateCalCheck();
    document.querySelectorAll("[data-tf]").forEach(inp=>inp.addEventListener("input",updateCalCheck));
  } else {
    const box=document.getElementById("pfBox");
    const rer=()=>{ box.innerHTML=profileForm(); bindForm(box, rer); };
    bindForm(box, rer);
  }
}
function updateCalCheck(){
  const get=k=>parseFloat(document.querySelector(`[data-tf="${k}"]`)?.value)||0;
  const macroCal=get("protein")*4+get("carbs")*4+get("fats")*9;
  const calTgt=get("calories");
  const el=document.getElementById("calCheck");
  if(!el) return;
  el.innerHTML=`Your macros add up to <b style="color:var(--ink2)">${fmt(macroCal)} kcal</b>`+
    (Math.abs(macroCal-calTgt)>60?` · <span style="color:var(--fats-ink)">calorie target is ${fmt(calTgt)}</span>
      <button class="fit-btn pressable" data-act="fitMacros">Fit carbs and fats to ${fmt(calTgt)} kcal</button>`:"");
}

/* ───────────────── master render ───────────────── */
function render(){
  renderTabbar();
  if(state.tab==="today") renderToday();
  else if(state.tab==="trends") renderTrends();
  else if(state.tab==="summary") renderSummary();
  else if(state.tab==="settings") renderSettings();
  placeAd();
  if(typeof fabHint==="function") fabHint();
}


/* ───────────────── guided tour ─────────────────
   A short spotlight walk-through for first-time users (and on demand from Profile).
   Each step dims the screen, lights up one part of Today and explains it in a line or two. */
const TOUR=[
  {t:"Welcome to macrolog", s:"A 30-second tour of where everything is. You can replay it any time from Profile.", hero:true},
  {sel:".fab", t:"Snap a meal", s:"Tap here any time to photograph your plate. We estimate calories and macros, and you check them before saving."},
  {sel:".plate", t:"Your day at a glance", s:"How many calories you have left, against your target and what your body burns."},
  {sel:".mtile.hero-p", t:"Protein comes first", s:"Your protein target is front and centre. Carbs, fats and fiber sit right below it."},
  {sel:".meal-add", t:"Add to a meal", s:"Type or say it, Hinglish welcome: “2 roti, 1 katori dal”. Or scan a packet's barcode, or search 200+ foods. Save meals you repeat for one-tap logging."},
  {sel:".suggest", t:"Not sure what to eat?", s:"We'll suggest foods that close your protein gap without blowing your calories."},
  {sel:".week", t:"Move between days", s:"Tap a day to see or edit it. The ring under each date fills as you log."},
  {sel:".tabbar", t:"Track your progress", s:"Trends shows your week and weight. Review scores each day. Profile holds your targets."},
  {t:"You're all set", s:"Start with your next meal. A photo is the fastest way to log.", final:true},
];
let tourOn=false;
function startTour(){
  if(tourOn) return;
  if(state.tab!=="today"){ state.tab="today"; render(); }
  closeSheet(); tourOn=true;
  const root=document.createElement("div");
  root.className="tour"; root.id="tour"; root.setAttribute("role","dialog"); root.setAttribute("aria-modal","true"); root.setAttribute("aria-label","App tour");
  root.innerHTML=`<div class="tour-hole none"></div><div class="tour-tip center" aria-live="polite"></div>`;
  document.body.appendChild(root);
  const hole=root.querySelector(".tour-hole"), tip=root.querySelector(".tour-tip");
  let i=0;
  function end(){ tourOn=false; store.set("toured",true); root.remove(); window.removeEventListener("resize",place); render(); }
  function place(){
    const st=TOUR[i]; const el=st.sel?document.querySelector(st.sel):null;
    const dots=TOUR.map((_,k)=>`<i class="${k===i?"on":""}"></i>`).join("");
    tip.innerHTML=`${st.hero?`<div class="tt-hero">${logoSVG(52)}</div>`:""}
      <div class="tt-step"><span class="tt-dots">${dots}</span>${!st.hero&&!st.final?`<span class="num">${i} of ${TOUR.length-2}</span>`:""}</div>
      <div class="tt-t">${st.t}</div><div class="tt-s">${st.s}</div>
      <div class="tt-row">
        ${st.final?`<button class="tt-skip pressable" data-tour="done">Explore first</button><button class="tt-next lime pressable" data-tour="snap">${ICONS.camera(16)} Snap my first meal</button>`
        :`<button class="tt-skip pressable" data-tour="skip">${st.hero?"Not now":"Skip tour"}</button><button class="tt-next pressable" data-tour="next">${st.hero?"Show me":"Next"} ${ICONS.chevR(16)}</button>`}
      </div>`;
    if(!el){
      hole.className="tour-hole none"; tip.className="tour-tip center";
      tip.style.top=Math.max(80,(innerHeight-tip.offsetHeight)/2)+"px"; tip.style.removeProperty("--ax");
    } else {
      const r=el.getBoundingClientRect(), pad=6;
      hole.className="tour-hole";
      Object.assign(hole.style,{left:(r.left-pad)+"px",top:(r.top-pad)+"px",width:(r.width+pad*2)+"px",height:(r.height+pad*2)+"px",
        borderRadius:(parseFloat(getComputedStyle(el).borderRadius)>0?getComputedStyle(el).borderRadius:"18px")});
      const th=tip.offsetHeight, below=r.bottom+18+th<innerHeight-8;
      tip.className="tour-tip "+(below?"below":"above");
      tip.style.top=(below? r.bottom+16 : Math.max(8,r.top-16-th))+"px";
      const tr=tip.getBoundingClientRect();
      tip.style.setProperty("--ax", Math.max(24,Math.min(tr.width-24, r.left+r.width/2-tr.left))+"px");
    }
    tip.querySelector('[data-tour="next"]')?.focus({preventScroll:true});
  }
  function go(n){
    i=n; const st=TOUR[i]; const el=st.sel?document.querySelector(st.sel):null;
    if(el && !el.closest(".tabbar") && !el.classList.contains("fab")){
      const sc=document.getElementById("screen"), r=el.getBoundingClientRect();
      sc.scrollTop+= r.top - Math.max(90,(innerHeight-r.height)/2-60);
      setTimeout(place,260);
    } else place();
  }
  root.addEventListener("click",e=>{
    const b=e.target.closest("[data-tour]"); if(!b) return;
    const a=b.dataset.tour;
    if(a==="next") go(i+1);
    else if(a==="skip"||a==="done") end();
    else if(a==="snap"){ end(); openAdd(mealForNow(),"photo"); }
  });
  root.addEventListener("keydown",e=>{ if(e.key==="Escape") end(); if(e.key==="ArrowRight" && !TOUR[i].final) go(i+1); });
  window.addEventListener("resize",place);
  document.getElementById("screen").scrollTop=0;
  go(0);
}
function fabHint(){
  let h=document.getElementById("fabHint");
  const show = state.tab==="today" && state.date===todayKey() && !dayHasFood(state.day) && store.get("toured") && !store.get("hintDone") && !tourOn;
  if(!show){ if(h) h.remove(); return; }
  if(!h){
    h=document.createElement("div"); h.id="fabHint"; h.className="fab-hint"; h.setAttribute("role","note");
    h.innerHTML=`${ICONS.camera(15)} Snap your first meal here <button class="fh-x" aria-label="Hide tip">${ICONS.x(14)}</button>`;
    h.querySelector(".fh-x").addEventListener("click",()=>{ store.set("hintDone",true); h.remove(); });
    document.body.appendChild(h);
  }
}

/* ───────────────── sheets ───────────────── */
const scrim=document.getElementById("scrim");
const sheet=document.getElementById("sheet");
// sheetGen changes whenever a sheet opens, so late async results can tell their sheet is gone.
// sheetCleanup stops anything a sheet started (camera, microphone).
let sheetGen=0, sheetCleanup=null;
function runSheetCleanup(){ if(sheetCleanup){ const f=sheetCleanup; sheetCleanup=null; try{ f(); }catch(e){} } }
function openSheet(html, cls){ runSheetCleanup(); sheetGen++; sheet.className="sheet"+(cls?" "+cls:""); sheet.innerHTML=html; scrim.classList.add("on"); }
function closeSheet(){ runSheetCleanup(); sheetGen++; scrim.classList.remove("on"); }
scrim.addEventListener("click", e=>{ if(e.target===scrim && !sheet.classList.contains("setup")) closeSheet(); });   // a stray tap shouldn't throw setup away

/* Downscale a photo on-device before upload (fast, keeps the request small). */
function resizeImage(file, max=1024, q=0.82){
  return new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(file); const img=new Image();
    img.onload=()=>{
      let w=img.naturalWidth||img.width, h=img.naturalHeight||img.height;
      const k=Math.min(1, max/Math.max(w,h)); w=Math.max(1,Math.round(w*k)); h=Math.max(1,Math.round(h*k));
      const c=document.createElement("canvas"); c.width=w; c.height=h; c.getContext("2d").drawImage(img,0,0,w,h);
      URL.revokeObjectURL(url); resolve(c.toDataURL("image/jpeg", q));
    };
    img.onerror=()=>{ URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src=url;
  });
}

/* Add-food sheet */
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
const IS_IOS=/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1);
const IS_HOME_APP=window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone===true;
/* iPhone home screen apps can't use the browser's speech service, so we don't offer the mic there.
   The keyboard's own dictation works everywhere and handles Hinglish. */
const VOICE = !!SpeechRec && !(IS_IOS && IS_HOME_APP);
const SAY_EXAMPLES=["2 roti, 1 katori dal, paneer sabzi","1 plate rajma chawal","chai with 2 Marie biscuits","3 idli, sambar, coconut chutney"];
const BC_FORMATS=["ean_13","ean_8","upc_a","upc_e"];
let detectorP=null;
function loadScript(src){
  return new Promise((res,rej)=>{ const s=document.createElement("script"); s.src=src; s.onload=()=>res(); s.onerror=()=>rej(new Error("load")); document.head.appendChild(s); });
}
/* Returns a function(video) → barcode text or null. Uses the browser's own BarcodeDetector
   (Chrome on Android) and falls back to the bundled ZXing decoder (iPhone, desktop). */
function getDetector(){
  if(detectorP) return detectorP;
  detectorP=(async()=>{
    if("BarcodeDetector" in window){
      try{
        const sup=await window.BarcodeDetector.getSupportedFormats();
        const fm=BC_FORMATS.filter(f=>sup.includes(f));
        if(fm.length){ const bd=new window.BarcodeDetector({formats:fm});
          return async v=>{ if(v.readyState<2) return null; const r=await bd.detect(v); return r[0]?r[0].rawValue:null; }; }
      }catch(e){}
    }
    if(!window.ZXing) await loadScript("/vendor/zxing.min.js");
    const Z=window.ZXing; if(!Z) return null;
    const hints=new Map();
    hints.set(Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A,Z.BarcodeFormat.UPC_E]);
    hints.set(Z.DecodeHintType.TRY_HARDER,true);
    const reader=new Z.MultiFormatReader(); reader.setHints(hints);
    const c=document.createElement("canvas"); const ctx=c.getContext("2d",{willReadFrequently:true});
    return async v=>{
      const w=v.videoWidth, h=v.videoHeight; if(v.readyState<2||!w) return null;
      const cw=Math.round(w*0.86), ch=Math.round(h*0.5); c.width=cw; c.height=ch;
      ctx.drawImage(v,(w-cw)/2,(h-ch)/2,cw,ch,0,0,cw,ch);
      try{ const r=reader.decodeWithState(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))); return r?r.getText():null; }
      catch(e){ return null; }
    };
  })().catch(()=>{ detectorP=null; return null; });
  return detectorP;
}
function myBarcodes(){ const b=store.get("barcodes"); return b&&typeof b==="object"?b:{}; }
function saveMyBarcode(code, food){
  const all={...myBarcodes()}; delete all[code]; all[code]=food;
  const keys=Object.keys(all); while(keys.length>200){ delete all[keys.shift()]; }
  store.set("barcodes", all);
}

/* Add-food sheet */
function openAdd(mealKey, startMode){
  let cur=mealKey; lastMeal=cur;
  runSheetCleanup(); const gen=++sheetGen;
  const addState={view:"search", q:"", picked:null, qty:100, mode:startMode||"search", photo:{step:"pick", preview:"", est:null, error:"", hint:""},
    say:{step:"input", text:"", rows:[], open:-1, error:"", left:null, save:false, saveName:""},
    scan:{step:"camera", code:"", error:"", camMsg:"", manual:null}};
  const live=()=>gen===sheetGen;
  // microphone
  let rec=null, listening=false;
  function stopMic(){ if(rec){ try{ rec.stop(); }catch(e){} } }
  const IOS=IS_IOS, HOME_APP=IS_HOME_APP;
  const KEYBOARD_TIP = IOS ? "tap the box and use the mic on your keyboard" : "tap the box and use the mic on your keyboard (Gboard handles Hinglish well)";
  const MIC_ERRORS={
    "not-allowed": ()=>`MacroLog can't use your microphone. Allow it in your browser settings, or ${KEYBOARD_TIP}.`,
    "service-not-allowed": ()=> (IOS && HOME_APP)
      ? `Voice doesn't work in the home screen app on iPhone. Open MacroLog in Safari, or ${KEYBOARD_TIP}.`
      : IOS ? `Voice needs Siri & Dictation turned on (Settings, then Siri). Or ${KEYBOARD_TIP}.`
      : `Your browser blocked voice input. Try Chrome, or ${KEYBOARD_TIP}.`,
    "audio-capture": ()=>`No microphone found. Check that no other app is using it, or ${KEYBOARD_TIP}.`,
    "network": ()=>`Voice needs an internet connection. You can type instead.`,
    "language-not-supported": ()=>`This browser can't listen in that language. Switch to the other one, or ${KEYBOARD_TIP}.`,
    "no-speech": ()=>`Didn't hear anything. Tap the mic and speak right away, or ${KEYBOARD_TIP}.`,
    "silent": ()=>`Didn't catch any words. Tap the mic and try again, or ${KEYBOARD_TIP}.`,
  };
  function toggleMic(){
    if(listening){ stopMic(); return; }
    const s=addState.say, before=(s.text||"").trim();
    let heard="", failed="", watchdog=null;
    const r=new SpeechRec(); rec=r;
    r.lang=store.get("speechLang")||"en-IN"; r.interimResults=true; r.continuous=false; r.maxAlternatives=1;
    const done=()=>{ clearTimeout(watchdog); if(rec===r){ rec=null; listening=false; } };
    r.onresult=e=>{ let t=""; for(let i=0;i<e.results.length;i++) t+=e.results[i][0].transcript;
      heard=t.trim(); s.text=((before?before+", ":"")+heard).slice(0,300);
      const ta=document.getElementById("sayIn"); if(ta) ta.value=s.text;
      clearTimeout(watchdog); watchdog=setTimeout(()=>{ try{ r.stop(); }catch(_){} }, 2500); };
    r.onerror=e=>{ if(e.error==="aborted") return; failed=e.error; };
    r.onend=()=>{ done();
      if(!live()) return;
      if(failed) s.error=(MIC_ERRORS[failed]||(()=>`Voice input stopped (${failed}). You can ${KEYBOARD_TIP}.`))();
      else if(!heard) s.error=MIC_ERRORS.silent();
      else { s.error=""; s.heard=true; }
      if(addState.mode==="say" && s.step==="input") mount(); };
    try{ r.start(); }catch(e){ done(); s.error=MIC_ERRORS["service-not-allowed"](); mount(); return; }
    listening=true; s.error=""; s.heard=false;
    // Some browsers never fire onend when nothing is heard; stop after 8 seconds of silence.
    watchdog=setTimeout(()=>{ try{ r.stop(); }catch(_){} setTimeout(()=>{ if(rec===r){ try{ r.abort(); }catch(_){} done(); if(!heard && live()){ s.error=MIC_ERRORS.silent(); mount(); } } },1500); }, 8000);
    mount();
  }
  // camera
  let camStream=null, scanTimer=null;
  function stopCam(){ clearTimeout(scanTimer); scanTimer=null; if(camStream){ camStream.getTracks().forEach(t=>t.stop()); camStream=null; } }
  async function startCam(){
    const msg=t=>{ addState.scan.camMsg=t; const m=document.getElementById("scanMsg"); if(m) m.textContent=t; };
    const box=document.getElementById("scanBox");
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){ box&&box.classList.add("off"); msg("This browser can't open the camera. Type the number below."); return; }
    let stream;
    try{ stream=await navigator.mediaDevices.getUserMedia({audio:false, video:{facingMode:{ideal:"environment"}, width:{ideal:1280}, height:{ideal:720}}}); }
    catch(e){ box&&box.classList.add("off"); msg(e&&e.name==="NotAllowedError" ? "Camera access is off. Allow it in your browser settings, or type the number below." : "Couldn't open the camera. Type the number below."); return; }
    if(!live() || addState.mode!=="scan" || addState.view!=="search" || addState.scan.step!=="camera" || camStream){ stream.getTracks().forEach(t=>t.stop()); return; }
    camStream=stream;
    const v=document.getElementById("scanVid"); if(!v){ stopCam(); return; }
    v.srcObject=stream; try{ await v.play(); }catch(e){}
    msg("Point at the barcode");
    const detect=await getDetector();
    if(!detect){ msg("Scanning isn't supported in this browser. Type the number below."); return; }
    const loop=async()=>{ if(!camStream) return;
      let code=null; try{ code=await detect(v); }catch(e){}
      code=code?String(code).replace(/\D/g,""):"";
      if(code.length>=8 && code.length<=14 && camStream){ stopCam(); if(navigator.vibrate) navigator.vibrate(40); lookupCode(code); return; }
      scanTimer=setTimeout(loop, 200); };
    loop();
  }
  async function lookupCode(code){
    const sc=addState.scan; sc.code=code; sc.error="";
    const mine=myBarcodes()[code];
    if(mine){ openScanned(mine, code, "mine"); return; }
    sc.step="looking"; mount();
    try{
      const r=await fetch("/api/barcode?code="+encodeURIComponent(code),{credentials:"same-origin"});
      const j=await r.json().catch(()=>({}));
      if(!live()) return;
      if(!r.ok){ sc.step="camera"; sc.error=j.message||"Couldn't look that up. Try again."; mount(); return; }
      const p=j.product||{};
      const full=p.brand && p.name && !p.name.toLowerCase().includes(p.brand.toLowerCase()) ? `${p.brand} ${p.name}` : (p.name||"");
      if(j.found && j.complete){ openScanned({name:full.slice(0,70), per:100, ...p.per100, serving:p.servingGrams||null}, code, "off"); return; }
      sc.manual={name:j.found?full.slice(0,70):"", per:p.per100||null, serving:p.servingGrams||"", why:j.found?"partial":"missing"};
      sc.step="manual"; mount();
    }catch(e){ if(!live()) return; sc.step="camera"; sc.error="You seem to be offline. Try again when you're connected."; mount(); }
  }
  function openScanned(food, code, source){
    addState.picked={...food, tag:"", code, source, fromScan:true};
    addState.qty=food.serving||100; addState.view="portion"; mount();
  }
  async function runParse(){
    const s=addState.say, text=(s.text||"").trim().slice(0,300);
    if(!text){ s.error="Type or say what you ate first."; mount(); return; }
    stopMic(); s.step="parsing"; s.error=""; mount();
    try{
      const r=await fetch("/api/parse",{method:"POST", credentials:"same-origin", headers:{"Content-Type":"application/json"}, body:JSON.stringify({text})});
      const j=await r.json().catch(()=>({}));
      if(!live()) return;
      if(!r.ok || !Array.isArray(j.items)){ s.step="input";
        s.error=j.message || (r.status===504 ? "That took too long. Try again, or split it into two shorter meals." : `Couldn't work that out (error ${r.status}). Try again.`);
        mount(); return; }
      s.rows=j.items.map(toRow); s.open=-1; s.left=j.remainingToday; s.step="result";
      s.saveName=suggestMealName(`My ${MEAL_BY[cur].label.toLowerCase()}`); mount();
    }catch(e){ if(!live()) return; s.step="input"; s.error="You seem to be offline. Try again when you're connected."; mount(); }
  }
  sheetCleanup=()=>{ stopMic(); stopCam(); };

  function shell(inner){
    return `<div class="grip"></div>
      <div class="sheet-head"><div class="sheet-title">Log food</div>
        <button class="sheet-x pressable" data-act="close" aria-label="Close">${ICONS.x(18)}</button></div>
      <div class="sheet-body" id="sbody">
        <div class="meal-pick" role="radiogroup" aria-label="Meal">${MEALS.map(m=>`<button class="pressable ${cur===m.key?"on":""}" role="radio" aria-checked="${cur===m.key}" data-mealpick="${m.key}"><span class="meal-dot" style="background:${m.color}"></span>${m.label}</button>`).join("")}</div>
        ${inner}</div>`;
  }
  function results(q){
    const s=q.trim().toLowerCase();
    const r=FOODS.filter(f=>!s||f.name.toLowerCase().includes(s)||f.tag.includes(s)||(TAG_LABEL[f.tag]||"").toLowerCase().includes(s)).slice(0,50);
    if(!r.length) return `<div class="nores">No match for “${esc(q)}”.<br>Describe it, snap a photo, or use Custom to add it yourself.</div>`;
    return r.map(f=>{
      const idx=FOODS.indexOf(f); const ts=TAG_STYLE[f.tag]||TAG_QUIET;
      return `<button class="litem pressable" data-pick="${idx}">
        <div><div class="fi-name">${esc(f.name)}<span class="tagdot" style="background:${ts.bg};color:${ts.c}">${TAG_LABEL[f.tag]||f.tag}</span></div>
          <div class="fi-meta num">${f.per==="piece"?"per piece":"per 100 g"} · ${f.cal} kcal · <b style="color:var(--protein-ink);font-weight:600">${f.p}g protein</b></div></div>
        <span class="ladd">${ICONS.plus(16)}</span>
      </button>`;
    }).join("");
  }
  function topHtml(q){
    const s=q.trim().toLowerCase();
    const meals=state.meals.filter(m=>!s||m.name.toLowerCase().includes(s)).slice(0,8);
    const mealsHtml=meals.length ? `<div class="recent-head">${ICONS.stack(12)} Saved meals</div>`+meals.map(m=>
      `<button class="litem pressable" data-meallog="${esc(m.id)}">
        <div><div class="fi-name">${esc(m.name)}</div><div class="fi-meta num">${esc(mealMeta(m))}</div></div>
        <span class="ladd">${ICONS.plus(16)}</span></button>`).join("") : "";
    const rec=recentsHtml(q);
    return mealsHtml+rec+((mealsHtml||rec)?`<div class="recent-head" style="margin-top:14px">All foods</div>`:"");
  }
  function recentsHtml(q){
    if(q.trim() || !state.recents.length) return "";
    return `<div class="recent-head" ${state.meals.length?'style="margin-top:14px"':""}>${ICONS.clock(12)} Recent</div>`+state.recents.slice(0,6).map((r,i)=>
      `<button class="litem pressable" data-recent="${i}">
        <div><div class="fi-name">${esc(r.name)}</div>
          <div class="fi-meta num">${esc(r.qtyLabel)} · ${Math.round(r.calories)} kcal · <b style="color:var(--protein-ink);font-weight:600">${round(r.protein)}g protein</b></div></div>
        <span class="ladd">${ICONS.plus(16)}</span>
      </button>`).join("");
  }
  function searchView(){
    const modes=[["photo","camera","Photo"],["say","mic","Describe"],["scan","barcode","Scan"],["search","search","Search"],["custom","pencil","Custom"]];
    return `<div class="modes" role="tablist" aria-label="How to add">${modes.map(([k,ic,l])=>
        `<button class="pressable ${addState.mode===k?"on":""}" role="tab" aria-selected="${addState.mode===k}" data-mode="${k}">${ICONS[ic](19)}<span>${l}</span></button>`).join("")}</div>
      ${ addState.mode==="search" ? `
        <div class="search">${ICONS.search(16)}<input id="qIn" aria-label="Search foods" placeholder="Search: dosa, paneer, oats, eggs…" value="${esc(addState.q)}"></div>
        <div class="list" id="resList">${topHtml(addState.q)}${results(addState.q)}</div>
      ` : addState.mode==="photo" ? photoView() : addState.mode==="say" ? sayView() : addState.mode==="scan" ? scanView() : customView() }`;
  }
  function photoView(){
    const ph=addState.photo;
    if(ph.step==="analyzing"){
      return `<div class="photo-wrap">
        <img class="photo-prev" src="${ph.preview}" alt="">
        <div class="photo-status"><span class="spin"></span> Reading your plate…</div>
        <div class="photo-fine">Usually takes a few seconds.</div>
      </div>`;
    }
    if(ph.step==="error"){
      return `<div class="photo-wrap">
        ${ph.preview?`<img class="photo-prev" src="${ph.preview}" alt="">`:""}
        <div class="photo-err" role="alert">${esc(ph.error)}</div>
        <button class="btn-primary pressable" data-act="photoRetake">${ICONS.camera(17)} Try another photo</button>
      </div>`;
    }
    if(ph.step==="result" && ph.est){
      const e=ph.est;
      const conf={low:["Low confidence","var(--over-ink)","var(--over-soft)"],medium:["Medium confidence","var(--fats-ink)","var(--field)"],high:["High confidence","var(--good)","var(--good-soft)"]}[e.confidence]||["Estimate","var(--ink2)","var(--field)"];
      return `<div class="photo-wrap">
        <img class="photo-prev" src="${ph.preview}" alt="">
        <div class="photo-conf" style="background:${conf[2]};color:${conf[1]}">${conf[0]} · AI estimate, adjust anything before saving</div>
        <div class="field"><label>Food</label><input id="pf_name" value="${esc(e.name)}"></div>
        <div class="field"><label>Portion</label><input id="pf_portion" value="${esc(e.portion)}"></div>
        <div class="grid2" style="margin-bottom:12px">
          <div class="field"><label>Calories</label><input type="number" inputmode="decimal" id="pf_calories" value="${e.calories}"></div>
          <div class="field"><label>Protein g</label><input type="number" inputmode="decimal" id="pf_protein" value="${e.protein}"></div>
          <div class="field"><label>Carbs g</label><input type="number" inputmode="decimal" id="pf_carbs" value="${e.carbs}"></div>
          <div class="field"><label>Fats g</label><input type="number" inputmode="decimal" id="pf_fats" value="${e.fats}"></div>
          <div class="field"><label>Fiber g</label><input type="number" inputmode="decimal" id="pf_fiber" value="${e.fiber}"></div>
        </div>
        ${e.notes?`<div class="photo-note">${ICONS.bulb(14)}<span>${esc(e.notes)}</span></div>`:""}
        ${typeof ph.left==="number"?`<div class="photo-fine" style="margin:-4px 0 12px">${ph.left} photo ${ph.left===1?"scan":"scans"} left today</div>`:""}
        <button class="btn-primary pressable" data-act="addPhoto">${ICONS.check(17)} Add to ${MEAL_BY[cur].label}</button>
        <button class="btn-ghost pressable" data-act="photoRetake">${ICONS.camera(13)} Retake</button>
      </div>`;
    }
    return `<div class="photo-wrap">
      <label class="photo-drop pressable">
        <input type="file" id="photoIn" accept="image/*" style="display:none">
        <div class="photo-drop-ico">${ICONS.camera(28)}</div>
        <div class="photo-drop-t">Snap your plate</div>
        <div class="photo-drop-s">Take or choose a photo. We'll estimate calories, protein, carbs and fats.</div>
      </label>
      <div class="field" style="margin-top:14px"><label>Optional: tell us what it is</label>
        <input id="photoHint" placeholder="e.g. 2 idlis with coconut chutney" value="${esc(ph.hint||"")}"></div>
      <div class="photo-fine">A photo can't show hidden oil or exact portions, so treat it as a starting point. You'll review it before saving.</div>
    </div>`;
  }
  function sayView(){
    const s=addState.say;
    if(s.step==="parsing") return `<div class="photo-wrap"><div class="say-quote">“${esc(s.text)}”</div>
      <div class="photo-status"><span class="spin"></span> Working out your meal…</div><div class="photo-fine">Usually takes a few seconds.</div></div>`;
    if(s.step==="result"){
      return `<div class="say-quote">“${esc(s.text)}”</div>
        <div class="photo-conf" style="background:var(--lime-soft);color:var(--lime-ink)">AI estimate · fix any amount before saving</div>
        <div class="pi-list" id="piList">${editorHtml(s.rows, s.open)}</div>
        <div class="pi-total num" id="piTotal">${totalHtml(s.rows)}</div>
        <button class="switch-row pressable" data-act="saveToggle" aria-pressed="${s.save}">
          <span class="mi">${ICONS.bookmark(16)}</span><span>Save as a meal<span class="sw-s">Log it again later in one tap</span></span><span class="switch"></span></button>
        ${s.save?`<div class="field"><label>Meal name</label><input id="saveName" maxlength="40" value="${esc(s.saveName)}"></div>`:""}
        ${typeof s.left==="number"?`<div class="photo-fine" style="margin:0 0 12px">${s.left} AI ${s.left===1?"estimate":"estimates"} left today</div>`:""}
        <button class="btn-primary pressable ${s.rows.length?"":"dim"}" data-act="addParsed" id="addParsedBtn">${ICONS.check(17)} ${parsedLabel()}</button>
        <button class="btn-ghost pressable" data-act="sayAgain">${ICONS.rotate(13)} Start over</button>`;
    }
    const lang=store.get("speechLang")||"en-IN";
    return `<div class="say-box ${listening?"live":""}">
        <textarea id="sayIn" rows="3" maxlength="300" placeholder="2 roti, 1 katori dal, paneer sabzi" aria-label="What did you eat?">${esc(s.text)}</textarea>
        ${VOICE?`<button class="say-mic pressable" data-act="mic" aria-label="${listening?"Stop listening":"Say your meal"}" aria-pressed="${listening}">${ICONS.mic(22)}</button>`:""}
      </div>
      <div class="say-meta">${VOICE?`<span>${listening?"Listening… say your meal now":s.heard?"Got it. Fix any words, then tap Work it out":"Type it, or tap the mic and say it"}</span>
        <div class="say-langs" role="group" aria-label="Speaking language"><button class="${lang==="en-IN"?"on":""}" data-lang="en-IN">English</button><button class="${lang==="hi-IN"?"on":""}" data-lang="hi-IN" lang="hi">हिंदी</button></div>`
        :`<span>${IS_IOS?"Tap the box, then the mic on your iPhone keyboard to speak. Hinglish is fine.":"Type it, or use the mic on your keyboard. Hinglish is fine."}</span>`}</div>
      ${s.error?`<div class="photo-err" role="alert">${esc(s.error)}</div>`:""}
      <div class="recent-head">Try</div>
      <div class="chips">${SAY_EXAMPLES.map(x=>`<button class="chip pressable" data-ex="${esc(x)}">${esc(x)}</button>`).join("")}</div>
      <button class="btn-primary pressable" data-act="parse">${ICONS.spark(17)} Work it out</button>
      <div class="photo-fine">Uses one of your daily AI estimates, like a photo. You'll check every item before it's saved.</div>`;
  }
  function parsedLabel(){
    const n=addState.say.rows.length;
    return addState.say.save ? `Save meal and add to ${MEAL_BY[cur].label}` : `Add ${n} ${n===1?"item":"items"} to ${MEAL_BY[cur].label}`;
  }
  function scanView(){
    const sc=addState.scan;
    if(sc.step==="looking") return `<div class="photo-wrap" style="align-items:center;padding:30px 0">
      <div class="scan-code num">${ICONS.barcode(14)} ${esc(sc.code)}</div>
      <div class="photo-status"><span class="spin"></span> Looking it up…</div></div>`;
    if(sc.step==="manual"){
      const m=sc.manual||{}, p=m.per||{};
      const note={missing:"This barcode isn't in the database yet. Add it once from the pack and it'll fill in by itself next time.",
        partial:"Found the product, but its nutrition is missing. Copy it from the pack once and it'll fill in next time.",
        edit:"Change anything that doesn't match the pack. We'll use your numbers for this barcode from now on."}[m.why]||"";
      const nf=[["cal","Calories (kcal)"],["p","Protein g"],["c","Carbs g"],["f","Fats g"],["fib","Fiber g"]];
      return `<button class="backlink pressable" data-act="scanAgain">${ICONS.chevL(14)} Scan another</button>
        <div class="scan-note">${note}</div>
        <div class="scan-code num">${ICONS.barcode(14)} ${esc(sc.code)}</div>
        <div class="field"><label>Product name</label><input id="mf_name" maxlength="70" placeholder="e.g. Amul Masti Dahi" value="${esc(m.name||"")}"></div>
        <div class="recent-head" style="margin:4px 2px 8px">Nutrition per 100 g, from the pack</div>
        <div class="grid2" style="margin-bottom:12px">
          ${nf.map(([k,l])=>`<div class="field"><label>${l}</label><input type="number" inputmode="decimal" id="mf_${k}" placeholder="0" value="${p[k]!=null?p[k]:""}"></div>`).join("")}
          <div class="field"><label>1 serving, g (optional)</label><input type="number" inputmode="decimal" id="mf_serving" placeholder="e.g. 30" value="${esc(m.serving||"")}"></div>
        </div>
        ${sc.error?`<div class="photo-err" role="alert">${esc(sc.error)}</div>`:""}
        <button class="btn-primary pressable" data-act="saveManual">${ICONS.check(17)} Save and pick amount</button>`;
    }
    return `<div class="scan-box" id="scanBox"><video id="scanVid" playsinline muted autoplay></video>
        <div class="scan-frame"><i></i></div><div class="scan-msg" id="scanMsg">${esc(sc.camMsg||"Starting camera…")}</div></div>
      ${sc.error?`<div class="photo-err" role="alert" style="margin-top:12px">${esc(sc.error)}</div>`:""}
      <div class="field" style="margin-top:14px"><label for="codeIn">Or type the number under the barcode</label>
        <div class="scan-type"><input id="codeIn" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="8901234567890" value="${esc(sc.code)}"><button class="pressable" data-act="lookup">Look up</button></div></div>
      <div class="photo-fine">For packaged foods. Nutrition comes from Open Food Facts, a free open database. If a product is missing, you can add it once.</div>`;
  }
  function customView(){
    const fields=[["calories","Calories"],["protein","Protein g"],["carbs","Carbs g"],["fats","Fats g"],["fiber","Fiber g"]];
    return `<div class="field"><label>Food name</label><input id="cf_name" placeholder="e.g. Veg biryani (1 bowl)"></div>
      <div class="grid2" style="margin-bottom:16px">
        ${fields.map(([k,l])=>`<div class="field"><label>${l}</label><input type="number" inputmode="decimal" id="cf_${k}" placeholder="0"></div>`).join("")}
      </div>
      <button class="btn-primary pressable" data-act="addCustom">${ICONS.check(17)} Add item</button>`;
  }
  function previewHtml(c){
    const cells=[["kcal",Math.round(c.calories),"","var(--lime)"],["Protein",round(c.protein),"g","var(--protein)"],["Carbs",round(c.carbs),"g","var(--carbs)"],["Fats",round(c.fats),"g","var(--fats)"]];
    return cells.map(([l,v,u,col])=>`<div class="pv-cell"><div class="pv-val num">${v}<span class="pv-unit">${u}</span></div><div class="pv-lbl"><i style="background:${col}"></i>${l}</div></div>`).join("");
  }
  function portionView(food){
    const piece=food.per==="piece";
    const steps=piece?[1,2,3,4]:[50,100,150,200,250].filter(x=>x!==food.serving);
    const c=compute(food, addState.qty||0);
    const servingChip=food.serving?`<button class="chip ${addState.qty===food.serving?"on":""}" data-q="${food.serving}">1 serving · ${food.serving} g</button>`:"";
    const chips=servingChip+steps.map(s=>`<button class="chip ${addState.qty===s?"on":""}" data-q="${s}">${s}${piece?"":" g"}</button>`).join("");
    const src=food.fromScan?`<div class="src-line">${ICONS.barcode(13)} ${food.source==="mine"?"Your numbers":"From Open Food Facts"} · <button class="pressable" data-act="fixScan">${food.source==="mine"?"Edit":"Numbers wrong?"}</button></div>`:"";
    return `<button class="backlink pressable" data-act="back">${ICONS.chevL(14)} ${food.fromScan?"Scan another":"All foods"}</button>
      <div class="picked-name">${esc(food.name)}</div>
      <div class="picked-sub num" id="pvSub" ${src?'style="margin-bottom:12px"':""}>${piece?"Per piece":"Per 100 g"}: ${food.cal} kcal · ${food.p}g protein · ${food.fib}g fiber</div>${src}
      <div class="stepper">
        <button class="round-btn pressable" data-step="-1" aria-label="Less">${ICONS.minus(20)}</button>
        <div class="qty-row"><input class="qty-input num" id="qtyIn" type="number" inputmode="decimal" value="${addState.qty}" aria-label="Amount"><span class="qty-unit">${piece?"pieces":"grams"}</span></div>
        <button class="round-btn pressable" data-step="1" aria-label="More">${ICONS.plus(20)}</button>
      </div>
      <div class="chips">${chips}</div>
      <div class="preview" id="pvBox">${previewHtml(c)}</div>
      <button class="btn-primary pressable" data-act="confirm" id="confirmBtn">${ICONS.check(17)} Add ${c.qtyLabel} to ${MEAL_BY[cur].label}</button>`;
  }
  function refreshPreview(){
    if(!addState.picked) return;
    const c=compute(addState.picked, addState.qty||0);
    const box=document.getElementById("pvBox"); if(box) box.innerHTML=previewHtml(c);
    const btn=document.getElementById("confirmBtn"); if(btn) btn.innerHTML=`${ICONS.check(17)} Add ${c.qtyLabel} to ${MEAL_BY[cur].label}`;
    sheet.querySelectorAll(".chip").forEach(ch=>ch.classList.toggle("on",parseFloat(ch.dataset.q)===addState.qty));
  }
  function mount(){
    if(!live()) return;
    stopCam();
    if(addState.mode!=="say") stopMic();
    const body= addState.view==="search"? searchView() : portionView(addState.picked);
    sheet.className="sheet tall";
    sheet.innerHTML=shell(body);
    bind();
    if(addState.view==="search" && addState.mode==="scan" && addState.scan.step==="camera") startCam();
  }
  function bind(){
    sheet.querySelector('[data-act="close"]')?.addEventListener("click",closeSheet);
    sheet.querySelectorAll("[data-mealpick]").forEach(b=>b.addEventListener("click",()=>{ cur=b.dataset.mealpick; lastMeal=cur;
      sheet.querySelectorAll("[data-mealpick]").forEach(x=>{ const on=x===b; x.classList.toggle("on",on); x.setAttribute("aria-checked",on); });
      if(addState.view==="portion") refreshPreview(); else if(addState.mode==="photo" && addState.photo.step==="result") mount();
      else if(addState.mode==="say" && addState.say.step==="result"){ const b=document.getElementById("addParsedBtn"); if(b) b.innerHTML=`${ICONS.check(17)} ${parsedLabel()}`; } }));
    // segmented
    sheet.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>{ addState.mode=b.dataset.mode; addState.view="search"; mount(); }));
    // search box + result picking — delegate on the list container so taps keep
    // working as the results redraw on every keystroke
    const qIn=document.getElementById("qIn");
    if(qIn){ qIn.addEventListener("input",e=>{ addState.q=e.target.value; const rl=document.getElementById("resList"); if(rl) rl.innerHTML=topHtml(addState.q)+results(addState.q); }); }
    const resList=document.getElementById("resList");
    if(resList){ resList.addEventListener("click", e=>{
      const rb=e.target.closest("[data-recent]");
      if(rb){ addItem(cur, state.recents[+rb.dataset.recent]); closeSheet(); return; }
      const mb=e.target.closest("[data-meallog]");
      if(mb){ const m=state.meals.find(x=>x.id===mb.dataset.meallog); if(m){ logMeal(cur, m); closeSheet(); } return; }
      const b=e.target.closest("[data-pick]"); if(!b) return;
      const f=FOODS[+b.dataset.pick]; addState.picked=f; addState.qty=f.per==="piece"?1:100; addState.view="portion"; mount();
    }); }
    // custom add
    sheet.querySelector('[data-act="addCustom"]')?.addEventListener("click",()=>{
      const name=(document.getElementById("cf_name").value||"").trim(); if(!name) return;
      const g=k=>parseFloat(document.getElementById("cf_"+k).value)||0;
      addItem(cur,{name, qtyLabel:"custom", calories:g("calories"), protein:g("protein"), carbs:g("carbs"), fats:g("fats"), fiber:g("fiber")});
      closeSheet();
    });
    // photo → AI estimate
    const photoIn=document.getElementById("photoIn");
    if(photoIn){ photoIn.addEventListener("change", async e=>{
      const file=e.target.files&&e.target.files[0]; if(!file) return;
      try{
        const dataUrl=await resizeImage(file, 1024, 0.82);
        addState.photo={...addState.photo, step:"analyzing", preview:dataUrl, error:""}; mount();
        const r=await fetch("/api/analyze",{ method:"POST", credentials:"same-origin", headers:{"Content-Type":"application/json"},
          body:JSON.stringify({ image:dataUrl.split(",")[1], mediaType:"image/jpeg", hint:(addState.photo.hint||"").trim() }) });
        const j=await r.json().catch(()=>({}));
        if(!live()) return;
        if(!r.ok){ addState.photo={...addState.photo, step:"error", error:j.message||"Analysis failed — please try again."}; mount(); return; }
        if(j.estimate && j.estimate.is_food===false){ addState.photo={...addState.photo, step:"error", error:"That doesn't look like food. Try a clearer photo of the plate."}; mount(); return; }
        addState.photo={...addState.photo, step:"result", est:j.estimate, left:j.remainingToday}; mount();
      }catch(err){ addState.photo={...addState.photo, step:"error", error:"Couldn't read that image — try another photo."}; mount(); }
    }); }
    const hintIn=document.getElementById("photoHint");
    if(hintIn){ hintIn.addEventListener("input", e=>{ addState.photo.hint=e.target.value; }); }
    sheet.querySelector('[data-act="photoRetake"]')?.addEventListener("click",()=>{ addState.photo={step:"pick", preview:"", est:null, error:"", hint:addState.photo.hint||""}; mount(); });
    sheet.querySelector('[data-act="addPhoto"]')?.addEventListener("click",()=>{
      const name=(document.getElementById("pf_name").value||"").trim(); if(!name) return;
      const g=k=>parseFloat(document.getElementById("pf_"+k).value)||0;
      const portion=(document.getElementById("pf_portion").value||"").trim()||"1 serving";
      addItem(cur,{name, qtyLabel:portion, calories:g("calories"), protein:g("protein"), carbs:g("carbs"), fats:g("fats"), fiber:g("fiber")});
      closeSheet();
    });
    // describe (type or say)
    const sayIn=document.getElementById("sayIn");
    if(sayIn){ sayIn.addEventListener("input",e=>{ addState.say.text=e.target.value; });
      sayIn.addEventListener("keydown",e=>{ if(e.key==="Enter" && !e.shiftKey){ e.preventDefault(); runParse(); } }); }
    sheet.querySelector('[data-act="mic"]')?.addEventListener("click",toggleMic);
    sheet.querySelectorAll("[data-lang]").forEach(b=>b.addEventListener("click",()=>{ store.set("speechLang",b.dataset.lang); if(listening) stopMic(); mount(); }));
    sheet.querySelectorAll("[data-ex]").forEach(b=>b.addEventListener("click",()=>{ addState.say.text=b.dataset.ex; addState.say.error=""; const ta=document.getElementById("sayIn"); if(ta){ ta.value=b.dataset.ex; ta.focus(); } }));
    sheet.querySelector('[data-act="parse"]')?.addEventListener("click",runParse);
    sheet.querySelector('[data-act="sayAgain"]')?.addEventListener("click",()=>{ addState.say={...addState.say, step:"input", rows:[], open:-1, error:"", save:false}; mount(); });
    const piList=document.getElementById("piList");
    if(piList){ bindEditor(piList, addState.say, ()=>{
      const t=document.getElementById("piTotal"); if(t) t.innerHTML=totalHtml(addState.say.rows);
      const b=document.getElementById("addParsedBtn"); if(b){ b.innerHTML=`${ICONS.check(17)} ${parsedLabel()}`; b.classList.toggle("dim",!addState.say.rows.length); } }); }
    sheet.querySelector('[data-act="saveToggle"]')?.addEventListener("click",()=>{ addState.say.save=!addState.say.save; mount(); });
    document.getElementById("saveName")?.addEventListener("input",e=>{ addState.say.saveName=e.target.value; });
    sheet.querySelector('[data-act="addParsed"]')?.addEventListener("click",()=>{
      const s=addState.say; if(!s.rows.length) return;
      const items=s.rows.map(rowSnap);
      if(s.save){ const m=upsertMeal({name:s.saveName, items}); logMeal(cur, m); toast(`Saved “${m.name}” and added to ${MEAL_BY[cur].label}`); }
      else { items.forEach(rememberRecent); addItems(cur, items, `${items.length} ${items.length===1?"item":"items"} added to ${MEAL_BY[cur].label}`); }
      closeSheet();
    });
    // barcode
    const codeIn=document.getElementById("codeIn");
    const doLookup=()=>{ const code=(codeIn.value||"").replace(/\D/g,""); if(code.length<8||code.length>14){ addState.scan.error="A barcode number has 8 to 14 digits."; addState.scan.code=codeIn.value; mount(); return; } stopCam(); lookupCode(code); };
    if(codeIn){ codeIn.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); doLookup(); } }); }
    sheet.querySelector('[data-act="lookup"]')?.addEventListener("click",doLookup);
    sheet.querySelector('[data-act="scanAgain"]')?.addEventListener("click",()=>{ addState.scan={step:"camera", code:"", error:"", camMsg:"", manual:null}; mount(); });
    sheet.querySelector('[data-act="fixScan"]')?.addEventListener("click",()=>{
      const f=addState.picked; addState.scan={step:"manual", code:f.code, error:"", camMsg:"",
        manual:{name:f.name, per:{cal:f.cal,p:f.p,c:f.c,f:f.f,fib:f.fib}, serving:f.serving||"", why:"edit"}};
      addState.view="search"; addState.mode="scan"; addState.picked=null; mount(); });
    sheet.querySelector('[data-act="saveManual"]')?.addEventListener("click",()=>{
      const sc=addState.scan, v=id=>document.getElementById(id).value;
      const name=(v("mf_name")||"").trim(), num=k=>Math.max(0,parseFloat(v("mf_"+k))||0);
      const keep=()=>{ sc.manual={...sc.manual, name, per:{cal:num("cal"),p:num("p"),c:num("c"),f:num("f"),fib:num("fib")}, serving:v("mf_serving")}; };
      if(!name){ keep(); sc.error="Add the product name."; mount(); return; }
      if(!(num("cal")>0)){ keep(); sc.error="Add the calories per 100 g from the pack."; mount(); return; }
      const serving=parseFloat(v("mf_serving")); const food={name:name.slice(0,70), per:100, cal:Math.round(num("cal")), p:round(num("p")), c:round(num("c")), f:round(num("f")), fib:round(num("fib")), serving:serving>0&&serving<2000?round(serving):null};
      saveMyBarcode(sc.code, food); toast("Saved for next time"); openScanned(food, sc.code, "mine");
    });
    // portion
    sheet.querySelector('[data-act="back"]')?.addEventListener("click",()=>{
      if(addState.picked&&addState.picked.fromScan){ addState.scan={step:"camera", code:"", error:"", camMsg:"", manual:null}; addState.mode="scan"; }
      addState.view="search"; addState.picked=null; mount(); });
    const qtyIn=document.getElementById("qtyIn");
    if(qtyIn){ qtyIn.addEventListener("input",e=>{ addState.qty=Math.max(0,parseFloat(e.target.value)||0); refreshPreview(); }); }
    sheet.querySelectorAll("[data-step]").forEach(b=>b.addEventListener("click",()=>{
      const piece=addState.picked&&addState.picked.per==="piece", d=(piece?1:25)*parseInt(b.dataset.step);
      addState.qty=Math.max(0, round((addState.qty||0)+d)); const qi=document.getElementById("qtyIn"); if(qi) qi.value=addState.qty; refreshPreview();
    }));
    sheet.querySelectorAll(".chip").forEach(ch=>ch.addEventListener("click",()=>{
      addState.qty=parseFloat(ch.dataset.q); const qi=document.getElementById("qtyIn"); if(qi) qi.value=addState.qty; refreshPreview();
    }));
    sheet.querySelector('[data-act="confirm"]')?.addEventListener("click",()=>{
      const c=compute(addState.picked, addState.qty||0);
      addItem(cur,{name:addState.picked.name, ...c}); closeSheet();
    });
  }
  mount();
  scrim.classList.add("on");
}

/* Suggest sheet */
function openSuggest(){
  const t=totalsOf(state.day);
  const {rem, ideas}=suggestIdeas(t);
  const cGap=rem.calories, pGap=rem.protein;
  let head;
  if(cGap<=0) head="You've reached your calories for today. Anything more is extra.";
  else if(pGap>25) head=`You need about ${Math.round(pGap)}g more protein. These close the gap best:`;
  else head=`About ${Math.round(cGap)} kcal left. Balanced picks to finish your day:`;

  const remStrip=[{k:"calories",l:"Cal"},{k:"protein",l:"Prot"},{k:"carbs",l:"Carb"},{k:"fats",l:"Fat"},{k:"fiber",l:"Fib"}].map(x=>{
    const v=Math.round(rem[x.k]);
    return `<div class="rem-cell"><div class="rem-val num" style="color:${v<0?"var(--over-ink)":x.k==="protein"?"var(--protein-ink)":"var(--ink)"}">${v}</div><div class="rem-lbl">${x.l} left</div></div>`;
  }).join("");

  const sugMeal=state.date===todayKey()?mealForNow():lastMeal;
  const list=ideas.map((it,i)=>`<div class="sug-item">
      <div class="fi-info"><div class="fi-name">${esc(it.food.name)}</div>
        <div class="fi-meta num">${esc(it.qtyLabel)} · ${Math.round(it.calories)} kcal · <b style="color:var(--protein-ink);font-weight:600">${round(it.protein)}g protein</b></div></div>
      <button class="sug-add pressable" data-sug="${i}">${ICONS.plus(14)} ${MEAL_BY[sugMeal].label}</button>
    </div>`).join("");

  openSheet(`<div class="grip"></div>
    <div class="sheet-head"><div class="sheet-title">Your next meal</div><button class="sheet-x pressable" data-act="close" aria-label="Close">${ICONS.x(18)}</button></div>
    <div class="sheet-body">
      <div class="sug-head">${head}</div>
      <div class="rem-strip">${remStrip}</div>
      <div class="list">${list}</div>
      <p class="hint" style="text-align:center;margin-top:14px">Tap an item after adding it to change the portion or meal.</p>
    </div>`);
  sheet.querySelector('[data-act="close"]').addEventListener("click",closeSheet);
  sheet.querySelectorAll("[data-sug]").forEach(b=>b.addEventListener("click",()=>{
    const it=ideas[+b.dataset.sug];
    addItem(sugMeal,{name:it.food.name, qtyLabel:it.qtyLabel, calories:it.calories, protein:it.protein, carbs:it.carbs, fats:it.fats, fiber:it.fiber});
    closeSheet();
  }));
}

/* Edit a logged item: scale the portion, fix the numbers or move it to another meal */
function openEdit(mealKey, id){
  const it=findItem(mealKey,id); if(!it) return;
  const base=snapOf(it); let mult=1, toMeal=mealKey;
  const F=[["calories","Calories",""],["protein","Protein","g"],["carbs","Carbs","g"],["fats","Fats","g"],["fiber","Fiber","g"]];
  function mount(){
    const fav=isFav(it);
    sheet.className="sheet";
    sheet.innerHTML=`<div class="grip"></div>
      <div class="sheet-head"><div class="sheet-title">Edit item</div><button class="sheet-x pressable" data-x aria-label="Close">${ICONS.x(18)}</button></div>
      <div class="sheet-body">
        <button class="fav-toggle pressable" data-favt>${fav?ICONS.starFill(18):ICONS.star(18)} ${fav?"In your favourites":"Add to favourites for one-tap logging"}</button>
        <div class="field"><label for="ed_name">Food</label><input id="ed_name" value="${esc(base.name)}"></div>
        <div class="field"><label for="ed_qty">Portion</label><input id="ed_qty" value="${esc(base.qtyLabel)}"></div>
        <div class="field"><label>Scale portion</label></div>
        <div class="chips">${[0.5,0.75,1,1.5,2].map(m=>`<button class="chip ${mult===m?"on":""}" data-mult="${m}">×${m}</button>`).join("")}</div>
        <div class="grid2" style="margin-bottom:12px">
          ${F.map(([k,l,u])=>`<div class="field"><label for="ed_${k}">${l}${u?" "+u:""}</label><input id="ed_${k}" type="number" inputmode="decimal" min="0" value="${round(base[k]*mult)}"></div>`).join("")}
        </div>
        <div class="field"><label>Meal</label></div>
        <div class="choice-grid" style="grid-template-columns:repeat(4,1fr)">${MEALS.map(m=>`<button class="choice ${toMeal===m.key?"on":""}" data-tomeal="${m.key}">${m.label}</button>`).join("")}</div>
        <button class="btn-primary pressable" data-save>${ICONS.check(17)} Save changes</button>
        <button class="btn-danger pressable" data-del>${ICONS.trash(14)} Delete item</button>
      </div>`;
    sheet.querySelector("[data-x]").addEventListener("click",closeSheet);
    sheet.querySelector("[data-favt]").addEventListener("click",()=>{ keep(); toggleFav(it); toast(isFav(it)?"Added to favourites":"Removed from favourites"); mount(); });
    sheet.querySelectorAll("[data-mult]").forEach(b=>b.addEventListener("click",()=>{ keep(); mult=+b.dataset.mult; mount(); }));
    sheet.querySelectorAll("[data-tomeal]").forEach(b=>b.addEventListener("click",()=>{ keep(); toMeal=b.dataset.tomeal; mount(); }));
    sheet.querySelector("[data-del]").addEventListener("click",()=>{ removeItem(mealKey,id); closeSheet(); toast("Item deleted"); });
    sheet.querySelector("[data-save]").addEventListener("click",()=>{
      const g=k=>Math.max(0,parseFloat(document.getElementById("ed_"+k).value)||0);
      const name=(document.getElementById("ed_name").value||"").trim()||base.name;
      let q=(document.getElementById("ed_qty").value||"").trim()||base.qtyLabel;
      if(mult!==1 && q===base.qtyLabel) q=`${q} ×${mult}`;
      updateItem(mealKey,id,toMeal,{name, qtyLabel:q, calories:g("calories"), protein:g("protein"), carbs:g("carbs"), fats:g("fats"), fiber:g("fiber")});
      closeSheet(); toast("Saved");
    });
  }
  // keep typed name/portion when re-rendering for a chip tap
  function keep(){ const n=document.getElementById("ed_name"), q=document.getElementById("ed_qty"); if(n) base.name=n.value; if(q) base.qtyLabel=q.value; }
  mount(); scrim.classList.add("on");
}

function openDeleteAccount(){
  openSheet(`<div class="grip"></div>
    <div class="sheet-head"><div class="sheet-title">Delete account</div><button class="sheet-x pressable" data-x aria-label="Close">${ICONS.x(18)}</button></div>
    <div class="sheet-body">
      <p class="ob-lead">This permanently deletes your food log, targets, favourites and weight history from MacroLog. It can't be undone. You can export your data first from the Profile tab.</p>
      <div class="field"><label for="delConfirm">Type DELETE to confirm</label><input id="delConfirm" autocomplete="off" autocapitalize="characters"></div>
      <div id="delErr" class="lock-err" role="alert"></div>
      <button class="btn-danger pressable" data-go>${ICONS.trash(14)} Delete everything</button>
    </div>`);
  sheet.querySelector("[data-x]").addEventListener("click",closeSheet);
  sheet.querySelector("[data-go]").addEventListener("click", async ()=>{
    const v=(document.getElementById("delConfirm").value||"").trim();
    if(v!=="DELETE"){ document.getElementById("delErr").textContent="Type DELETE in capitals to confirm."; return; }
    try{
      const r=await fetch("/api/account",{method:"DELETE",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({confirm:"DELETE"})});
      if(!r.ok) throw new Error();
      forgetLocal(); location.replace("/");
    }catch(e){ document.getElementById("delErr").textContent="Couldn't delete right now. Check your connection and try again."; }
  });
}
async function logout(){
  try{ await fetch("/api/auth/logout",{method:"POST",credentials:"same-origin"}); }catch(e){}
  forgetLocal(); location.replace("/");
}

/* ───────────────── global click delegation ───────────────── */
document.getElementById("app").addEventListener("click", e=>{
  const el=e.target.closest("[data-act]"); if(!el) return;
  const a=el.dataset.act;
  if(a==="tab"){ state.tab=el.dataset.tab; settingsTab=null; render(); document.getElementById("screen").scrollTop=0; }
  else if(a==="shift"){ if(el.disabled) return; const d=new Date(state.date+"T00:00"); d.setDate(d.getDate()+parseInt(el.dataset.d)); const k=fmtKey(d); if(k>todayKey()) return; state.date=k; loadDay(); render(); }
  else if(a==="add"){ openAdd(el.dataset.meal); }
  else if(a==="quickAdd"){ openAdd(state.date===todayKey()?mealForNow():lastMeal, "photo"); }
  else if(a==="pickDay"){ const k=el.dataset.k; if(k>todayKey()) return; state.date=k; loadDay(); render(); }
  else if(a==="tour"){ startTour(); }
  else if(a==="goToday"){ state.date=todayKey(); loadDay(); render(); }
  else if(a==="rm"){ removeItem(el.dataset.meal, el.dataset.id); toast("Item deleted"); }
  else if(a==="edit"){ openEdit(el.dataset.meal, el.dataset.id); }
  else if(a==="fav"){ const it=findItem(el.dataset.meal, el.dataset.id); if(it) toggleFav(it); }
  else if(a==="favAdd"){ addItem(state.date===todayKey()?mealForNow():lastMeal, state.favorites[+el.dataset.i]); }
  else if(a==="mealAdd"){ const m=state.meals.find(x=>x.id===el.dataset.id); if(m) logMeal(state.date===todayKey()?mealForNow():lastMeal, m); }
  else if(a==="saveMealFrom"){ const mk=el.dataset.meal; openSaveMeal(state.day[mk].map(snapOf), `My ${MEAL_BY[mk].label.toLowerCase()}`); }
  else if(a==="editMeal"){ openMealEdit(el.dataset.id); }
  else if(a==="copyPrev"){ copyDay(dayShift(state.date,-1)); }
  else if(a==="water"){ const k="water:"+state.date; const n=Math.max(0,Math.min(30,(+store.get(k)||0)+parseInt(el.dataset.d))); store.set(k,n); render(); }
  else if(a==="saveWeight"){
    const v=wKg(parseFloat(document.getElementById("wtIn").value));
    if(!(v>=20 && v<=400)){ toast(wUnit()==="lb"?"Enter a weight between 44 and 880 lb":"Enter a weight between 20 and 400 kg"); return; }
    const w={...(store.get("weights")||{})}; w[todayKey()]=v; store.set("weights",w); render(); toast("Weight saved");
  }
  else if(a==="logout"){ logout(); }
  else if(a==="deleteAcct"){ openDeleteAccount(); }
  else if(a==="suggest"){ openSuggest(); }
  else if(a==="stab"){ settingsTab=el.dataset.st; if(settingsTab==="calc") startDraft(); renderSettings(); }
  else if(a==="setup"){ openOnboarding(); }
  else if(a==="hideNudge"){ store.set("nudgeOff",true); render(); }
  else if(a==="fitMacros"){
    const f=k=>document.querySelector(`[data-tf="${k}"]`), cal=parseFloat(f("calories").value)||0;
    const pr=Math.min(parseFloat(f("protein").value)||0, Math.floor(cal/4)), r=MacroPlan.split(cal, pr);
    f("protein").value=pr; f("carbs").value=r.carbs; f("fats").value=r.fats; updateCalCheck();
  }
  else if(a==="saveTargets"){
    const g=k=>parseFloat(document.querySelector(`[data-tf="${k}"]`).value)||0;
    const t={calories:g("calories"),protein:g("protein"),carbs:g("carbs"),fats:g("fats"),fiber:g("fiber")};
    if(t.calories<800||t.calories>8000){ toast("Calorie target should be between 800 and 8,000"); return; }
    MACROS.forEach(m=>{ if(!(t[m.key]>0)) t[m.key]=DEFAULT_TARGETS[m.key]; });
    state.targets=t;
    state.maintenance=g("maintenance")||state.maintenance;
    state.waterGoal=Math.max(1,Math.min(30,Math.round(g("water"))||DEFAULT_WATER));
    store.set("targets",state.targets); store.set("maintenance",state.maintenance); store.set("waterGoal",state.waterGoal);
    toast("Targets saved");
    state.tab="today"; render(); document.getElementById("screen").scrollTop=0;
  }
  else if(a==="resetTargets"){
    if(state.profile){ const d=MacroPlan.fromProfile(state.profile); delete d.proteinOwn; applyPlan(d); toast("Back to the numbers we worked out"); }
    else { state.targets={...DEFAULT_TARGETS}; state.maintenance=DEFAULT_MAINTENANCE; store.setAll({targets:state.targets, maintenance:state.maintenance}); }
    renderSettings();
  }
  else if(a==="doRecalc"){ if(showErrors(document.getElementById("pfBox"), FIELDS)) openPlanSheet(); }
});

/* ───────────────── boot ───────────────── */
const GOOGLE_G=`<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.5 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.5-4.1 7-10.2 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 019.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 000 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.3 0 11.7-2.1 15.6-5.7l-7.6-5.9c-2.1 1.4-4.8 2.3-8 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>`;
function startApp(){
  const t=store.get("targets"); if(t) state.targets={...DEFAULT_TARGETS,...t};
  const mnt=store.get("maintenance"); if(mnt) state.maintenance=mnt;
  const f=store.get("favorites"); if(f) state.favorites=f;
  const rc=store.get("recents"); if(Array.isArray(rc)) state.recents=rc;
  const ml=store.get("meals"); if(Array.isArray(ml)) state.meals=ml.filter(m=>m&&Array.isArray(m.items));
  const pr=store.get("profile"); if(pr) state.profile=pr;
  const wg=+store.get("waterGoal"); if(wg) state.waterGoal=wg;
  loadDay();
  render();
  if(offline) toast("You're offline — changes will sync when you're back");
  // New users set up their targets first; existing users (who already saved targets) aren't interrupted.
  if(!store.get("onboarded") && !t && !offline) openOnboarding();
  else if(!store.get("toured") && !offline) setTimeout(startTour,500);
  initAds();
}

/* ───────────────── ads (Google AdSense) ─────────────────
   Off until ADSENSE_CLIENT and ADSENSE_SLOT are set as environment variables in Vercel.
   One banner sits at the end of the Today, Trends and Review screens. It lives outside the
   re-rendered view so it isn't reloaded on every tap. */
const ad={client:"", slot:"", ready:false, pushed:false};
async function initAds(){
  try{
    const r=await fetch("/api/config",{credentials:"same-origin"}); if(!r.ok) return;
    const c=await r.json();
    if(!/^ca-pub-\d{10,20}$/.test(c.adsenseClient||"") || !/^\d{6,12}$/.test(c.adsenseSlot||"")) return;
    ad.client=c.adsenseClient; ad.slot=c.adsenseSlot;
    const sc=document.createElement("script");
    sc.async=true; sc.crossOrigin="anonymous";
    sc.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="+encodeURIComponent(ad.client);
    document.head.appendChild(sc);
    ad.ready=true; placeAd();
  }catch(e){}
}
function placeAd(){
  const box=document.getElementById("adbox"); if(!box) return;
  const show = ad.ready && state.tab!=="settings";
  box.hidden=!show;
  if(!show || ad.pushed) return;
  box.innerHTML=`<div class="ad-wrap"><div class="ad-label">Advertisement</div>
    <ins class="adsbygoogle" data-ad-client="${esc(ad.client)}" data-ad-slot="${esc(ad.slot)}" data-ad-format="horizontal" data-full-width-responsive="true"></ins></div>`;
  try{ (window.adsbygoogle=window.adsbygoogle||[]).push({}); ad.pushed=true; }catch(e){}
}
/* Sign-in illustration: today's plate as three macro arcs, with the numbers that matter. */
const LOCK_ART=(()=>{
  const r=64, C=2*Math.PI*r, g=14, P=C*0.42, Cb=C*0.26, F=C-3*g-P-Cb;
  const arc=(col,len,off)=>`<circle cx="180" cy="112" r="${r}" fill="none" stroke="${col}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${len.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 180 112)"/>`;
  const chip=(x,y,col,label,val)=>`<g transform="translate(${x} ${y})"><rect width="98" height="38" rx="19" fill="#1A201C" stroke="#252C27"/><circle cx="20" cy="19" r="5" fill="${col}"/><text x="32" y="16" font-size="10" fill="#8E968F" font-family="Geist,sans-serif">${label}</text><text x="32" y="29" font-size="13" font-weight="700" fill="#F1F5EE" font-family="Geist,sans-serif">${val}</text></g>`;
  return `<svg class="lock-art" viewBox="0 0 360 224" role="img" aria-label="A plate split into protein, carbs and fats">
    <circle cx="180" cy="112" r="${r}" fill="none" stroke="#1A201C" stroke-width="16"/>
    ${arc("#C4F042",P,0)}${arc("#46B1FF",Cb,P+g)}${arc("#FFAF38",F,P+g+Cb+g)}
    <circle cx="180" cy="112" r="45" fill="#141A16"/>
    <text x="180" y="110" text-anchor="middle" font-size="30" font-weight="700" fill="#F1F5EE" font-family="Geist,sans-serif" letter-spacing="-1.5">642</text>
    <text x="180" y="128" text-anchor="middle" font-size="11" fill="#8E968F" font-family="Geist,sans-serif">kcal · lunch</text>
    ${chip(4,30,"#C4F042","Protein","38 g")}${chip(260,70,"#46B1FF","Carbs","71 g")}${chip(14,160,"#FFAF38","Fats","22 g")}
  </svg>`;
})();
function showSignIn(err){
  const msgs={ not_allowed:"This Google account isn't on the access list for this app.", email_unverified:"Your Google email isn't verified." };
  const msg = err ? (msgs[err] || "Sign-in didn't complete — please try again.") : "";
  const wrap=document.createElement("div");
  wrap.className="lockwrap"; wrap.id="lock";
  wrap.innerHTML=`<div class="lock-inner">
    <div class="lock-brand">${logoSVG(32)}<span class="wordmark">macrolog</span></div>
    ${LOCK_ART}
    <h1 class="lock-t">Snap your plate.<br><em>Hit your protein.</em></h1>
    <p class="lock-s">Calories and macros in seconds, built for Indian meals.</p>
    <div class="lock-feats">
      <span class="lock-feat">${ICONS.camera(15)} Photo estimates</span>
      <span class="lock-feat">${ICONS.mic(15)} Say it in Hinglish</span>
      <span class="lock-feat">${ICONS.barcode(15)} Barcode scan</span>
      <span class="lock-feat">${ICONS.search(15)} 200+ foods, dosa to dal</span>
      <span class="lock-feat">${ICONS.trends(15)} Trends and a daily score</span>
    </div>
    <div class="lock-cta">
      <a class="btn-google pressable" href="/api/auth/login">${GOOGLE_G} Continue with Google</a>
      <div class="lock-err" role="alert">${esc(msg)}</div>
      <div class="lock-fine">By continuing you agree to the <a href="/terms.html">Terms</a> and <a href="/privacy.html">Privacy Policy</a>.</div>
    </div>
  </div>`;
  document.body.appendChild(wrap);
}
async function boot(){
  const params=new URLSearchParams(location.search);
  const authErr=params.get("auth_error");
  if(authErr) history.replaceState(null,"",location.pathname);
  const r=await store.load();
  if(r==="unauthorized"){ showSignIn(authErr); return; }
  startApp();
}
boot();
