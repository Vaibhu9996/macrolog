"use strict";

/* ───────────────── data ───────────────── */
// Generic starting point; every user sets their own targets in onboarding.
const DEFAULT_TARGETS = { calories:2000, protein:120, carbs:230, fats:65, fiber:30 };
const DEFAULT_MAINTENANCE = 2400;
const DEFAULT_WATER = 8;            // glasses of ~250 ml
const KCAL_PER_KG = 7700;           // approx energy stored in 1 kg of body fat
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
function forgetLocal(){ try{ const u=lastUser(); if(u) localStorage.removeItem(NS+"mirror:"+u); localStorage.removeItem(NS+"lastUser"); }catch(e){} }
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
  set(k,v){
    cache[k] = v; writeMirror();
    fetch(API, { method:"POST", credentials:"same-origin", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ key:k, value:v }) })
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
  camera:s=>I('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13" r="3.5"/>',s),
};

/* ───────────────── state ───────────────── */
const state = { date:todayKey(), day:emptyDay(), targets:{...DEFAULT_TARGETS}, maintenance:DEFAULT_MAINTENANCE, favorites:[], recents:[], profile:null, waterGoal:DEFAULT_WATER, tab:"today", user:null };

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

/* ───────────────── targets recalculation ───────────────── */
const ACTIVITY = {sedentary:1.2, light:1.375, moderate:1.55, very:1.725};
const PACE = {gentle:275, moderate:550, faster:825};          // daily kcal change for ~0.25 / 0.5 / 0.75 kg a week
const GAIN_PACE = {gentle:150, moderate:300, faster:450};      // lean-gain surplus
function recalc(s){
  const sexAdj = s.sex==="female" ? -161 : s.sex==="male" ? 5 : -78;   // Mifflin-St Jeor; "other" uses the midpoint
  const bmr = 10*s.weight + 6.25*s.height - 5*s.age + sexAdj;
  const tdee = bmr*(ACTIVITY[s.activity]||1.55);
  const shift = s.goal==="gain" ? (GAIN_PACE[s.pace]||300) : s.goal==="maintain" ? 0 : -(PACE[s.pace]||550);
  const floor = s.sex==="female" ? 1200 : 1400;
  const calories = Math.max(floor, Math.round((tdee+shift)/10)*10);
  const protein = Math.round(s.weight*s.proteinPerKg);
  const fats = Math.round(calories*0.27/9);
  const carbs = Math.max(0, Math.round((calories-protein*4-fats*9)/4));
  const fiber = Math.min(40, Math.round(calories/1000*14));
  return {calories, protein, carbs, fats, fiber, tdee:Math.round(tdee)};
}

