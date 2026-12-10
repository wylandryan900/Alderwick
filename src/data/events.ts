import { GameEvent } from '../types/game';

export const GAME_EVENTS: GameEvent[] = [
  {
    id: 'merchant_caravan',
    title: 'Riverland Merchant Caravan',
    speaker: 'envoy',
    speakerName: 'Aldric, Valley Envoy',
    description:
      'A heavily laden mule train has crossed the ford bearing dressed granite and iron tools. They offer a brisk trade before riding north.',
    minDay: 3,
    choices: [
      {
        label: 'Buy Cut Stone (35 Gold)',
        description: 'Trade 35 Gold for 30 Stone to speed masonry works.',
        cost: { gold: 35 },
        effects: { gold: -35, stone: 30, morale: 2 },
        outcomeText: 'Masontown wagons unloaded 30 dressed stone blocks at the Keep.',
      },
      {
        label: 'Sell Surplus Timber (25 Wood)',
        description: 'Trade 25 Wood for 45 Gold in silver coin.',
        cost: { wood: 25 },
        effects: { wood: -25, gold: 45 },
        outcomeText: 'The merchants paid 45 Gold in stamped silver for seasoned oak.',
      },
      {
        label: 'Grant Free Passage',
        description: 'Offer hospitality at no cost to build goodwill.',
        effects: { morale: 5 },
        outcomeText: 'Word of Alderwick’s fair roads spreads among traveling traders.',
      },
    ],
  },
  {
    id: 'wandering_settlers',
    title: 'Refugees from the Borderlands',
    speaker: 'envoy',
    speakerName: 'Aldric, Valley Envoy',
    description:
      'Three families displaced by highland squabbles stand at the timber gate asking for shelter and honest work in your fields.',
    minDay: 5,
    choices: [
      {
        label: 'Welcome Settlers (20 Food)',
        description: 'Share 20 Food to settle +3 Villagers immediately.',
        cost: { food: 20 },
        effects: { food: -20, population: 3, morale: 6 },
        outcomeText: 'Three hardy families joined Alderwick and pitched right into work.',
      },
      {
        label: 'Offer Temporary Rations (10 Gold)',
        description: 'Send them onward with coin for the road.',
        cost: { gold: 10 },
        effects: { gold: -10, morale: 2 },
        outcomeText: 'The travelers thanked your steward and continued down the river road.',
      },
      {
        label: 'Turn Them Away',
        description: 'Preserve existing stores for current villagers.',
        effects: { morale: -6 },
        outcomeText: 'Villagers murmured uneasily as the families departed at dusk.',
      },
    ],
  },
  {
    id: 'bandit_scouts',
    title: 'Brigands Spotted on the Ridge',
    speaker: 'guildmaster',
    speakerName: 'Bram, Master Builder',
    description:
      'Outriders spotted hooded marauders eyeing our grain carts from the eastern crags. Your watchmen await orders.',
    minDay: 8,
    choices: [
      {
        label: 'Fortify the Watch (20 Wood, 10 Stone)',
        description: 'Erect temporary palisades for +14 Defense over 6 days.',
        cost: { wood: 20, stone: 10 },
        effects: { wood: -20, stone: -10, defenseBonusDays: 14, morale: 4 },
        outcomeText: 'Timber spikes and torch braziers went up along the eastern approach.',
      },
      {
        label: 'Pay Protection Tribute (40 Gold)',
        description: 'Bribe the bandits to steer clear of Alderwick.',
        cost: { gold: 40 },
        effects: { gold: -40, morale: -4 },
        outcomeText: 'The raiders pocketed the silver and vanished into the pinewood.',
      },
      {
        label: 'Stand Ready with Existing Guard',
        description: 'Rely on your Watchtowers and Keep garrison.',
        effects: { morale: 2 },
        outcomeText: 'The village bell was readied and wardens doubled their night rounds.',
      },
    ],
  },
  {
    id: 'master_mason_visit',
    title: 'Master Builder’s Guild Audit',
    speaker: 'guildmaster',
    speakerName: 'Bram, Master Builder',
    description:
      'Apprentice masons from the royalshire are passing through and offer to inspect our timber frames and millstones.',
    minDay: 6,
    choices: [
      {
        label: 'Commission Guild Works (45 Gold)',
        description: 'Hire their crew for +25 Wood, +25 Stone, and +5 Morale.',
        cost: { gold: 45 },
        effects: { gold: -45, wood: 25, stone: 25, morale: 5 },
        outcomeText: 'Guild apprentices stocked the yards with fresh timber and dressed stone.',
      },
      {
        label: 'Host an Ale Supper (15 Food)',
        description: 'Trade recipes and drafting wisdom for +8 Morale.',
        cost: { food: 15 },
        effects: { food: -15, morale: 8, gold: 15 },
        outcomeText: 'Bram’s crew shared clever joinery tricks over stew and warm ale.',
      },
    ],
  },
  {
    id: 'harvest_fair',
    title: 'Chartered Harvest Fair',
    speaker: 'envoy',
    speakerName: 'Aldric, Valley Envoy',
    description:
      'Neighboring hamlets wish to gather on Alderwick green for a seasonal market fair of wool, cider, and grain.',
    minDay: 10,
    choices: [
      {
        label: 'Sponsor the Fair (25 Food, 15 Wood)',
        description: 'Host stalls and banners for +85 Gold and +10 Morale.',
        cost: { food: 25, wood: 15 },
        effects: { food: -25, wood: -15, gold: 85, morale: 10 },
        outcomeText: 'Bunting fluttered over the square as merchants filled the treasury.',
      },
      {
        label: 'Collect Gate Tolls Only',
        description: 'Keep expenses zero and take modest market duties.',
        effects: { gold: 30, morale: 2 },
        outcomeText: 'Peddlers paid modest gate silver and traded briskly until sunset.',
      },
    ],
  },
  {
    id: 'royal_tax_writ',
    title: 'The Crown’s Quarter-Year Writ',
    speaker: 'envoy',
    speakerName: 'Aldric, Valley Envoy',
    description:
      'A royal courier bears the Baron’s wax seal requesting either coin for the border roads or timber levies for bridge repairs.',
    minDay: 14,
    choices: [
      {
        label: 'Pay Coin Levy (50 Gold)',
        description: 'Send gold promptly to gain Crown favor (+6 Morale).',
        cost: { gold: 50 },
        effects: { gold: -50, morale: 6 },
        outcomeText: 'The Baron’s seal praised Alderwick’s prompt stewardship.',
      },
      {
        label: 'Send Timber & Grain (25 Wood, 20 Food)',
        description: 'Fulfill the writ with valley stores instead of coin.',
        cost: { wood: 25, food: 20 },
        effects: { wood: -25, food: -20, morale: 3 },
        outcomeText: 'Supply wagons rolled south under banner, keeping your treasury intact.',
      },
      {
        label: 'Petition for Exemption',
        description: 'Plead frontier hardship to keep all supplies.',
        effects: { morale: -7 },
        outcomeText: 'The courier rode off grim-faced, muttering of future audits.',
      },
    ],
  },
];
