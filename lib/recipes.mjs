// Recipes for the Cook tab. A step has:
//   hands  minutes you're busy doing it
//   timer  minutes it then cooks by itself (an alarm sounds at the end)
//   after  steps that must be finished (timer included) before it can start
// Order matters: it's the order you'd do them in. Times and amounts are a guide,
// not a tested recipe.

function toad({ tins = 1 } = {}) {
  const one = tins === 1;
  const steps = [
    { id: 'oven', title: 'Oven on', hands: 1, timer: 15, timerLabel: 'Oven heating',
      jobs: ['220°C (200°C if it’s a fan oven)', 'Shelf in the upper middle, nothing above the tin'] },
    { id: 'batter', title: 'Make the batter', hands: 8,
      jobs: ['280g plain flour and ½ tsp salt in the big bowl', 'Crack in 9 eggs, whisk to a thick smooth paste', 'Add 400ml milk a bit at a time, until no lumps (like single cream)', 'Pour into the jug and leave it on the side'] },
    { id: 'chop', title: 'Chop', hands: 10,
      jobs: ['Onion 1: 8 wedges, for the tin', 'Onion 2: thin slices, for the gravy', '1kg carrots: peel, cut into 1cm coins'] },
    { id: 'saus1', title: one ? 'Sausages in, round 1' : 'Sausages in', hands: 2, timer: 12, timerLabel: 'Sausages', after: ['oven'],
      jobs: one ? ['2 tbsp rapeseed oil in the metal tin', '12 sausages from frozen and 4 onion wedges', 'Into the oven'] : ['2 tbsp rapeseed oil in each metal tin', '12 sausages from frozen and 4 onion wedges in each', 'Both tins on the same shelf'] },
    { id: 'onions', title: 'Start the gravy onions', hands: 2, timer: 12, timerLabel: 'Onions softening',
      jobs: ['Frying pan on medium-low, 1 tbsp oil', 'Sliced onion and a pinch of salt, stir now and then'] },
    { id: 'batter1', title: one ? 'Batter in, round 1' : 'Batter in', hands: 2, timer: 28, timerLabel: 'Toad in the oven: door shut', after: ['saus1', 'batter'],
      jobs: ['Ready when the oil shimmers and a drop of batter spits', 'Stir the jug', `Tin out, pour in ${one ? 'half the batter' : 'half the batter into each'}, straight back in`, 'Do not open the oven door'] },
    { id: 'gravy', title: 'Finish the gravy', hands: 6, after: ['onions'],
      jobs: ['Boil the kettle', 'Make about 800ml gravy, amounts as on the tub', 'Pour onto the onions, add 2 drained tins of butter beans', 'Mash a few beans, simmer 3 minutes, lid on, heat off'] },
    { id: 'carrots', title: 'Carrots on', hands: 3, timer: 9, timerLabel: 'Carrots',
      jobs: ['Carrots into the big pot', 'Cover with boiling water and boil'] },
    { id: 'peas', title: 'Add the peas', hands: 1, timer: 3, timerLabel: 'Peas', after: ['carrots'],
      jobs: ['800g frozen peas into the carrot pot'] },
    { id: 'drain', title: 'Drain the veg', hands: 2, after: ['peas'], jobs: ['Drain, leave in the sieve to steam dry', 'Hob off'] },
  ];
  if (one) {
    steps.push(
      { id: 'saus2', title: 'Round 1 out, sausages in for round 2', hands: 3, timer: 12, timerLabel: 'Sausages', after: ['batter1'],
        jobs: ['Done when tall, deep golden and crisp. Pale in the middle: add 5 minutes', 'Lift the whole toad onto a board', 'Same tin: 2 tbsp oil, 12 sausages, 4 onion wedges'] },
      { id: 'box', title: 'Box the veg and gravy', hands: 8, after: ['drain', 'gravy'], jobs: ['Share carrots, peas and gravy between 8 boxes', 'Gravy to one side'] },
      { id: 'batter2', title: 'Batter in, round 2', hands: 2, timer: 28, timerLabel: 'Toad in the oven: door shut', after: ['saus2'],
        jobs: ['Stir the jug, pour in the rest, straight back in', 'Door stays shut'] },
      { id: 'wash', title: 'Wash up', hands: 10, jobs: ['Everything except the tin'] },
    );
  } else {
    steps.push({ id: 'box', title: 'Box the veg and gravy', hands: 8, after: ['drain', 'gravy'], jobs: ['Share carrots, peas and gravy between 8 boxes', 'Gravy to one side', 'Wash up while you wait'] });
  }
  steps.push({ id: 'finish', title: 'Cut and pack', hands: 8, after: [one ? 'batter2' : 'batter1'],
    jobs: ['Tin out. Oven off', 'Cut each toad into 4: 3 sausages a portion', 'One piece per box', 'Lids on once the steam stops, fridge or freezer within 2 hours'] });
  return steps;
}

export const RECIPES = [
  {
    id: 'toad',
    name: 'Veggie toad in the hole',
    portions: 8,
    result: 'Puffy batter with sausages in it, cut into squares, with carrots, peas and onion and butter bean gravy.',
    choice: { key: 'tins', label: 'Metal tins that fit side by side on one shelf', options: [1, 2] },
    getOut: [
      '24 frozen meat-free sausages (3 packs), leave in the freezer for now',
      '280g plain flour, 9 medium eggs, 400ml lactose-free milk, salt',
      'Rapeseed oil',
      '2 big red onions, 1kg carrots, 800g frozen peas',
      '2 tins butter beans, gravy granules',
      'Metal roasting tin, about 5cm deep (never glass or ceramic with very hot oil)',
      'Big bowl, whisk, jug, frying pan, big pot with lid, sieve, 8 boxes',
      'Check the sausage and gravy labels for milk',
      'Check the sausage pack for its oven time',
    ],
    steps: toad,
  },
];
