// Recipes for the Cook tab. A step has:
//   hands  minutes you're busy doing it
//   timer  minutes it then cooks by itself (an alarm sounds at the end)
//   after  steps that must be finished (timer included) before it can start
// Order matters: it's the order you'd do them in. Times and amounts are a guide,
// not a tested recipe.

// Planned around one 40 x 30cm tray (everything bakes in one go) and an air fryer.
function toad() {
  return [
    { id: 'oven', title: 'Oven on', hands: 1, timer: 15, timerLabel: 'Oven heating',
      jobs: ['220°C (200°C if it’s a fan oven)', 'Shelf in the middle, nothing above the tray'] },
    { id: 'batter', title: 'Make the batter', hands: 8,
      jobs: ['280g plain flour and ½ tsp salt in the big bowl', 'Crack in 9 eggs, whisk to a thick smooth paste', 'Add 400ml milk a bit at a time, until no lumps (like single cream)', 'Pour into the jug and leave it on the side'] },
    { id: 'chop', title: 'Chop', hands: 10,
      jobs: ['Onion 1: 8 wedges, for the tray', 'Onion 2: thin slices, for the gravy', '1kg carrots: peel, cut into 1cm coins'] },
    { id: 'saus1', title: 'Sausages in', hands: 3, timer: 12, timerLabel: 'Sausages', after: ['oven'],
      jobs: ['4 tbsp rapeseed oil in the big metal tray', '24 sausages from frozen, in 2 rows of 12, pointing across the short side', 'Tuck the 8 onion wedges into the gaps', 'Into the oven'] },
    { id: 'onions', title: 'Start the gravy onions', hands: 2, timer: 12, timerLabel: 'Onions softening',
      jobs: ['Big pot on medium-low, 1 tbsp oil', 'Sliced onion and a pinch of salt, stir now and then'] },
    { id: 'batter1', title: 'Batter in', hands: 2, timer: 30, timerLabel: 'Toad in the oven: door shut', after: ['saus1', 'batter'],
      jobs: ['Ready when the oil shimmers and a drop of batter spits', 'Stir the jug', 'Tray out onto the hob or a board, pour in all the batter, straight back in', 'Do not open the oven door'] },
    { id: 'carrots', title: 'Carrots into the air fryer', hands: 2, timer: 12, timerLabel: 'Carrots',
      jobs: ['Toss the carrots with 1 tbsp oil and a pinch of salt', 'Into the basket, air fryer at 190°C'] },
    { id: 'gravy', title: 'Finish the gravy', hands: 8, after: ['onions'],
      jobs: ['Boil the kettle', 'Make about 800ml gravy, amounts as on the tub', 'Pour onto the onions, add 2 drained tins of butter beans, mash a few', 'Add 800g frozen peas, bring back to a bubble for 3 minutes', 'Lid on, heat off'] },
    { id: 'shake', title: 'Shake the carrots', hands: 1, timer: 10, timerLabel: 'Carrots, second half', after: ['carrots'],
      jobs: ['Shake the basket well, back in', 'Done when soft to a knife and browned at the edges'] },
    { id: 'box', title: 'Box the carrots and gravy', hands: 8, after: ['shake', 'gravy'],
      jobs: ['Share carrots and gravy between 8 boxes', 'Gravy to one side', 'Wash up while you wait'] },
    { id: 'finish', title: 'Cut and pack', hands: 8, after: ['batter1'],
      jobs: ['Done when tall, deep golden and crisp. Pale in the middle: add 5 minutes', 'Tray out. Oven off', 'Cut the long side into 4 and the short side in half: 8 pieces, 3 sausages each', 'One piece per box', 'Lids on once the steam stops, fridge or freezer within 2 hours'] },
  ];
}

export const RECIPES = [
  {
    id: 'toad',
    name: 'Veggie toad in the hole',
    portions: 8,
    result: 'Puffy batter with sausages in it, cut into squares, with roast carrots and onion, pea and butter bean gravy.',
    getOut: [
      '24 frozen meat-free sausages (3 packs), leave in the freezer for now',
      '280g plain flour, 9 medium eggs, 400ml lactose-free milk, salt',
      'Rapeseed oil',
      '2 big red onions, 1kg carrots, 800g frozen peas',
      '2 tins butter beans, gravy granules',
      'Big 40 x 30cm metal tray (never glass or ceramic with very hot oil)', 'Air fryer',
      'Big bowl, whisk, jug, big pot with lid, 8 boxes',
      'Check the sausage and gravy labels for milk',
      'Check the sausage pack for its oven time',
    ],
    steps: toad,
  },
];
