'use strict'
// Array positions are stable IDs. Each species has a local fruit at the same index.
// The two colours in each coat are the fur and its markings.
const goldCoat = [0xffaf26, 0xffed81]
const species = [
  {
    name: 'Prowler',
    bio: 0,
    height: 1.56,
    colors: ['Violet', 'Mint', 'Peach', 'Golden'],
    palette: [[0x955bba, 0xff86bf], [0x38b694, 0xffef9d], [0xf08b69, 0xffe1c4], goldCoat],
    lore: 'The groveflower on its brow catches a ride on every hunt, trading pollen with distant groves.',
  },
  {
    name: 'Rootknife',
    bio: 1,
    height: 1.84,
    colors: ['Dusk', 'Copper', 'Moss', 'Golden'],
    palette: [
      [0x374269, 0xff634e],
      [0xb85b3c, 0xffbe61],
      [0x658842, 0xf3fa98],
      [0xffc635, 0xeb6838],
    ],
    lore: 'It rattles saplings to scatter grazing pairs. In a bed of roots, only the flower gives it away.',
  },
  {
    name: 'Snowkeel',
    bio: 2,
    height: 1.68,
    colors: ['Glacier', 'Lilac', 'Pearl', 'Golden'],
    palette: [
      [0x6da5cf, 0x9df6ff],
      [0xb786d5, 0xffb1d6],
      [0xeeeefb, 0x668adc],
      [0xffc648, 0xfff9d1],
    ],
    lore: 'Each tunnel lets fresh air into the warm fungus beds that feed it all winter.',
  },
  {
    name: 'Sunfox',
    bio: 3,
    height: 1.84,
    colors: ['Russet', 'Lagoon', 'Orchid', 'Golden'],
    palette: [[0xcd6145, 0xffd26e], [0x299eab, 0xc3ffda], [0xb44786, 0xffc7dc], goldCoat],
    lore: 'It naps with its tail in a pool of slow time. Sometimes the tip wakes up a few steps late.',
  },
  {
    name: 'Hollow Elder',
    bio: 4,
    height: 2.18,
    colors: ['Slate', 'Fern', 'Plum', 'Golden'],
    palette: [[0x455b67, 0xff9ec2], [0x36885b, 0xc5ef63], [0x843d77, 0x8febf3], goldCoat],
    lore: 'The guardian taps its antlers on cracked branches. Canopy ants hurry over to mend the seam.',
  },
  {
    name: 'Clover Hare',
    bio: 0,
    height: 2.06,
    colors: ['Cream', 'Rose', 'Sky', 'Golden'],
    palette: [[0xffe2b9, 0xff887e], [0xe57290, 0xffcdb2], [0x7bbadc, 0xaaffd7], goldCoat],
    lore: 'At the second blink of a lantern orchid it ducks inside for nectar. One blink means a hungry mimic.',
  },
  {
    name: 'Mantleback',
    bio: 1,
    height: 1.65,
    colors: ['Chestnut', 'Mulberry', 'Jade', 'Golden'],
    palette: [[0x9d543b, 0xf4512a], [0x803460, 0xff95bc], [0x2d846d, 0x70e2ff], goldCoat],
    lore: 'A garden of moss and mushrooms rides on its back, softening fallen leaves for supper.',
  },
  {
    name: 'Steam Moth',
    bio: 2,
    height: 1.66,
    colors: ['Coral', 'Iris', 'Teal', 'Golden'],
    palette: [[0xe95561, 0xffbc6d], [0x7854c0, 0xf788dd], [0x187d96, 0x7cffe1], goldCoat],
    lore: 'When a Snowkeel breaks the crust, these little wings carry spores from one warm bed to the next.',
  },
  {
    name: 'Threshold Heron',
    bio: 3,
    height: 2.05,
    colors: ['Azure', 'Flamingo', 'Indigo', 'Golden'],
    palette: [[0x3f9fca, 0x9ef8ed], [0xec7190, 0xffd1ab], [0x49459a, 0xcfadfc], goldCoat],
    lore: 'It fishes outside the slow pools and nests within. A whole day passes in a single chick’s yawn.',
  },
  {
    name: 'Lily Hopper',
    bio: 5,
    height: 1.31,
    colors: ['Lime', 'Bluebell', 'Tangerine', 'Golden'],
    palette: [[0x72bc3f, 0xff86b7], [0x3997d0, 0xbeb0ff], [0xed763a, 0xfff29f], goldCoat],
    lore: 'The lily on its head takes root between its eyes. A long swim keeps both of them happy.',
  },
]

const fruits = [
  {
    name: 'Bloomberry',
    bio: 0,
    color: '#ff3152',
    lore: 'A dusting of groveflower pollen turns this berry bright red overnight.',
  },
  {
    name: 'Cinder Pear',
    bio: 1,
    color: '#ff822c',
    lore: 'It ripens twice, first on the branch and then under a blanket of warm leaves.',
  },
  {
    name: 'Frostgrape',
    bio: 2,
    color: '#654cda',
    lore: 'Even inside a frozen shell, the juice stays sweet and warm.',
  },
  {
    name: 'Honey Star',
    bio: 3,
    color: '#ffca28',
    lore: 'Five sunlit ridges hide five drops of nectar. The tide brings a fresh crop of seeds.',
  },
  {
    name: 'Crown Fig',
    bio: 4,
    color: '#ab399c',
    lore: 'Canopy ants carry the seeds to cracks high in the branches they hold together.',
  },
  {
    name: 'Dew Peach',
    bio: 0,
    color: '#ff8478',
    lore: 'Every morning in endless spring, one more bead of dew gathers under its skin.',
  },
  {
    name: 'Ember Gourd',
    bio: 1,
    color: '#e65e1b',
    lore: 'Its hollow shell catches hot spores from the leaf beds. Cold nights make it glow.',
  },
  {
    name: 'Bell Plum',
    bio: 2,
    color: '#36cef0',
    lore: 'A loose stone rings inside the fruit. The note guides pollinators through deep snow.',
  },
  {
    name: 'Tide Melon',
    bio: 3,
    color: '#55bb68',
    lore: 'Ripe melons float out of slow pools in summer, still striped with yesterday’s sunlight.',
  },
  {
    name: 'Lotus Pod',
    bio: 5,
    color: '#ef54ab',
    lore: 'Its seeds bob to the surface one at a time, each wrapped in a little bubble of air.',
  },
]
