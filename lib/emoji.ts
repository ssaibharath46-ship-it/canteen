// Picks a fun emoji for a dish from its name (used when a dish has no photo yet).
const MAP: [RegExp, string][] = [
  [/biryani|pulao|pulav/i, "🍛"], [/fried rice|egg rice|noodle|chowmein|hakka|manchurian/i, "🍜"], [/dosa|uttapam|pesarattu/i, "🥞"], [/idli|idly/i, "🍚"], [/vada|medu/i, "🍩"],
  [/poori|puri|chapati|roti|paratha|naan|kulcha/i, "🫓"], [/sandwich|toast/i, "🥪"], [/burger/i, "🍔"], [/pizza/i, "🍕"], [/samosa|puff|patties|pakora|bajji/i, "🥟"],
  [/roll|wrap|shawarma/i, "🌯"], [/fries|chips/i, "🍟"], [/coffee|tea|chai|latte/i, "☕"], [/juice|shake|lassi|milk|soda|cola|drink|water|lime/i, "🥤"],
  [/ice ?cream|kulfi|falooda/i, "🍨"], [/cake|pastry|brownie|donut|sweet|halwa|jamun/i, "🍰"], [/salad/i, "🥗"], [/egg|omelette|omelet/i, "🍳"], [/chicken|wings|kebab|tikka/i, "🍗"],
  [/fish|prawn/i, "🐟"], [/paneer/i, "🧀"], [/meal|thali|combo/i, "🍱"], [/curry|sambar|dal|rasam|gravy/i, "🍲"], [/rice|curd/i, "🍚"],
];
export const emojiFor = (name: string) => (MAP.find(([re]) => re.test(name)) || [null, "🍽️"])[1];