/* ───────────────── status / pace copy ───────────────── */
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
// A plate split into three macro arcs: protein (lime), carbs (sky), fats (turmeric).
function logoSVG(s=30){
  const C=106.8, g=11, p=36, c=21, f=C-3*g-p-c;
  const arc=(col,len,off)=>`<circle cx="32" cy="32" r="17" stroke="${col}" stroke-dasharray="${len} ${C}" stroke-dashoffset="${-off}"/>`;
  return `<svg class="logo" width="${s}" height="${s}" viewBox="0 0 64 64" aria-hidden="true">
    <rect x=".75" y=".75" width="62.5" height="62.5" rx="17.5" fill="#0C100E" stroke="#2A322D" stroke-width="1.5"/>
    <g fill="none" stroke-width="7" stroke-linecap="round" transform="rotate(-90 32 32)">
      ${arc("#C4F042",p,0)}${arc("#46B1FF",c,p+g)}${arc("#FFAF38",f,p+g+c+g)}
    </g></svg>`;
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
  const g=GOAL_LABEL[goal()];
  return (first && state.date===todayKey() ? `Hi ${first} · ` : "") + `Goal: ${g.toLowerCase()}`;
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
      <span class="bal-kg num ${surplus&&goal()==="lose"?"over":""}">${surplus?"+":"−"}${kgWeek.toFixed(2)} kg/wk</span>
    </div>
    <div class="bal-bar ${surplus?"over":""}"><i style="width:${surplus?100:eatenPct}%"></i></div>
    <div class="bal-cap num"><span>Eaten <b>${fmt(consumed)}</b></span><span>${kgDay.toFixed(2)} kg ${surplus?"gained":"lost"} today</span></div>
    <div class="def-note">The weekly figure assumes every day looks like today. About 7,700 kcal is 1 kg of body weight.</div>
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

  const favHtml = state.favorites.length ? `
    <div class="block-head"><span class="bt">Quick add</span><span class="bs">Your favourites</span></div>
    <div class="fav-scroll">${state.favorites.map((f,i)=>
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
        </button>`).join("");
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
  const pts=keys.map(k=>({k, v:+w[k]}));
  const todayV=w[todayKey()]||"";
  let chart="", now="";
  if(pts.length>=1){
    const last=pts[pts.length-1].v;
    const change=pts.length>=2?round(last-pts[0].v):0;
    now=`<div class="wt-now"><span class="v num">${last}<small> kg</small></span>
      ${pts.length>=2?`<span class="delta num ${change>0?"up":""}">${change>0?"+":change<0?"−":""}${Math.abs(change)} kg</span>`:""}</div>`;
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
      <div class="field"><label for="wtIn">Today's weight (kg)</label><input id="wtIn" type="number" inputmode="decimal" step="0.1" min="20" max="400" value="${todayV}"></div>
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
        <div class="def-cell"><div class="def-v num" style="color:${col}">${kd.toFixed(2)}<span class="def-u">kg</span></div><div class="def-l">${sp?"gain today":"loss today"}</div></div>
        <div class="def-cell"><div class="def-v num" style="color:${col}">${kw.toFixed(2)}<span class="def-u">kg</span></div><div class="def-l">${sp?"gain a week":"loss a week"}</div></div>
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

/* ───────────────── profile form (onboarding + recalculate) ───────────────── */
let settingsTab="manual";
const BLANK_PROFILE={sex:"", age:"", height:"", weight:"", activity:"moderate", goal:"lose", pace:"moderate", proteinPerKg:1.6};
let draft={...BLANK_PROFILE};
function choiceRow(key, opts, cls=""){
  return `<div class="choice-grid ${cls}" role="radiogroup">${opts.map(([v,l])=>
    `<button type="button" class="choice ${String(draft[key])===String(v)?"on":""}" role="radio" aria-checked="${String(draft[key])===String(v)}" data-pf="${key}" data-v="${v}">${l}</button>`).join("")}</div>`;
}
function optList(key, opts){
  return `<div class="opt-list" role="radiogroup">${opts.map(([v,t,s,ic])=>
    `<button type="button" class="opt pressable ${String(draft[key])===String(v)?"on":""}" role="radio" aria-checked="${String(draft[key])===String(v)}" data-pf="${key}" data-v="${v}">
      <span class="oi">${ic}</span><span><span class="ot" style="display:block">${t}</span><span class="os" style="display:block">${s}</span></span>
    </button>`).join("")}</div>`;
}
const ACT_OPTS=[["sedentary","Mostly sitting","Desk job, little exercise"],["light","Lightly active","Exercise 1 to 3 times a week"],["moderate","Active","Exercise 3 to 5 times a week"],["very","Very active","Hard training 6 to 7 days a week"]];
function bodyFields(){
  return `<div class="field"><label>Sex (used in the calorie formula)</label></div>
    ${choiceRow("sex",[["female","Female"],["male","Male"],["other","Rather not say"]])}
    <div class="grid2">
      <div class="field"><label for="pf_age">Age</label><input id="pf_age" type="number" inputmode="numeric" min="13" max="100" data-pn="age" value="${draft.age}"></div>
      <div class="field"><label for="pf_height">Height (cm)</label><input id="pf_height" type="number" inputmode="decimal" min="120" max="230" data-pn="height" value="${draft.height}"></div>
      <div class="field"><label for="pf_weight">Weight (kg)</label><input id="pf_weight" type="number" inputmode="decimal" min="30" max="300" data-pn="weight" value="${draft.weight}"></div>
      <div class="field"><label for="pf_ppk">Protein (g per kg)</label><input id="pf_ppk" type="number" inputmode="decimal" step="0.1" min="0.8" max="2.4" data-pn="proteinPerKg" value="${draft.proteinPerKg}"></div>
    </div>`;
}
function paceChoices(){
  return draft.goal==="gain"
    ? [["gentle","Slow"],["moderate","Steady"],["faster","Faster"]]
    : [["gentle","0.25 kg/wk"],["moderate","0.5 kg/wk"],["faster","0.75 kg/wk"]];
}
function profileForm(){
  return `${bodyFields()}
    <div class="field" style="margin-top:12px"><label for="pf_act">Activity level</label>
      <select id="pf_act" data-ps="activity">
        ${ACT_OPTS.map(([v,l,s])=>`<option value="${v}" ${draft.activity===v?"selected":""}>${l}: ${s.toLowerCase()}</option>`).join("")}
      </select></div>
    <div class="field"><label>Goal</label></div>
    ${choiceRow("goal",[["lose","Lose weight"],["maintain","Maintain"],["gain","Build muscle"]])}
    ${draft.goal==="maintain"?"":`<div class="field"><label>Pace</label></div>${choiceRow("pace", paceChoices())}`}
    <div id="pfErr" class="lock-err" role="alert" style="color:var(--over-ink)"></div>`;
}
function readDraft(){
  const ok = draft.sex && +draft.age>=13 && +draft.age<=100 && +draft.height>=120 && +draft.height<=230 && +draft.weight>=30 && +draft.weight<=300;
  if(!ok) return null;
  return {sex:draft.sex, age:+draft.age, height:+draft.height, weight:+draft.weight, activity:draft.activity, goal:draft.goal, pace:draft.pace, proteinPerKg:Math.min(2.4,Math.max(0.8,+draft.proteinPerKg||1.6))};
}
function bindProfileForm(root, rerender){
  root.querySelectorAll("[data-pf]").forEach(b=>b.addEventListener("click",()=>{ draft[b.dataset.pf]=b.dataset.v; rerender(); }));
  root.querySelectorAll("[data-pn]").forEach(i=>i.addEventListener("input",()=>{ draft[i.dataset.pn]=i.value; }));
  root.querySelectorAll("[data-ps]").forEach(i=>i.addEventListener("change",()=>{ draft[i.dataset.ps]=i.value; }));
}
function applyProfile(prof){
  const r=recalc(prof);
  state.profile=prof;
  state.targets={calories:r.calories,protein:r.protein,carbs:r.carbs,fats:r.fats,fiber:r.fiber};
  state.maintenance=r.tdee;
  store.set("profile",prof); store.set("targets",state.targets); store.set("maintenance",state.maintenance);
  const w=store.get("weights")||{}; if(!w[todayKey()]){ w[todayKey()]=prof.weight; store.set("weights",w); }
}

/* First-run onboarding: one question per screen, then the plan */
function openOnboarding(){
  draft={...BLANK_PROFILE, ...(state.profile||{})};
  let step=0;
  const STEPS=4;
  const icon={lose:ICONS.trendDown(20), maintain:ICONS.minus(20), gain:ICONS.trophy(20)};
  function bodyOk(){ return draft.sex && +draft.age>=13 && +draft.age<=100 && +draft.height>=120 && +draft.height<=230 && +draft.weight>=30 && +draft.weight<=300; }
  function content(){
    if(step===0) return `<div class="ob-q">What's your goal?</div>
      <p class="ob-lead">We'll build your daily calories and protein around it. You can change it any time.</p>
      ${optList("goal",[["lose","Lose fat","Steady deficit, keep muscle",icon.lose],["maintain","Stay where I am","Eat at maintenance",icon.maintain],["gain","Build muscle","Small surplus, high protein",icon.gain]])}`;
    if(step===1) return `<div class="ob-q">A bit about you</div>
      <p class="ob-lead">Used only to estimate how much you burn in a day.</p>
      ${bodyFields()}<div id="pfErr" class="lock-err" role="alert" style="color:var(--over-ink)"></div>`;
    if(step===2) return `<div class="ob-q">How active are you?</div>
      <p class="ob-lead">Count workouts and how much you move at work.</p>
      ${optList("activity",ACT_OPTS.map(([v,t,s],i)=>[v,t,s,`<span class="num" style="font-weight:700">${i+1}</span>`]))}
      ${draft.goal==="maintain"?"":`<div class="field" style="margin-top:20px"><label>${draft.goal==="gain"?"How fast do you want to gain?":"How fast do you want to lose?"}</label></div>${choiceRow("pace",paceChoices())}`}`;
    const prof=readDraft(); const r=prof?recalc(prof):null;
    if(!r) return `<div class="ob-q">Almost there</div><p class="ob-lead">Go back and fill in your details.</p>`;
    const cells=[["Protein",r.protein,"var(--protein)"],["Carbs",r.carbs,"var(--carbs)"],["Fats",r.fats,"var(--fats)"],["Fiber",r.fiber,"var(--fiber)"]];
    return `<div class="ob-q">Your daily plan</div>
      <p class="ob-lead">Built from your details. Adjust it any time in Profile.</p>
      <div class="ob-result">
        <div class="rk">Eat about</div>
        <div class="rv num">${fmt(r.calories)}<small>kcal a day</small></div>
        <div class="rx num">You burn roughly ${fmt(r.tdee)} kcal a day. ${prof.goal==="lose"?`That's a deficit of about ${fmt(r.tdee-r.calories)} kcal.`:prof.goal==="gain"?`That's a surplus of about ${fmt(r.calories-r.tdee)} kcal.`:"That keeps you steady."}</div>
      </div>
      <div class="ob-macros">${cells.map(([l,v,c])=>`<div><b class="num">${v}g</b><span><i class="dot" style="background:${c};width:7px;height:7px"></i>${l}</span></div>`).join("")}</div>
      <p class="ob-fine">Estimates only, not medical advice. If you're pregnant, under 18 or managing a health condition, check your targets with a professional.</p>`;
  }
  function mount(){
    sheet.className="sheet tall";
    sheet.innerHTML=`<div class="grip"></div><div class="ob">
      <div class="ob-top">
        ${step>0?`<button class="sheet-x pressable" data-ob="back" aria-label="Back">${ICONS.chevL(18)}</button>`:""}
        <div class="ob-progress"><i style="width:${(step+1)/STEPS*100}%"></i></div>
        <span class="ob-step num">${step+1} of ${STEPS}</span>
        <button class="sheet-x pressable" data-ob="skip" aria-label="Skip setup">${ICONS.x(18)}</button>
      </div>
      <div class="ob-body">${content()}</div>
      <div class="ob-foot">
        ${step<STEPS-1?`<button class="btn-primary pressable" data-ob="next">Continue ${ICONS.chevR(17)}</button>`
          :`<button class="btn-primary btn-lime pressable" data-ob="save">${ICONS.check(17)} Start logging</button>`}
        ${step===0?`<button class="btn-ghost pressable" data-ob="skip">Skip and use standard targets</button>`:""}
      </div></div>`;
    bindProfileForm(sheet, mount);
    sheet.querySelectorAll('[data-ob="skip"]').forEach(b=>b.addEventListener("click",()=>{ store.set("onboarded",true); closeSheet(); if(!store.get("toured")) setTimeout(startTour,380); }));
    sheet.querySelector('[data-ob="back"]')?.addEventListener("click",()=>{ step--; mount(); });
    sheet.querySelector('[data-ob="next"]')?.addEventListener("click",()=>{
      if(step===1 && !bodyOk()){ document.getElementById("pfErr").textContent="Pick an option for sex and fill in age, height and weight."; return; }
      step++; mount();
    });
    sheet.querySelector('[data-ob="save"]')?.addEventListener("click",()=>{
      const prof=readDraft(); if(!prof){ step=1; mount(); return; }
      applyProfile(prof); store.set("onboarded",true); closeSheet(); render();
      if(!store.get("toured")) setTimeout(startTour,380); else toast("Your plan is set. Snap your first meal");
    });
  }
  mount(); scrim.classList.add("on");
}

/* ───────────────── RENDER: Profile (targets + account) ───────────────── */
function renderSettings(){
  const T=state.targets;
  const tabBtns=`<div class="seg" role="tablist">
    <button class="${settingsTab==="manual"?"on":""}" role="tab" aria-selected="${settingsTab==="manual"}" data-act="stab" data-st="manual">Edit numbers</button>
    <button class="${settingsTab==="calc"?"on":""}" role="tab" aria-selected="${settingsTab==="calc"}" data-act="stab" data-st="calc">Recalculate</button>
  </div>`;

  let body;
  if(settingsTab==="manual"){
    const rows=[["calories","Calories","kcal","var(--ink)"],["protein","Protein","g","var(--protein)"],["carbs","Carbs","g","var(--carbs)"],["fats","Fats","g","var(--fats)"],["fiber","Fiber","g","var(--fiber)"],["maintenance","You burn about","kcal","var(--faint)"],["water","Water","glasses","var(--water)"]];
    const val=k=>k==="maintenance"?state.maintenance:k==="water"?state.waterGoal:T[k];
    body=`
      ${rows.map(([k,l,u,c])=>`<div class="tgt-row"><label for="tf_${k}"><span class="dot" style="background:${c}"></span>${l}</label>
        <input id="tf_${k}" class="num" type="number" inputmode="decimal" min="0" data-tf="${k}" value="${val(k)}"><span class="u">${u}</span></div>`).join("")}
      <div class="hint" style="margin:10px 0 4px">"You burn about" is your maintenance. Your energy balance on Today is measured against it.</div>
      <div id="calCheck" class="num hint" style="text-align:center;margin:8px 0 14px"></div>
      <button class="btn-primary pressable" data-act="saveTargets">${ICONS.check(17)} Save targets</button>
      <button class="btn-ghost pressable" data-act="resetTargets">${ICONS.rotate(13)} Reset to standard targets</button>`;
  } else {
    body=`<div id="pfBox">${profileForm()}</div>
      <button class="btn-primary pressable" data-act="doRecalc">${ICONS.spark(17)} Calculate my targets</button>
      <p class="hint" style="text-align:center;margin-top:12px">Uses the Mifflin-St Jeor formula. Estimates only, not medical advice.</p>`;
  }

  const u=state.user;
  const head = `<div class="card">
      ${u?`<div class="profile-head">
        ${u.picture?`<img class="acct-pic" src="${esc(u.picture)}" alt="" referrerpolicy="no-referrer">`:`<div class="acct-pic acct-fallback">${esc(String(u.name||u.email||"?").charAt(0).toUpperCase())}</div>`}
        <div style="min-width:0"><div class="acct-name">${esc(u.name||"Signed in")}</div><div class="acct-email">${esc(u.email||"")}</div></div>
      </div>`:""}
      <div class="goal-strip" ${u?"":'style="margin-top:0"'}>
        <div class="gs"><b>${esc(GOAL_LABEL[goal()])}</b><span>Goal</span></div>
        <div class="gs"><b class="num">${fmt(T.calories)}</b><span>kcal a day</span></div>
        <div class="gs"><b class="num" style="color:var(--protein-ink)">${T.protein}g</b><span>protein</span></div>
      </div>
    </div>`;
  const account = u ? `<div class="card">
      <div class="sec-label">Account</div>
      <div class="menu-list">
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
    ${account}
    <div class="card">
      <div class="sec-label">About MacroLog</div>
      <div class="about">
        <b>Your log is saved to your account</b> and syncs across every device you sign in on. Photo estimates are AI-generated, so check them before saving.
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
    const rer=()=>{ box.innerHTML=profileForm(); bindProfileForm(box, rer); };
    bindProfileForm(box, rer);
  }
}
function updateCalCheck(){
  const get=k=>parseFloat(document.querySelector(`[data-tf="${k}"]`)?.value)||0;
  const macroCal=get("protein")*4+get("carbs")*4+get("fats")*9;
  const calTgt=get("calories");
  const el=document.getElementById("calCheck");
  if(!el) return;
  el.innerHTML=`Your macros add up to <b style="color:var(--ink2)">${fmt(macroCal)} kcal</b>`+
    (Math.abs(macroCal-calTgt)>60?` · <span style="color:var(--fats-ink)">calorie target is ${fmt(calTgt)}</span>`:"");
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
  {sel:".meal-add", t:"Add to a meal", s:"Search 200+ foods from dosa to dal, pick a portion, or type in your own."},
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
function openSheet(html, cls){ sheet.className="sheet"+(cls?" "+cls:""); sheet.innerHTML=html; scrim.classList.add("on"); }
function closeSheet(){ scrim.classList.remove("on"); }
scrim.addEventListener("click", e=>{ if(e.target===scrim) closeSheet(); });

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
function openAdd(mealKey, startMode){
  let cur=mealKey; lastMeal=cur;
  const addState={view:"search", q:"", picked:null, qty:100, mode:startMode||"search", photo:{step:"pick", preview:"", est:null, error:"", hint:""}};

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
    if(!r.length) return `<div class="nores">No match for “${esc(q)}”.<br>Snap a photo or use Custom to add it yourself.</div>`;
    return r.map(f=>{
      const idx=FOODS.indexOf(f); const ts=TAG_STYLE[f.tag]||TAG_QUIET;
      return `<button class="litem pressable" data-pick="${idx}">
        <div><div class="fi-name">${esc(f.name)}<span class="tagdot" style="background:${ts.bg};color:${ts.c}">${TAG_LABEL[f.tag]||f.tag}</span></div>
          <div class="fi-meta num">${f.per==="piece"?"per piece":"per 100 g"} · ${f.cal} kcal · <b style="color:var(--protein-ink);font-weight:600">${f.p}g protein</b></div></div>
        <span class="ladd">${ICONS.plus(16)}</span>
      </button>`;
    }).join("");
  }
  function recentsHtml(q){
    if(q.trim() || !state.recents.length) return "";
    return `<div class="recent-head">${ICONS.clock(12)} Recent</div>`+state.recents.slice(0,6).map((r,i)=>
      `<button class="litem pressable" data-recent="${i}">
        <div><div class="fi-name">${esc(r.name)}</div>
          <div class="fi-meta num">${esc(r.qtyLabel)} · ${Math.round(r.calories)} kcal · <b style="color:var(--protein-ink);font-weight:600">${round(r.protein)}g protein</b></div></div>
        <span class="ladd">${ICONS.plus(16)}</span>
      </button>`).join("")+`<div class="recent-head" style="margin-top:14px">All foods</div>`;
  }
  function searchView(){
    return `<div class="seg">
        <button class="${addState.mode==="photo"?"on":""}" data-mode="photo">${ICONS.camera(15)} Photo</button>
        <button class="${addState.mode==="search"?"on":""}" data-mode="search">${ICONS.search(15)} Search</button>
        <button class="${addState.mode==="custom"?"on":""}" data-mode="custom">${ICONS.pencil(15)} Custom</button>
      </div>
      ${ addState.mode==="search" ? `
        <div class="search">${ICONS.search(16)}<input id="qIn" aria-label="Search foods" placeholder="Search: dosa, paneer, oats, eggs…" value="${esc(addState.q)}"></div>
        <div class="list" id="resList">${recentsHtml(addState.q)}${results(addState.q)}</div>
      ` : addState.mode==="photo" ? photoView() : customView() }`;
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
    const steps=piece?[1,2,3,4]:[50,100,150,200,250];
    const c=compute(food, addState.qty||0);
    const chips=steps.map(s=>`<button class="chip ${addState.qty===s?"on":""}" data-q="${s}">${s}${piece?"":" g"}</button>`).join("");
    return `<button class="backlink pressable" data-act="back">${ICONS.chevL(14)} All foods</button>
      <div class="picked-name">${esc(food.name)}</div>
      <div class="picked-sub num" id="pvSub">${piece?"Per piece":"Per 100 g"}: ${food.cal} kcal · ${food.p}g protein · ${food.fib}g fiber</div>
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
    const body= addState.view==="search"? searchView() : portionView(addState.picked);
    sheet.className="sheet tall";
    sheet.innerHTML=shell(body);
    bind();
  }
  function bind(){
    sheet.querySelector('[data-act="close"]')?.addEventListener("click",closeSheet);
    sheet.querySelectorAll("[data-mealpick]").forEach(b=>b.addEventListener("click",()=>{ cur=b.dataset.mealpick; lastMeal=cur;
      sheet.querySelectorAll("[data-mealpick]").forEach(x=>{ const on=x===b; x.classList.toggle("on",on); x.setAttribute("aria-checked",on); });
      if(addState.view==="portion") refreshPreview(); else if(addState.mode==="photo" && addState.photo.step==="result") mount(); }));
    // segmented
    sheet.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>{ addState.mode=b.dataset.mode; addState.view="search"; mount(); }));
    // search box + result picking — delegate on the list container so taps keep
    // working as the results redraw on every keystroke
    const qIn=document.getElementById("qIn");
    if(qIn){ qIn.addEventListener("input",e=>{ addState.q=e.target.value; const rl=document.getElementById("resList"); if(rl) rl.innerHTML=recentsHtml(addState.q)+results(addState.q); }); }
    const resList=document.getElementById("resList");
    if(resList){ resList.addEventListener("click", e=>{
      const rb=e.target.closest("[data-recent]");
      if(rb){ addItem(cur, state.recents[+rb.dataset.recent]); closeSheet(); return; }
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
    // portion
    sheet.querySelector('[data-act="back"]')?.addEventListener("click",()=>{ addState.view="search"; addState.picked=null; mount(); });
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
  if(a==="tab"){ state.tab=el.dataset.tab; render(); document.getElementById("screen").scrollTop=0; }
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
  else if(a==="copyPrev"){ copyDay(dayShift(state.date,-1)); }
  else if(a==="water"){ const k="water:"+state.date; const n=Math.max(0,Math.min(30,(+store.get(k)||0)+parseInt(el.dataset.d))); store.set(k,n); render(); }
  else if(a==="saveWeight"){
    const v=parseFloat(document.getElementById("wtIn").value);
    if(!(v>=20 && v<=400)){ toast("Enter a weight between 20 and 400 kg"); return; }
    const w={...(store.get("weights")||{})}; w[todayKey()]=round(v); store.set("weights",w); render(); toast("Weight saved");
  }
  else if(a==="logout"){ logout(); }
  else if(a==="deleteAcct"){ openDeleteAccount(); }
  else if(a==="suggest"){ openSuggest(); }
  else if(a==="stab"){ settingsTab=el.dataset.st; if(settingsTab==="calc") draft={...BLANK_PROFILE, ...(state.profile||{})}; renderSettings(); }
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
  else if(a==="resetTargets"){ state.targets={...DEFAULT_TARGETS}; state.maintenance=DEFAULT_MAINTENANCE; store.set("targets",state.targets); store.set("maintenance",state.maintenance); renderSettings(); }
  else if(a==="doRecalc"){
    const prof=readDraft();
    if(!prof){ const e=document.getElementById("pfErr"); if(e) e.textContent="Please pick an option for sex and fill in age, height and weight."; return; }
    applyProfile(prof);
    settingsTab="manual"; renderSettings(); toast("New targets saved");
  }
});

/* ───────────────── boot ───────────────── */
const GOOGLE_G=`<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.5 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.5-4.1 7-10.2 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 019.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 000 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.3 0 11.7-2.1 15.6-5.7l-7.6-5.9c-2.1 1.4-4.8 2.3-8 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>`;
function startApp(){
  const t=store.get("targets"); if(t) state.targets={...DEFAULT_TARGETS,...t};
  const mnt=store.get("maintenance"); if(mnt) state.maintenance=mnt;
  const f=store.get("favorites"); if(f) state.favorites=f;
  const rc=store.get("recents"); if(Array.isArray(rc)) state.recents=rc;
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
