// --- GAME CONFIG & DATA ---
const ULTIMATE_ODDS = 1 / 99999999999; // Exact 1 in 99,999,999,999 boxes!

const RARITY_ORDER = [
    'common', 'rare', 'epic', 'legendary', 'mythic', 'secret', 'silent', 'ultimate',
    'enchanted_common', 'enchanted_rare', 'enchanted_mythic', 'enchanted_legendary', 'enchanted_silent', 'enchanted_ultimate'
];

const RARITY_LABELS = {
    common: 'Common',
    rare: 'Rare',
    epic: 'Epic',
    legendary: 'Legendary',
    mythic: 'Mythic',
    secret: 'Secret',
    silent: 'Silent',
    ultimate: 'ULTIMATE',
    enchanted_common: 'Enchanted Common',
    enchanted_rare: 'Enchanted Rare',
    enchanted_mythic: 'Enchanted Mythic',
    enchanted_legendary: 'Enchanted Legendary',
    enchanted_silent: 'Enchanted Silent',
    enchanted_ultimate: 'ENCHANTED ULTIMATE'
};

const RARITY_MULTIPLIERS = {
    common: 1,
    rare: 2,
    epic: 5,
    legendary: 15,
    mythic: 30,
    secret: 60,
    silent: 100,
    ultimate: 1000000,
    enchanted_common: 250,
    enchanted_rare: 750,
    enchanted_mythic: 5000,
    enchanted_legendary: 25000,
    enchanted_silent: 250000,
    enchanted_ultimate: 5000000
};

const SLOT_COSTS = [
    0, 1e6, 5e6, 2.5e7, 1e8, 5e8, 2.5e9, 1e10, 5e10, 2.5e11,
    1e12, 5e12, 2.5e13, 1e14, 5e14, 2.5e15, 1e16, 5e16, 2.5e17, 1e18
];

const NEST_COSTS = {
    common: 1000,
    rare: 5000,
    epic: 25000,
    legendary: 125000,
    mythic: 625000,
    secret: 3125000,
    silent: 15625000,
    ultimate: 100000000,
    enchanted_common: 5e7,
    enchanted_rare: 2e8,
    enchanted_mythic: 1e9,
    enchanted_legendary: 5e9,
    enchanted_silent: 2.5e10,
    enchanted_ultimate: 2e11
};

const PIGEON_TYPES = {
    base: { id: 'base', name: 'Basic Pigeon', rarity: 'common', chance: 0, color: 'rarity-common', cost: 0, iconUrl: '' },
    brown_pigeon: { id: 'brown_pigeon', name: 'Brown Pigeon', rarity: 'common', chance: 25, color: 'rarity-common', cost: 5000000, iconUrl: '' },
    hat: { id: 'hat', name: 'Hat Pigeon', rarity: 'common', chance: 20, color: 'rarity-common', cost: 10000000, iconUrl: '' },
    cool: { id: 'cool', name: 'Cool Pigeon', rarity: 'common', chance: 20, color: 'rarity-common', cost: 10000000, iconUrl: '' },
    dove: { id: 'dove', name: 'White Dove', rarity: 'rare', chance: 3.0, color: 'rarity-rare', cost: 50000000, iconUrl: '' },
    chef: { id: 'chef', name: 'Chef Pigeon', rarity: 'rare', chance: 3.0, color: 'rarity-rare', cost: 100000000, iconUrl: '' },
    car: { id: 'car', name: 'Car Pigeon', rarity: 'rare', chance: 2.0, color: 'rarity-rare', cost: 150000000, iconUrl: '' },
    cat: { id: 'cat', name: 'Cat Pigeon', rarity: 'rare', chance: 2.0, color: 'rarity-rare', cost: 150000000, iconUrl: '' },
    pirate: { id: 'pirate', name: 'Pirate Pigeon', rarity: 'rare', chance: 2.0, color: 'rarity-rare', cost: 150000000, iconUrl: '' },
    hawk: { id: 'hawk', name: 'Hawk Pigeon', rarity: 'epic', chance: 0.8, color: 'rarity-epic', cost: 2000000000, iconUrl: '' },
    guinea_pig: { id: 'guinea_pig', name: 'Guinea Pig', rarity: 'epic', chance: 0.7, color: 'rarity-epic', cost: 3500000000, iconUrl: '' },
    wolf: { id: 'wolf', name: 'Wolf Pigeon', rarity: 'epic', chance: 0.6, color: 'rarity-epic', cost: 5000000000, iconUrl: '' },
    super: { id: 'super', name: 'Super Pigeon', rarity: 'epic', chance: 0.6, color: 'rarity-epic', cost: 5000000000, iconUrl: '' },
    robot: { id: 'robot', name: 'Robot Pigeon', rarity: 'epic', chance: 0.6, color: 'rarity-epic', cost: 5000000000, iconUrl: '' },
    ninja: { id: 'ninja', name: 'Ninja Pigeon', rarity: 'epic', chance: 0.6, color: 'rarity-epic', cost: 5000000000, iconUrl: '' },
    wizard: { id: 'wizard', name: 'Wizard Pigeon', rarity: 'epic', chance: 0.6, color: 'rarity-epic', cost: 5000000000, iconUrl: '' },
    cyborg: { id: 'cyborg', name: 'Cyborg Pigeon', rarity: 'epic', chance: 0.6, color: 'rarity-epic', cost: 5000000000, iconUrl: '' },
    zombie: { id: 'zombie', name: 'Zombie Pigeon', rarity: 'epic', chance: 0.5, color: 'rarity-epic', cost: 5000000000, iconUrl: '' },
    demon: { id: 'demon', name: 'Demon Pigeon', rarity: 'epic', chance: 0.4, color: 'rarity-epic', cost: 10000000000, iconUrl: '' },
    phoenix: { id: 'phoenix', name: 'Phoenix', rarity: 'legendary', chance: 0.2, color: 'rarity-legendary', cost: 150000000000, iconUrl: '' },
    worm: { id: 'worm', name: 'Sigeon Worm', rarity: 'legendary', chance: 0.16, color: 'rarity-legendary', cost: 250000000000, iconUrl: '' },
    ghost: { id: 'ghost', name: 'Ghost Pigeon', rarity: 'legendary', chance: 0.16, color: 'rarity-legendary', cost: 250000000000, iconUrl: '' },
    astronaut: { id: 'astronaut', name: 'Astro Pigeon', rarity: 'legendary', chance: 0.16, color: 'rarity-legendary', cost: 250000000000, iconUrl: '' },
    alien: { id: 'alien', name: 'Alien Pigeon', rarity: 'legendary', chance: 0.16, color: 'rarity-legendary', cost: 250000000000, iconUrl: '' },
    vampire: { id: 'vampire', name: 'Vamp Pigeon', rarity: 'legendary', chance: 0.16, color: 'rarity-legendary', cost: 250000000000, iconUrl: '' },
    diamond: { id: 'diamond', name: 'Diamond Pigeon', rarity: 'legendary', chance: 0.15, color: 'rarity-legendary', cost: 250000000000, iconUrl: '' },
    mecha_dog: { id: 'mecha_dog', name: 'Mecha Dog', rarity: 'legendary', chance: 0.12, color: 'rarity-legendary', cost: 500000000000, iconUrl: '' },
    griffin: { id: 'griffin', name: 'Griffin Pigeon', rarity: 'mythic', chance: 0.06, color: 'rarity-mythic', cost: 5000000000000, iconUrl: '' },
    waffle: { id: 'waffle', name: 'Waffle Pigeon', rarity: 'mythic', chance: 0.05, color: 'rarity-mythic', cost: 10000000000000, iconUrl: '' },
    golden: { id: 'golden', name: 'Golden Pigeon', rarity: 'mythic', chance: 0.04, color: 'rarity-mythic', cost: 15000000000000, iconUrl: '' },
    king: { id: 'king', name: 'King Pigeon', rarity: 'mythic', chance: 0.04, color: 'rarity-mythic', cost: 15000000000000, iconUrl: '' },
    dragon: { id: 'dragon', name: 'Dragon Pigeon', rarity: 'mythic', chance: 0.04, color: 'rarity-mythic', cost: 15000000000000, iconUrl: '' },
    angel: { id: 'angel', name: 'Angel Pigeon', rarity: 'mythic', chance: 0.04, color: 'rarity-mythic', cost: 15000000000000, iconUrl: '' },
    rainbow: { id: 'rainbow', name: 'Rainbow Pigeon', rarity: 'mythic', chance: 0.03, color: 'rarity-mythic', cost: 15000000000000, iconUrl: '' },
    neon: { id: 'neon', name: 'Neon Pigeon', rarity: 'mythic', chance: 0.03, color: 'rarity-mythic', cost: 15000000000000, iconUrl: '' },
    time_traveler: { id: 'time_traveler', name: 'Chrono Pigeon', rarity: 'mythic', chance: 0.025, color: 'rarity-mythic', cost: 25000000000000, iconUrl: '' },
    glitch: { id: 'glitch', name: 'Glitch Pigeon', rarity: 'mythic', chance: 0.02, color: 'rarity-mythic', cost: 50000000000000, iconUrl: '' },
    swan: { id: 'swan', name: 'Secret Swan', rarity: 'secret', chance: 0.004, color: 'rarity-secret', cost: 500000000000000, iconUrl: '' },
    friend: { id: 'friend', name: 'Blackbird Friend', rarity: 'secret', chance: 0.004, color: 'rarity-secret', cost: 500000000000000, iconUrl: '' },
    dino: { id: 'dino', name: 'Super Dino', rarity: 'secret', chance: 0.004, color: 'rarity-secret', cost: 500000000000000, iconUrl: '' },
    dragon_wolf: { id: 'dragon_wolf', name: 'Dragon Wolf', rarity: 'secret', chance: 0.004, color: 'rarity-secret', cost: 500000000000000, iconUrl: '' },
    fire: { id: 'fire', name: 'Fire Pigeon', rarity: 'secret', chance: 0.004, color: 'rarity-secret', cost: 500000000000000, iconUrl: '' },
    pixel: { id: 'pixel', name: 'Pixel Pigeon', rarity: 'secret', chance: 0.004, color: 'rarity-secret', cost: 500000000000000, iconUrl: '' },
    void: { id: 'void', name: 'Void Pigeon', rarity: 'secret', chance: 0.004, color: 'rarity-secret', cost: 500000000000000, iconUrl: '' },
    hidden_pigeon: { id: 'hidden_pigeon', name: 'Hidden Shapeshifter', rarity: 'secret', chance: 0, hidden: true, color: 'rarity-secret', cost: Number.MAX_SAFE_INTEGER, iconUrl: '' },
    space_dog: { id: 'space_dog', name: 'Space Dog', rarity: 'silent', chance: 0.0005, color: 'rarity-silent', cost: 10000000000000000, iconUrl: '' },
    godly_fire: { id: 'godly_fire', name: 'Godly Fire', rarity: 'silent', chance: 0.0005, color: 'rarity-silent', cost: 10000000000000000, iconUrl: '' },
    ozzy: { id: 'ozzy', name: 'Ozzy (Golden Retriever)', rarity: 'silent', chance: 0.0005, color: 'rarity-silent', cost: 10000000000000000, iconUrl: '' },
    pepper: { id: 'pepper', name: 'Pepper (Labradoodle)', rarity: 'silent', chance: 0.0005, color: 'rarity-silent', cost: 10000000000000000, iconUrl: '' },
    quantum: { id: 'quantum', name: 'Quantum Pigeon', rarity: 'silent', chance: 0.0005, color: 'rarity-silent', cost: 10000000000000000, iconUrl: '' },
    sunny: { id: 'sunny', name: 'Sunny (Wood Pigeon)', rarity: 'silent', chance: 0.000005, color: 'rarity-silent', cost: Number.MAX_SAFE_INTEGER, iconUrl: '' },
    worca: { id: 'worca', name: 'Worca (Wolf-Orca)', rarity: 'silent', chance: 0.000005, color: 'rarity-silent', cost: Number.MAX_SAFE_INTEGER, iconUrl: '' },
    ultimate_dragon: { id: 'ultimate_dragon', name: 'Inferno Dragon', rarity: 'ultimate', chance: ULTIMATE_ODDS, color: 'rarity-ultimate', cost: Number.MAX_SAFE_INTEGER, iconUrl: '' },
    shadow_dragon: { id: 'shadow_dragon', name: 'Shadow Dragon', rarity: 'ultimate', chance: ULTIMATE_ODDS, color: 'rarity-ultimate', cost: Number.MAX_SAFE_INTEGER, iconUrl: '' },
    ultimate_phoenix: { id: 'ultimate_phoenix', name: 'Ultimate Phoenix', rarity: 'ultimate', chance: ULTIMATE_ODDS, color: 'rarity-ultimate', cost: Number.MAX_SAFE_INTEGER, iconUrl: '' },
    ice_dragon: { id: 'ice_dragon', name: 'Ice Dragon', rarity: 'ultimate', chance: ULTIMATE_ODDS, color: 'rarity-ultimate', cost: Number.MAX_SAFE_INTEGER, iconUrl: '' },
    niels_pigeon: { id: 'niels_pigeon', name: 'Niels Pigeon', rarity: 'ultimate', chance: 0, hidden: true, color: 'rarity-ultimate', cost: Number.MAX_SAFE_INTEGER, iconUrl: '' },

    // --- ENCHANTED PIGEONS (33) ---
    // Enchanted Common (5)
    e_fairy: { id: 'e_fairy', name: 'Fairy Pigeon', rarity: 'enchanted_common', enchanted: true, chance: 20, color: 'rarity-enchanted_common', cost: 1e18, iconUrl: '' },
    e_cookie: { id: 'e_cookie', name: 'Cookie Pigeon', rarity: 'enchanted_common', enchanted: true, chance: 20, color: 'rarity-enchanted_common', cost: 1e18, iconUrl: '' },
    e_spider: { id: 'e_spider', name: 'Spider Pigeon', rarity: 'enchanted_common', enchanted: true, chance: 20, color: 'rarity-enchanted_common', cost: 1e18, iconUrl: '' },
    e_chicken: { id: 'e_chicken', name: 'Chicken Pigeon', rarity: 'enchanted_common', enchanted: true, chance: 20, color: 'rarity-enchanted_common', cost: 1e18, iconUrl: '' },
    e_berry: { id: 'e_berry', name: 'Berry Pigeon', rarity: 'enchanted_common', enchanted: true, chance: 20, color: 'rarity-enchanted_common', cost: 1e18, iconUrl: '' },

    // Enchanted Rare (6)
    e_melon: { id: 'e_melon', name: 'Melon Pigeon', rarity: 'enchanted_rare', enchanted: true, chance: 10, color: 'rarity-enchanted_rare', cost: 1e19, iconUrl: '' },
    e_lemon: { id: 'e_lemon', name: 'Lemon Pigeon', rarity: 'enchanted_rare', enchanted: true, chance: 10, color: 'rarity-enchanted_rare', cost: 1e19, iconUrl: '' },
    e_strawberry: { id: 'e_strawberry', name: 'Strawberry Pigeon', rarity: 'enchanted_rare', enchanted: true, chance: 10, color: 'rarity-enchanted_rare', cost: 1e19, iconUrl: '' },
    e_grape: { id: 'e_grape', name: 'Grape Pigeon', rarity: 'enchanted_rare', enchanted: true, chance: 10, color: 'rarity-enchanted_rare', cost: 1e19, iconUrl: '' },
    e_horse: { id: 'e_horse', name: 'Horse Pigeon', rarity: 'enchanted_rare', enchanted: true, chance: 10, color: 'rarity-enchanted_rare', cost: 1e19, iconUrl: '' },
    e_water_rare: { id: 'e_water_rare', name: 'Water Pigeon', rarity: 'enchanted_rare', enchanted: true, chance: 10, color: 'rarity-enchanted_rare', cost: 1e19, iconUrl: '' },

    // Enchanted Mythic (6)
    e_snake: { id: 'e_snake', name: 'Snake Pigeon', rarity: 'enchanted_mythic', enchanted: true, chance: 3, color: 'rarity-enchanted_mythic', cost: 1e20, iconUrl: '' },
    e_snow_owl: { id: 'e_snow_owl', name: 'Snow Owl Pigeon', rarity: 'enchanted_mythic', enchanted: true, chance: 3, color: 'rarity-enchanted_mythic', cost: 1e20, iconUrl: '' },
    e_baby: { id: 'e_baby', name: 'Baby Pigeon', rarity: 'enchanted_mythic', enchanted: true, chance: 3, color: 'rarity-enchanted_mythic', cost: 1e20, iconUrl: '' },
    e_warrior: { id: 'e_warrior', name: 'Warrior Pigeon', rarity: 'enchanted_mythic', enchanted: true, chance: 3, color: 'rarity-enchanted_mythic', cost: 1e20, iconUrl: '' },
    e_jay: { id: 'e_jay', name: 'Jay Pigeon', rarity: 'enchanted_mythic', enchanted: true, chance: 3, color: 'rarity-enchanted_mythic', cost: 1e20, iconUrl: '' },
    e_shoebill: { id: 'e_shoebill', name: 'Shoebill Pigeon', rarity: 'enchanted_mythic', enchanted: true, chance: 3, color: 'rarity-enchanted_mythic', cost: 1e20, iconUrl: '' },

    // Enchanted Legendary (6)
    e_secretary: { id: 'e_secretary', name: 'Secretary Pigeon', rarity: 'enchanted_legendary', enchanted: true, chance: 0.8, color: 'rarity-enchanted_legendary', cost: 1e21, iconUrl: '' },
    e_blaze: { id: 'e_blaze', name: 'Blaze Pigeon', rarity: 'enchanted_legendary', enchanted: true, chance: 0.8, color: 'rarity-enchanted_legendary', cost: 1e21, iconUrl: '' },
    e_snowstorm: { id: 'e_snowstorm', name: 'Snowstorm Pigeon', rarity: 'enchanted_legendary', enchanted: true, chance: 0.8, color: 'rarity-enchanted_legendary', cost: 1e21, iconUrl: '' },
    e_water_legend: { id: 'e_water_legend', name: 'Tidal Water Pigeon', rarity: 'enchanted_legendary', enchanted: true, chance: 0.8, color: 'rarity-enchanted_legendary', cost: 1e21, iconUrl: '' },
    e_lightning: { id: 'e_lightning', name: 'Lightning Pigeon', rarity: 'enchanted_legendary', enchanted: true, chance: 0.8, color: 'rarity-enchanted_legendary', cost: 1e21, iconUrl: '' },
    e_prehistoric: { id: 'e_prehistoric', name: 'Prehistoric Pigeon', rarity: 'enchanted_legendary', enchanted: true, chance: 0.8, color: 'rarity-enchanted_legendary', cost: 1e21, iconUrl: '' },

    // Enchanted Silent (5)
    e_magic_pepper: { id: 'e_magic_pepper', name: 'Magic Pepper', rarity: 'enchanted_silent', enchanted: true, chance: 0.08, color: 'rarity-enchanted_silent', cost: 1e23, iconUrl: '' },
    e_magic_ozzy: { id: 'e_magic_ozzy', name: 'Magic Ozzy', rarity: 'enchanted_silent', enchanted: true, chance: 0.08, color: 'rarity-enchanted_silent', cost: 1e23, iconUrl: '' },
    e_zeus: { id: 'e_zeus', name: 'Zeus Pigeon', rarity: 'enchanted_silent', enchanted: true, chance: 0.08, color: 'rarity-enchanted_silent', cost: 1e23, iconUrl: '' },
    e_laser: { id: 'e_laser', name: 'Laser Pigeon', rarity: 'enchanted_silent', enchanted: true, chance: 0.08, color: 'rarity-enchanted_silent', cost: 1e23, iconUrl: '' },
    e_fluffy: { id: 'e_fluffy', name: 'Fluffy Pigeon', rarity: 'enchanted_silent', enchanted: true, chance: 0.08, color: 'rarity-enchanted_silent', cost: 1e23, iconUrl: '' },

    // Enchanted Ultimate (5)
    e_lava_dragon: { id: 'e_lava_dragon', name: 'Lava Dragon', rarity: 'enchanted_ultimate', enchanted: true, chance: ULTIMATE_ODDS, color: 'rarity-enchanted_ultimate', cost: Number.MAX_SAFE_INTEGER, iconUrl: '' },
    e_river_god: { id: 'e_river_god', name: 'The River God', rarity: 'enchanted_ultimate', enchanted: true, chance: ULTIMATE_ODDS, color: 'rarity-enchanted_ultimate', cost: Number.MAX_SAFE_INTEGER, iconUrl: '' },
    e_rainbow_dragon: { id: 'e_rainbow_dragon', name: 'The Rainbow Dragon', rarity: 'enchanted_ultimate', enchanted: true, chance: ULTIMATE_ODDS, color: 'rarity-enchanted_ultimate', cost: Number.MAX_SAFE_INTEGER, iconUrl: '' },
    e_the_cat: { id: 'e_the_cat', name: 'The Cat', rarity: 'enchanted_ultimate', enchanted: true, chance: ULTIMATE_ODDS, color: 'rarity-enchanted_ultimate', cost: Number.MAX_SAFE_INTEGER, iconUrl: '' },
    e_frost_dragon: { id: 'e_frost_dragon', name: 'Frost Dragon', rarity: 'enchanted_ultimate', enchanted: true, chance: ULTIMATE_ODDS, color: 'rarity-enchanted_ultimate', cost: Number.MAX_SAFE_INTEGER, iconUrl: '' }
};

// Dynamic Mine Atmospheres
const MINES = [
    { name: "Diamond Mine", rockColor: 0x475569, crystalColor: 0x38bdf8, multiplier: 1, unlockCost: 0, skyTop: 0x0f172a, skyBottom: 0x60a5fa, lightOffset: 0xffffff, groundBase: '#2d1c10', groundAccent: '#1a1008', ambientParticle: 0x7dd3fc },
    { name: "Ruby Mine", rockColor: 0x3b1d2a, crystalColor: 0xf43f5e, multiplier: 5, unlockCost: 500000, skyTop: 0x2a0a14, skyBottom: 0xfb7185, lightOffset: 0xffd1dc, groundBase: '#33141c', groundAccent: '#1c090e', ambientParticle: 0xfda4af },
    { name: "Emerald Mine", rockColor: 0x1a2e25, crystalColor: 0x10b981, multiplier: 25, unlockCost: 25000000, skyTop: 0x062016, skyBottom: 0x6ee7b7, lightOffset: 0xd1fae5, groundBase: '#13261d', groundAccent: '#091711', ambientParticle: 0x6ee7b7 },
    { name: "Amethyst Mine", rockColor: 0x24194a, crystalColor: 0xa855f7, multiplier: 100, unlockCost: 1000000000, skyTop: 0x140b2e, skyBottom: 0xc084fc, lightOffset: 0xe9d5ff, groundBase: '#1b1236', groundAccent: '#0e0820', ambientParticle: 0xd8b4fe },
    { name: "Obsidian Mine", rockColor: 0x141010, crystalColor: 0xf97316, multiplier: 500, unlockCost: 100000000000, skyTop: 0x090200, skyBottom: 0x7c2d12, lightOffset: 0xffb38a, groundBase: '#1c110d', groundAccent: '#0c0604', ambientParticle: 0xfb923c },
    { name: "Cosmic Mine", rockColor: 0x0f172a, crystalColor: 0xe2e8f0, multiplier: 2500, unlockCost: 50000000000000, skyTop: 0x020014, skyBottom: 0x312e81, lightOffset: 0xdbeafe, groundBase: '#0b0d24', groundAccent: '#040512', ambientParticle: 0xffffff },
    { name: "Inferno Core", rockColor: 0x1c0808, crystalColor: 0xff3b00, multiplier: 15000, unlockCost: 25000000000000000, skyTop: 0x140200, skyBottom: 0xb91c1c, lightOffset: 0xffcc99, groundBase: '#260905', groundAccent: '#120302', ambientParticle: 0xffaa00 },
    { name: "Fairy Glade", rockColor: 0x3b1d4a, crystalColor: 0xf472b6, multiplier: 100000, unlockCost: 1e18, skyTop: 0x1e0933, skyBottom: 0xf9a8d4, lightOffset: 0xffe4f0, groundBase: '#1b3826', groundAccent: '#0d2116', ambientParticle: 0xf9a8d4, enchanted: true },
    { name: "Crystal Blossom Grove", rockColor: 0x2e1a47, crystalColor: 0xc084fc, multiplier: 750000, unlockCost: 5e19, skyTop: 0x1a0b2e, skyBottom: 0xe9d5ff, lightOffset: 0xf3e8ff, groundBase: '#26183b', groundAccent: '#140b24', ambientParticle: 0xe879f9, enchanted: true },
    { name: "Starlight Cloud Kingdom", rockColor: 0x1e293b, crystalColor: 0x38bdf8, multiplier: 5000000, unlockCost: 2e21, skyTop: 0x0c1938, skyBottom: 0xbae6fd, lightOffset: 0xe0f2fe, groundBase: '#1e3a5f', groundAccent: '#0f1f38', ambientParticle: 0xfef08a, enchanted: true },
    { name: "Imperial Dragon Sanctum", rockColor: 0x29150e, crystalColor: 0xfacc15, multiplier: 40000000, unlockCost: 1e23, skyTop: 0x1c0805, skyBottom: 0xf59e0b, lightOffset: 0xfef3c7, groundBase: '#2e160a', groundAccent: '#170a04', ambientParticle: 0xfde047, enchanted: true },
    { name: "Aether Eternity Core", rockColor: 0x0f172a, crystalColor: 0x67e8f9, multiplier: 500000000, unlockCost: 5e24, skyTop: 0x040114, skyBottom: 0x38bdf8, lightOffset: 0xffffff, groundBase: '#0b1026', groundAccent: '#030512', ambientParticle: 0x67e8f9, enchanted: true },
    { name: "Niels Mine", rockColor: 0x1e1b4b, crystalColor: 0xfacc15, multiplier: 1000000000, unlockCost: 0, skyTop: 0x090524, skyBottom: 0x38bdf8, lightOffset: 0xfef08a, groundBase: '#1e1640', groundAccent: '#0d0924', ambientParticle: 0xfacc15, secretMine: true }
];

const ACHIEVEMENTS = [
    { id: 'first_mine', name: 'First Strike', desc: 'Mine your first stones', reward: 2500, check: (s) => s.totalMines >= 1 },
    { id: 'combo_25', name: 'Hot Streak', desc: 'Reach a 25x mining combo', reward: 25000, check: (s) => s.maxCombo >= 25 },
    { id: 'combo_50', name: 'Mining Fever!', desc: 'Trigger 50x Fever Mode', reward: 250000, check: (s) => s.maxCombo >= 50 },
    { id: 'collect_10', name: 'Flock Builder', desc: 'Discover 10 unique pigeons', reward: 100000, check: (s) => Object.keys(s.inventory).filter(k => k !== 'base' && (s.inventory[k].m + s.inventory[k].f) > 0).length >= 10 },
    { id: 'collect_25', name: 'Pigeon Master', desc: 'Discover 25 unique pigeons', reward: 10000000, check: (s) => Object.keys(s.inventory).filter(k => k !== 'base' && (s.inventory[k].m + s.inventory[k].f) > 0).length >= 25 },
    { id: 'golden_1', name: 'Golden Touch', desc: 'Catch a flying Golden Pigeon', reward: 500000, check: (s) => s.goldenCaught >= 1 },
    { id: 'rebirth_1', name: 'Ascended Miner', desc: 'Complete your first Rebirth', reward: 1000000000, check: (s) => s.rebirths >= 1 },
    { id: 'ultimate_owner', name: 'Dragon Tamer', desc: 'Obtain an ULTIMATE pigeon', reward: 50000000000, check: (s) => ['ultimate_dragon', 'shadow_dragon', 'ultimate_phoenix', 'ice_dragon'].some(k => s.inventory[k] && (s.inventory[k].m + s.inventory[k].f) > 0) }
];

const GAME_STATE = {
    bread: 0,
    diamonds: 0,
    digSpeed: 1,
    autoSpeed: 0,
    factoryLevel: 0,
    luckLevel: 0,
    upgradeCost: 5000,
    autoCost: 25000,
    factoryCost: 250000,
    luckCost: 100000,
    boxCost: 50000,
    currentMine: 0,
    inventory: { base: { m: 1, f: 0 } },
    equipped: ['base'],
    equippedBirthTimes: [0],
    maxSlots: 1,
    freeBoxes: 3,
    sellRate: 2,
    lastSaveTime: null,
    combo: 0,
    lastClickTime: 0,
    rebirths: 0,
    totalMines: 0,
    maxCombo: 0,
    goldenCaught: 0,
    achievements: [],
    enchantedUnlocked: false,
    nielsMapUnlocked: false
};

let CURRENT_SLOT = 1;
let isSpinning = false;
let nestSelectedMale = null;
let nestSelectedFemale = null;
let breadTapCount = 0;
let lastBreadTapTime = 0;
let currentInventoryFilter = 'all';
