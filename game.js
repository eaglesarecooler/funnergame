const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const waveEl = document.getElementById('wave');
const scoreEl = document.getElementById('score');
const comboEl = document.getElementById('combo');
const coinsEl = document.getElementById('coins');
const healthEl = document.getElementById('health');
const shieldEl = document.getElementById('shield');
const feedEl = document.getElementById('feed');
const missionsEl = document.getElementById('missions');
const powerStateEl = document.getElementById('powerState');
const overlay = document.getElementById('overlay');
const pauseBtn = document.getElementById('pauseBtn');
const muteBtn = document.getElementById('muteBtn');
const upgradeBtn = document.getElementById('upgradeBtn');
const shopModal = document.getElementById('shopModal');
const closeShop = document.getElementById('closeShop');
const shopItemsEl = document.getElementById('shopItems');

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const keys = new Set();
const mouse = { x: WIDTH / 2, y: HEIGHT / 2, down: false };
let muted = false;
let paused = false;
let gameOver = false;
let frame = 0;
let lastTime = performance.now();
let comboTimer = 0;

const rng = (min, max) => Math.random() * (max - min) + min;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const state = {
  wave: 1,
  score: 0,
  combo: 1,
  coins: 0,
  bossActive: false,
  feed: [],
  powerCooldown: 0,
  missionIndex: 0,
  kills: 0,
  crits: 0,
};

const player = {
  x: WIDTH / 2,
  y: HEIGHT / 2,
  r: 17,
  speed: 3.8,
  dashPower: 95,
  dashCooldown: 0,
  hp: 100,
  maxHp: 100,
  shield: 0,
  maxShield: 60,
  fireRate: 10,
  bulletSpeed: 8,
  bulletDamage: 12,
  spread: 0.09,
  regen: 0.02,
  magnet: 60,
  luck: 0.08,
  multishot: 1,
  pierce: 0,
  fireCooldown: 0,
  angle: 0,
};

const bullets = [];
const enemies = [];
const particles = [];
const coins = [];
const texts = [];
const powerOrbs = [];
const lightnings = [];

const upgrades = [
  {
    name: 'Turbo Thrusters',
    desc: 'Move faster and dash farther.',
    cost: 45,
    buy: () => {
      player.speed += 0.35; player.dashPower += 6;
    },
  },
  {
    name: 'Overclocked Blaster',
    desc: 'Increase fire rate.',
    cost: 60,
    buy: () => {
      player.fireRate = Math.max(3, player.fireRate - 1);
    },
  },
  {
    name: 'Titan Armor',
    desc: 'Boost max health and heal.',
    cost: 80,
    buy: () => {
      player.maxHp += 12; player.hp = Math.min(player.maxHp, player.hp + 18);
    },
  },
  {
    name: 'Reactive Shield',
    desc: 'Adds shield cap.',
    cost: 70,
    buy: () => {
      player.maxShield += 12; player.shield += 10;
    },
  },
  {
    name: 'Quantum Rounds',
    desc: 'Bullets hit harder.',
    cost: 90,
    buy: () => {
      player.bulletDamage += 4;
    },
  },
  {
    name: 'Wider Magnet',
    desc: 'Collect coins from farther away.',
    cost: 40,
    buy: () => {
      player.magnet += 22;
    },
  },
  {
    name: 'Lucky Core',
    desc: 'Higher crit chance and coin drops.',
    cost: 100,
    buy: () => {
      player.luck += 0.04;
    },
  },
  {
    name: 'Tri-Shot Matrix',
    desc: 'More projectiles every shot.',
    cost: 140,
    buy: () => {
      player.multishot = Math.min(5, player.multishot + 1);
    },
  },
  {
    name: 'Piercing Logic',
    desc: 'Bullets pierce enemies.',
    cost: 165,
    buy: () => {
      player.pierce += 1;
    },
  },
  {
    name: 'Nano Regen',
    desc: 'Regenerate health a bit faster.',
    cost: 85,
    buy: () => {
      player.regen += 0.015;
    },
  },
];

const FUN_MISSIONS = [
  {
    id: 1,
    title: 'Rift Challenge #1',
    flavor: 'Chaos protocol 1: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x3.',
    reward: 31,
  },
  {
    id: 2,
    title: 'Rift Challenge #2',
    flavor: 'Chaos protocol 2: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x4.',
    reward: 32,
  },
  {
    id: 3,
    title: 'Rift Challenge #3',
    flavor: 'Chaos protocol 3: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x5.',
    reward: 33,
  },
  {
    id: 4,
    title: 'Rift Challenge #4',
    flavor: 'Chaos protocol 4: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x2.',
    reward: 34,
  },
  {
    id: 5,
    title: 'Rift Challenge #5',
    flavor: 'Chaos protocol 5: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x3.',
    reward: 35,
  },
  {
    id: 6,
    title: 'Rift Challenge #6',
    flavor: 'Chaos protocol 6: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x4.',
    reward: 36,
  },
  {
    id: 7,
    title: 'Rift Challenge #7',
    flavor: 'Chaos protocol 7: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x5.',
    reward: 37,
  },
  {
    id: 8,
    title: 'Rift Challenge #8',
    flavor: 'Chaos protocol 8: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x2.',
    reward: 38,
  },
  {
    id: 9,
    title: 'Rift Challenge #9',
    flavor: 'Chaos protocol 9: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x3.',
    reward: 39,
  },
  {
    id: 10,
    title: 'Rift Challenge #10',
    flavor: 'Chaos protocol 10: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x4.',
    reward: 40,
  },
  {
    id: 11,
    title: 'Rift Challenge #11',
    flavor: 'Chaos protocol 11: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x5.',
    reward: 41,
  },
  {
    id: 12,
    title: 'Rift Challenge #12',
    flavor: 'Chaos protocol 12: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x2.',
    reward: 42,
  },
  {
    id: 13,
    title: 'Rift Challenge #13',
    flavor: 'Chaos protocol 13: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x3.',
    reward: 43,
  },
  {
    id: 14,
    title: 'Rift Challenge #14',
    flavor: 'Chaos protocol 14: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x4.',
    reward: 44,
  },
  {
    id: 15,
    title: 'Rift Challenge #15',
    flavor: 'Chaos protocol 15: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x5.',
    reward: 45,
  },
  {
    id: 16,
    title: 'Rift Challenge #16',
    flavor: 'Chaos protocol 16: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x2.',
    reward: 46,
  },
  {
    id: 17,
    title: 'Rift Challenge #17',
    flavor: 'Chaos protocol 17: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x3.',
    reward: 47,
  },
  {
    id: 18,
    title: 'Rift Challenge #18',
    flavor: 'Chaos protocol 18: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x4.',
    reward: 48,
  },
  {
    id: 19,
    title: 'Rift Challenge #19',
    flavor: 'Chaos protocol 19: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x5.',
    reward: 49,
  },
  {
    id: 20,
    title: 'Rift Challenge #20',
    flavor: 'Chaos protocol 20: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x2.',
    reward: 50,
  },
  {
    id: 21,
    title: 'Rift Challenge #21',
    flavor: 'Chaos protocol 21: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x3.',
    reward: 51,
  },
  {
    id: 22,
    title: 'Rift Challenge #22',
    flavor: 'Chaos protocol 22: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x4.',
    reward: 52,
  },
  {
    id: 23,
    title: 'Rift Challenge #23',
    flavor: 'Chaos protocol 23: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x5.',
    reward: 53,
  },
  {
    id: 24,
    title: 'Rift Challenge #24',
    flavor: 'Chaos protocol 24: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x2.',
    reward: 54,
  },
  {
    id: 25,
    title: 'Rift Challenge #25',
    flavor: 'Chaos protocol 25: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x3.',
    reward: 55,
  },
  {
    id: 26,
    title: 'Rift Challenge #26',
    flavor: 'Chaos protocol 26: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x4.',
    reward: 56,
  },
  {
    id: 27,
    title: 'Rift Challenge #27',
    flavor: 'Chaos protocol 27: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x5.',
    reward: 57,
  },
  {
    id: 28,
    title: 'Rift Challenge #28',
    flavor: 'Chaos protocol 28: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x2.',
    reward: 58,
  },
  {
    id: 29,
    title: 'Rift Challenge #29',
    flavor: 'Chaos protocol 29: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x3.',
    reward: 59,
  },
  {
    id: 30,
    title: 'Rift Challenge #30',
    flavor: 'Chaos protocol 30: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x4.',
    reward: 60,
  },
  {
    id: 31,
    title: 'Rift Challenge #31',
    flavor: 'Chaos protocol 31: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x5.',
    reward: 61,
  },
  {
    id: 32,
    title: 'Rift Challenge #32',
    flavor: 'Chaos protocol 32: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x2.',
    reward: 62,
  },
  {
    id: 33,
    title: 'Rift Challenge #33',
    flavor: 'Chaos protocol 33: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x3.',
    reward: 63,
  },
  {
    id: 34,
    title: 'Rift Challenge #34',
    flavor: 'Chaos protocol 34: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x4.',
    reward: 64,
  },
  {
    id: 35,
    title: 'Rift Challenge #35',
    flavor: 'Chaos protocol 35: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x5.',
    reward: 65,
  },
  {
    id: 36,
    title: 'Rift Challenge #36',
    flavor: 'Chaos protocol 36: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x2.',
    reward: 66,
  },
  {
    id: 37,
    title: 'Rift Challenge #37',
    flavor: 'Chaos protocol 37: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x3.',
    reward: 67,
  },
  {
    id: 38,
    title: 'Rift Challenge #38',
    flavor: 'Chaos protocol 38: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x4.',
    reward: 68,
  },
  {
    id: 39,
    title: 'Rift Challenge #39',
    flavor: 'Chaos protocol 39: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x5.',
    reward: 69,
  },
  {
    id: 40,
    title: 'Rift Challenge #40',
    flavor: 'Chaos protocol 40: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x2.',
    reward: 70,
  },
  {
    id: 41,
    title: 'Rift Challenge #41',
    flavor: 'Chaos protocol 41: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x3.',
    reward: 71,
  },
  {
    id: 42,
    title: 'Rift Challenge #42',
    flavor: 'Chaos protocol 42: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x4.',
    reward: 72,
  },
  {
    id: 43,
    title: 'Rift Challenge #43',
    flavor: 'Chaos protocol 43: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x5.',
    reward: 73,
  },
  {
    id: 44,
    title: 'Rift Challenge #44',
    flavor: 'Chaos protocol 44: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x2.',
    reward: 74,
  },
  {
    id: 45,
    title: 'Rift Challenge #45',
    flavor: 'Chaos protocol 45: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x3.',
    reward: 75,
  },
  {
    id: 46,
    title: 'Rift Challenge #46',
    flavor: 'Chaos protocol 46: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x4.',
    reward: 76,
  },
  {
    id: 47,
    title: 'Rift Challenge #47',
    flavor: 'Chaos protocol 47: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x5.',
    reward: 77,
  },
  {
    id: 48,
    title: 'Rift Challenge #48',
    flavor: 'Chaos protocol 48: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x2.',
    reward: 78,
  },
  {
    id: 49,
    title: 'Rift Challenge #49',
    flavor: 'Chaos protocol 49: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x3.',
    reward: 79,
  },
  {
    id: 50,
    title: 'Rift Challenge #50',
    flavor: 'Chaos protocol 50: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x4.',
    reward: 80,
  },
  {
    id: 51,
    title: 'Rift Challenge #51',
    flavor: 'Chaos protocol 51: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x5.',
    reward: 81,
  },
  {
    id: 52,
    title: 'Rift Challenge #52',
    flavor: 'Chaos protocol 52: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x2.',
    reward: 82,
  },
  {
    id: 53,
    title: 'Rift Challenge #53',
    flavor: 'Chaos protocol 53: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x3.',
    reward: 83,
  },
  {
    id: 54,
    title: 'Rift Challenge #54',
    flavor: 'Chaos protocol 54: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x4.',
    reward: 84,
  },
  {
    id: 55,
    title: 'Rift Challenge #55',
    flavor: 'Chaos protocol 55: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x5.',
    reward: 85,
  },
  {
    id: 56,
    title: 'Rift Challenge #56',
    flavor: 'Chaos protocol 56: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x2.',
    reward: 86,
  },
  {
    id: 57,
    title: 'Rift Challenge #57',
    flavor: 'Chaos protocol 57: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x3.',
    reward: 87,
  },
  {
    id: 58,
    title: 'Rift Challenge #58',
    flavor: 'Chaos protocol 58: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x4.',
    reward: 88,
  },
  {
    id: 59,
    title: 'Rift Challenge #59',
    flavor: 'Chaos protocol 59: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x5.',
    reward: 89,
  },
  {
    id: 60,
    title: 'Rift Challenge #60',
    flavor: 'Chaos protocol 60: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x2.',
    reward: 90,
  },
  {
    id: 61,
    title: 'Rift Challenge #61',
    flavor: 'Chaos protocol 61: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x3.',
    reward: 91,
  },
  {
    id: 62,
    title: 'Rift Challenge #62',
    flavor: 'Chaos protocol 62: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x4.',
    reward: 92,
  },
  {
    id: 63,
    title: 'Rift Challenge #63',
    flavor: 'Chaos protocol 63: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x5.',
    reward: 93,
  },
  {
    id: 64,
    title: 'Rift Challenge #64',
    flavor: 'Chaos protocol 64: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x2.',
    reward: 94,
  },
  {
    id: 65,
    title: 'Rift Challenge #65',
    flavor: 'Chaos protocol 65: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x3.',
    reward: 95,
  },
  {
    id: 66,
    title: 'Rift Challenge #66',
    flavor: 'Chaos protocol 66: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x4.',
    reward: 96,
  },
  {
    id: 67,
    title: 'Rift Challenge #67',
    flavor: 'Chaos protocol 67: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x5.',
    reward: 97,
  },
  {
    id: 68,
    title: 'Rift Challenge #68',
    flavor: 'Chaos protocol 68: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x2.',
    reward: 98,
  },
  {
    id: 69,
    title: 'Rift Challenge #69',
    flavor: 'Chaos protocol 69: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x3.',
    reward: 99,
  },
  {
    id: 70,
    title: 'Rift Challenge #70',
    flavor: 'Chaos protocol 70: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x4.',
    reward: 100,
  },
  {
    id: 71,
    title: 'Rift Challenge #71',
    flavor: 'Chaos protocol 71: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x5.',
    reward: 101,
  },
  {
    id: 72,
    title: 'Rift Challenge #72',
    flavor: 'Chaos protocol 72: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x2.',
    reward: 102,
  },
  {
    id: 73,
    title: 'Rift Challenge #73',
    flavor: 'Chaos protocol 73: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x3.',
    reward: 103,
  },
  {
    id: 74,
    title: 'Rift Challenge #74',
    flavor: 'Chaos protocol 74: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x4.',
    reward: 104,
  },
  {
    id: 75,
    title: 'Rift Challenge #75',
    flavor: 'Chaos protocol 75: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x5.',
    reward: 105,
  },
  {
    id: 76,
    title: 'Rift Challenge #76',
    flavor: 'Chaos protocol 76: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x2.',
    reward: 106,
  },
  {
    id: 77,
    title: 'Rift Challenge #77',
    flavor: 'Chaos protocol 77: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x3.',
    reward: 107,
  },
  {
    id: 78,
    title: 'Rift Challenge #78',
    flavor: 'Chaos protocol 78: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x4.',
    reward: 108,
  },
  {
    id: 79,
    title: 'Rift Challenge #79',
    flavor: 'Chaos protocol 79: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x5.',
    reward: 109,
  },
  {
    id: 80,
    title: 'Rift Challenge #80',
    flavor: 'Chaos protocol 80: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x2.',
    reward: 110,
  },
  {
    id: 81,
    title: 'Rift Challenge #81',
    flavor: 'Chaos protocol 81: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x3.',
    reward: 111,
  },
  {
    id: 82,
    title: 'Rift Challenge #82',
    flavor: 'Chaos protocol 82: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x4.',
    reward: 112,
  },
  {
    id: 83,
    title: 'Rift Challenge #83',
    flavor: 'Chaos protocol 83: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x5.',
    reward: 113,
  },
  {
    id: 84,
    title: 'Rift Challenge #84',
    flavor: 'Chaos protocol 84: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x2.',
    reward: 114,
  },
  {
    id: 85,
    title: 'Rift Challenge #85',
    flavor: 'Chaos protocol 85: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x3.',
    reward: 115,
  },
  {
    id: 86,
    title: 'Rift Challenge #86',
    flavor: 'Chaos protocol 86: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x4.',
    reward: 116,
  },
  {
    id: 87,
    title: 'Rift Challenge #87',
    flavor: 'Chaos protocol 87: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x5.',
    reward: 117,
  },
  {
    id: 88,
    title: 'Rift Challenge #88',
    flavor: 'Chaos protocol 88: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x2.',
    reward: 118,
  },
  {
    id: 89,
    title: 'Rift Challenge #89',
    flavor: 'Chaos protocol 89: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x3.',
    reward: 119,
  },
  {
    id: 90,
    title: 'Rift Challenge #90',
    flavor: 'Chaos protocol 90: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x4.',
    reward: 120,
  },
  {
    id: 91,
    title: 'Rift Challenge #91',
    flavor: 'Chaos protocol 91: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x5.',
    reward: 121,
  },
  {
    id: 92,
    title: 'Rift Challenge #92',
    flavor: 'Chaos protocol 92: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x2.',
    reward: 122,
  },
  {
    id: 93,
    title: 'Rift Challenge #93',
    flavor: 'Chaos protocol 93: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x3.',
    reward: 123,
  },
  {
    id: 94,
    title: 'Rift Challenge #94',
    flavor: 'Chaos protocol 94: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x4.',
    reward: 124,
  },
  {
    id: 95,
    title: 'Rift Challenge #95',
    flavor: 'Chaos protocol 95: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x5.',
    reward: 125,
  },
  {
    id: 96,
    title: 'Rift Challenge #96',
    flavor: 'Chaos protocol 96: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x2.',
    reward: 126,
  },
  {
    id: 97,
    title: 'Rift Challenge #97',
    flavor: 'Chaos protocol 97: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x3.',
    reward: 127,
  },
  {
    id: 98,
    title: 'Rift Challenge #98',
    flavor: 'Chaos protocol 98: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x4.',
    reward: 128,
  },
  {
    id: 99,
    title: 'Rift Challenge #99',
    flavor: 'Chaos protocol 99: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x5.',
    reward: 129,
  },
  {
    id: 100,
    title: 'Rift Challenge #100',
    flavor: 'Chaos protocol 100: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x2.',
    reward: 130,
  },
  {
    id: 101,
    title: 'Rift Challenge #101',
    flavor: 'Chaos protocol 101: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x3.',
    reward: 131,
  },
  {
    id: 102,
    title: 'Rift Challenge #102',
    flavor: 'Chaos protocol 102: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x4.',
    reward: 132,
  },
  {
    id: 103,
    title: 'Rift Challenge #103',
    flavor: 'Chaos protocol 103: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x5.',
    reward: 133,
  },
  {
    id: 104,
    title: 'Rift Challenge #104',
    flavor: 'Chaos protocol 104: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x2.',
    reward: 134,
  },
  {
    id: 105,
    title: 'Rift Challenge #105',
    flavor: 'Chaos protocol 105: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x3.',
    reward: 135,
  },
  {
    id: 106,
    title: 'Rift Challenge #106',
    flavor: 'Chaos protocol 106: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x4.',
    reward: 136,
  },
  {
    id: 107,
    title: 'Rift Challenge #107',
    flavor: 'Chaos protocol 107: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x5.',
    reward: 137,
  },
  {
    id: 108,
    title: 'Rift Challenge #108',
    flavor: 'Chaos protocol 108: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x2.',
    reward: 138,
  },
  {
    id: 109,
    title: 'Rift Challenge #109',
    flavor: 'Chaos protocol 109: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x3.',
    reward: 139,
  },
  {
    id: 110,
    title: 'Rift Challenge #110',
    flavor: 'Chaos protocol 110: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x4.',
    reward: 140,
  },
  {
    id: 111,
    title: 'Rift Challenge #111',
    flavor: 'Chaos protocol 111: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x5.',
    reward: 141,
  },
  {
    id: 112,
    title: 'Rift Challenge #112',
    flavor: 'Chaos protocol 112: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x2.',
    reward: 142,
  },
  {
    id: 113,
    title: 'Rift Challenge #113',
    flavor: 'Chaos protocol 113: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x3.',
    reward: 143,
  },
  {
    id: 114,
    title: 'Rift Challenge #114',
    flavor: 'Chaos protocol 114: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x4.',
    reward: 144,
  },
  {
    id: 115,
    title: 'Rift Challenge #115',
    flavor: 'Chaos protocol 115: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x5.',
    reward: 145,
  },
  {
    id: 116,
    title: 'Rift Challenge #116',
    flavor: 'Chaos protocol 116: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x2.',
    reward: 146,
  },
  {
    id: 117,
    title: 'Rift Challenge #117',
    flavor: 'Chaos protocol 117: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x3.',
    reward: 147,
  },
  {
    id: 118,
    title: 'Rift Challenge #118',
    flavor: 'Chaos protocol 118: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x4.',
    reward: 148,
  },
  {
    id: 119,
    title: 'Rift Challenge #119',
    flavor: 'Chaos protocol 119: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x5.',
    reward: 149,
  },
  {
    id: 120,
    title: 'Rift Challenge #120',
    flavor: 'Chaos protocol 120: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x2.',
    reward: 150,
  },
  {
    id: 121,
    title: 'Rift Challenge #121',
    flavor: 'Chaos protocol 121: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x3.',
    reward: 151,
  },
  {
    id: 122,
    title: 'Rift Challenge #122',
    flavor: 'Chaos protocol 122: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x4.',
    reward: 152,
  },
  {
    id: 123,
    title: 'Rift Challenge #123',
    flavor: 'Chaos protocol 123: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x5.',
    reward: 153,
  },
  {
    id: 124,
    title: 'Rift Challenge #124',
    flavor: 'Chaos protocol 124: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x2.',
    reward: 154,
  },
  {
    id: 125,
    title: 'Rift Challenge #125',
    flavor: 'Chaos protocol 125: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x3.',
    reward: 155,
  },
  {
    id: 126,
    title: 'Rift Challenge #126',
    flavor: 'Chaos protocol 126: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x4.',
    reward: 156,
  },
  {
    id: 127,
    title: 'Rift Challenge #127',
    flavor: 'Chaos protocol 127: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x5.',
    reward: 157,
  },
  {
    id: 128,
    title: 'Rift Challenge #128',
    flavor: 'Chaos protocol 128: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x2.',
    reward: 158,
  },
  {
    id: 129,
    title: 'Rift Challenge #129',
    flavor: 'Chaos protocol 129: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x3.',
    reward: 159,
  },
  {
    id: 130,
    title: 'Rift Challenge #130',
    flavor: 'Chaos protocol 130: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x4.',
    reward: 160,
  },
  {
    id: 131,
    title: 'Rift Challenge #131',
    flavor: 'Chaos protocol 131: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x5.',
    reward: 161,
  },
  {
    id: 132,
    title: 'Rift Challenge #132',
    flavor: 'Chaos protocol 132: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x2.',
    reward: 162,
  },
  {
    id: 133,
    title: 'Rift Challenge #133',
    flavor: 'Chaos protocol 133: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x3.',
    reward: 163,
  },
  {
    id: 134,
    title: 'Rift Challenge #134',
    flavor: 'Chaos protocol 134: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x4.',
    reward: 164,
  },
  {
    id: 135,
    title: 'Rift Challenge #135',
    flavor: 'Chaos protocol 135: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x5.',
    reward: 165,
  },
  {
    id: 136,
    title: 'Rift Challenge #136',
    flavor: 'Chaos protocol 136: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x2.',
    reward: 166,
  },
  {
    id: 137,
    title: 'Rift Challenge #137',
    flavor: 'Chaos protocol 137: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x3.',
    reward: 167,
  },
  {
    id: 138,
    title: 'Rift Challenge #138',
    flavor: 'Chaos protocol 138: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x4.',
    reward: 168,
  },
  {
    id: 139,
    title: 'Rift Challenge #139',
    flavor: 'Chaos protocol 139: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x5.',
    reward: 169,
  },
  {
    id: 140,
    title: 'Rift Challenge #140',
    flavor: 'Chaos protocol 140: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x2.',
    reward: 170,
  },
  {
    id: 141,
    title: 'Rift Challenge #141',
    flavor: 'Chaos protocol 141: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x3.',
    reward: 171,
  },
  {
    id: 142,
    title: 'Rift Challenge #142',
    flavor: 'Chaos protocol 142: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x4.',
    reward: 172,
  },
  {
    id: 143,
    title: 'Rift Challenge #143',
    flavor: 'Chaos protocol 143: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x5.',
    reward: 173,
  },
  {
    id: 144,
    title: 'Rift Challenge #144',
    flavor: 'Chaos protocol 144: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x2.',
    reward: 174,
  },
  {
    id: 145,
    title: 'Rift Challenge #145',
    flavor: 'Chaos protocol 145: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x3.',
    reward: 175,
  },
  {
    id: 146,
    title: 'Rift Challenge #146',
    flavor: 'Chaos protocol 146: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x4.',
    reward: 176,
  },
  {
    id: 147,
    title: 'Rift Challenge #147',
    flavor: 'Chaos protocol 147: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x5.',
    reward: 177,
  },
  {
    id: 148,
    title: 'Rift Challenge #148',
    flavor: 'Chaos protocol 148: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x2.',
    reward: 178,
  },
  {
    id: 149,
    title: 'Rift Challenge #149',
    flavor: 'Chaos protocol 149: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x3.',
    reward: 179,
  },
  {
    id: 150,
    title: 'Rift Challenge #150',
    flavor: 'Chaos protocol 150: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x4.',
    reward: 180,
  },
  {
    id: 151,
    title: 'Rift Challenge #151',
    flavor: 'Chaos protocol 151: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x5.',
    reward: 181,
  },
  {
    id: 152,
    title: 'Rift Challenge #152',
    flavor: 'Chaos protocol 152: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x2.',
    reward: 182,
  },
  {
    id: 153,
    title: 'Rift Challenge #153',
    flavor: 'Chaos protocol 153: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x3.',
    reward: 183,
  },
  {
    id: 154,
    title: 'Rift Challenge #154',
    flavor: 'Chaos protocol 154: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x4.',
    reward: 184,
  },
  {
    id: 155,
    title: 'Rift Challenge #155',
    flavor: 'Chaos protocol 155: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x5.',
    reward: 185,
  },
  {
    id: 156,
    title: 'Rift Challenge #156',
    flavor: 'Chaos protocol 156: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x2.',
    reward: 186,
  },
  {
    id: 157,
    title: 'Rift Challenge #157',
    flavor: 'Chaos protocol 157: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x3.',
    reward: 187,
  },
  {
    id: 158,
    title: 'Rift Challenge #158',
    flavor: 'Chaos protocol 158: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x4.',
    reward: 188,
  },
  {
    id: 159,
    title: 'Rift Challenge #159',
    flavor: 'Chaos protocol 159: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x5.',
    reward: 189,
  },
  {
    id: 160,
    title: 'Rift Challenge #160',
    flavor: 'Chaos protocol 160: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x2.',
    reward: 190,
  },
  {
    id: 161,
    title: 'Rift Challenge #161',
    flavor: 'Chaos protocol 161: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x3.',
    reward: 191,
  },
  {
    id: 162,
    title: 'Rift Challenge #162',
    flavor: 'Chaos protocol 162: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x4.',
    reward: 192,
  },
  {
    id: 163,
    title: 'Rift Challenge #163',
    flavor: 'Chaos protocol 163: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x5.',
    reward: 193,
  },
  {
    id: 164,
    title: 'Rift Challenge #164',
    flavor: 'Chaos protocol 164: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x2.',
    reward: 194,
  },
  {
    id: 165,
    title: 'Rift Challenge #165',
    flavor: 'Chaos protocol 165: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x3.',
    reward: 195,
  },
  {
    id: 166,
    title: 'Rift Challenge #166',
    flavor: 'Chaos protocol 166: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x4.',
    reward: 196,
  },
  {
    id: 167,
    title: 'Rift Challenge #167',
    flavor: 'Chaos protocol 167: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x5.',
    reward: 197,
  },
  {
    id: 168,
    title: 'Rift Challenge #168',
    flavor: 'Chaos protocol 168: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x2.',
    reward: 198,
  },
  {
    id: 169,
    title: 'Rift Challenge #169',
    flavor: 'Chaos protocol 169: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x3.',
    reward: 199,
  },
  {
    id: 170,
    title: 'Rift Challenge #170',
    flavor: 'Chaos protocol 170: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x4.',
    reward: 200,
  },
  {
    id: 171,
    title: 'Rift Challenge #171',
    flavor: 'Chaos protocol 171: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x5.',
    reward: 201,
  },
  {
    id: 172,
    title: 'Rift Challenge #172',
    flavor: 'Chaos protocol 172: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x2.',
    reward: 202,
  },
  {
    id: 173,
    title: 'Rift Challenge #173',
    flavor: 'Chaos protocol 173: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x3.',
    reward: 203,
  },
  {
    id: 174,
    title: 'Rift Challenge #174',
    flavor: 'Chaos protocol 174: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x4.',
    reward: 204,
  },
  {
    id: 175,
    title: 'Rift Challenge #175',
    flavor: 'Chaos protocol 175: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x5.',
    reward: 205,
  },
  {
    id: 176,
    title: 'Rift Challenge #176',
    flavor: 'Chaos protocol 176: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x2.',
    reward: 206,
  },
  {
    id: 177,
    title: 'Rift Challenge #177',
    flavor: 'Chaos protocol 177: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x3.',
    reward: 207,
  },
  {
    id: 178,
    title: 'Rift Challenge #178',
    flavor: 'Chaos protocol 178: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x4.',
    reward: 208,
  },
  {
    id: 179,
    title: 'Rift Challenge #179',
    flavor: 'Chaos protocol 179: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x5.',
    reward: 209,
  },
  {
    id: 180,
    title: 'Rift Challenge #180',
    flavor: 'Chaos protocol 180: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x2.',
    reward: 210,
  },
  {
    id: 181,
    title: 'Rift Challenge #181',
    flavor: 'Chaos protocol 181: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x3.',
    reward: 211,
  },
  {
    id: 182,
    title: 'Rift Challenge #182',
    flavor: 'Chaos protocol 182: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x4.',
    reward: 212,
  },
  {
    id: 183,
    title: 'Rift Challenge #183',
    flavor: 'Chaos protocol 183: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x5.',
    reward: 213,
  },
  {
    id: 184,
    title: 'Rift Challenge #184',
    flavor: 'Chaos protocol 184: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x2.',
    reward: 214,
  },
  {
    id: 185,
    title: 'Rift Challenge #185',
    flavor: 'Chaos protocol 185: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x3.',
    reward: 215,
  },
  {
    id: 186,
    title: 'Rift Challenge #186',
    flavor: 'Chaos protocol 186: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x4.',
    reward: 216,
  },
  {
    id: 187,
    title: 'Rift Challenge #187',
    flavor: 'Chaos protocol 187: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x5.',
    reward: 217,
  },
  {
    id: 188,
    title: 'Rift Challenge #188',
    flavor: 'Chaos protocol 188: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x2.',
    reward: 218,
  },
  {
    id: 189,
    title: 'Rift Challenge #189',
    flavor: 'Chaos protocol 189: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x3.',
    reward: 219,
  },
  {
    id: 190,
    title: 'Rift Challenge #190',
    flavor: 'Chaos protocol 190: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x4.',
    reward: 220,
  },
  {
    id: 191,
    title: 'Rift Challenge #191',
    flavor: 'Chaos protocol 191: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x5.',
    reward: 221,
  },
  {
    id: 192,
    title: 'Rift Challenge #192',
    flavor: 'Chaos protocol 192: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x2.',
    reward: 222,
  },
  {
    id: 193,
    title: 'Rift Challenge #193',
    flavor: 'Chaos protocol 193: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x3.',
    reward: 223,
  },
  {
    id: 194,
    title: 'Rift Challenge #194',
    flavor: 'Chaos protocol 194: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x4.',
    reward: 224,
  },
  {
    id: 195,
    title: 'Rift Challenge #195',
    flavor: 'Chaos protocol 195: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x5.',
    reward: 225,
  },
  {
    id: 196,
    title: 'Rift Challenge #196',
    flavor: 'Chaos protocol 196: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x2.',
    reward: 226,
  },
  {
    id: 197,
    title: 'Rift Challenge #197',
    flavor: 'Chaos protocol 197: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x3.',
    reward: 227,
  },
  {
    id: 198,
    title: 'Rift Challenge #198',
    flavor: 'Chaos protocol 198: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x4.',
    reward: 228,
  },
  {
    id: 199,
    title: 'Rift Challenge #199',
    flavor: 'Chaos protocol 199: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x5.',
    reward: 229,
  },
  {
    id: 200,
    title: 'Rift Challenge #200',
    flavor: 'Chaos protocol 200: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x2.',
    reward: 230,
  },
  {
    id: 201,
    title: 'Rift Challenge #201',
    flavor: 'Chaos protocol 201: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x3.',
    reward: 231,
  },
  {
    id: 202,
    title: 'Rift Challenge #202',
    flavor: 'Chaos protocol 202: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x4.',
    reward: 232,
  },
  {
    id: 203,
    title: 'Rift Challenge #203',
    flavor: 'Chaos protocol 203: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x5.',
    reward: 233,
  },
  {
    id: 204,
    title: 'Rift Challenge #204',
    flavor: 'Chaos protocol 204: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x2.',
    reward: 234,
  },
  {
    id: 205,
    title: 'Rift Challenge #205',
    flavor: 'Chaos protocol 205: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x3.',
    reward: 235,
  },
  {
    id: 206,
    title: 'Rift Challenge #206',
    flavor: 'Chaos protocol 206: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x4.',
    reward: 236,
  },
  {
    id: 207,
    title: 'Rift Challenge #207',
    flavor: 'Chaos protocol 207: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x5.',
    reward: 237,
  },
  {
    id: 208,
    title: 'Rift Challenge #208',
    flavor: 'Chaos protocol 208: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x2.',
    reward: 238,
  },
  {
    id: 209,
    title: 'Rift Challenge #209',
    flavor: 'Chaos protocol 209: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x3.',
    reward: 239,
  },
  {
    id: 210,
    title: 'Rift Challenge #210',
    flavor: 'Chaos protocol 210: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x4.',
    reward: 240,
  },
  {
    id: 211,
    title: 'Rift Challenge #211',
    flavor: 'Chaos protocol 211: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x5.',
    reward: 241,
  },
  {
    id: 212,
    title: 'Rift Challenge #212',
    flavor: 'Chaos protocol 212: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x2.',
    reward: 242,
  },
  {
    id: 213,
    title: 'Rift Challenge #213',
    flavor: 'Chaos protocol 213: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x3.',
    reward: 243,
  },
  {
    id: 214,
    title: 'Rift Challenge #214',
    flavor: 'Chaos protocol 214: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x4.',
    reward: 244,
  },
  {
    id: 215,
    title: 'Rift Challenge #215',
    flavor: 'Chaos protocol 215: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x5.',
    reward: 245,
  },
  {
    id: 216,
    title: 'Rift Challenge #216',
    flavor: 'Chaos protocol 216: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x2.',
    reward: 246,
  },
  {
    id: 217,
    title: 'Rift Challenge #217',
    flavor: 'Chaos protocol 217: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x3.',
    reward: 247,
  },
  {
    id: 218,
    title: 'Rift Challenge #218',
    flavor: 'Chaos protocol 218: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x4.',
    reward: 248,
  },
  {
    id: 219,
    title: 'Rift Challenge #219',
    flavor: 'Chaos protocol 219: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x5.',
    reward: 249,
  },
  {
    id: 220,
    title: 'Rift Challenge #220',
    flavor: 'Chaos protocol 220: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x2.',
    reward: 250,
  },
  {
    id: 221,
    title: 'Rift Challenge #221',
    flavor: 'Chaos protocol 221: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x3.',
    reward: 251,
  },
  {
    id: 222,
    title: 'Rift Challenge #222',
    flavor: 'Chaos protocol 222: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x4.',
    reward: 252,
  },
  {
    id: 223,
    title: 'Rift Challenge #223',
    flavor: 'Chaos protocol 223: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x5.',
    reward: 253,
  },
  {
    id: 224,
    title: 'Rift Challenge #224',
    flavor: 'Chaos protocol 224: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x2.',
    reward: 254,
  },
  {
    id: 225,
    title: 'Rift Challenge #225',
    flavor: 'Chaos protocol 225: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x3.',
    reward: 255,
  },
  {
    id: 226,
    title: 'Rift Challenge #226',
    flavor: 'Chaos protocol 226: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x4.',
    reward: 256,
  },
  {
    id: 227,
    title: 'Rift Challenge #227',
    flavor: 'Chaos protocol 227: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x5.',
    reward: 257,
  },
  {
    id: 228,
    title: 'Rift Challenge #228',
    flavor: 'Chaos protocol 228: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x2.',
    reward: 258,
  },
  {
    id: 229,
    title: 'Rift Challenge #229',
    flavor: 'Chaos protocol 229: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x3.',
    reward: 259,
  },
  {
    id: 230,
    title: 'Rift Challenge #230',
    flavor: 'Chaos protocol 230: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x4.',
    reward: 260,
  },
  {
    id: 231,
    title: 'Rift Challenge #231',
    flavor: 'Chaos protocol 231: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x5.',
    reward: 261,
  },
  {
    id: 232,
    title: 'Rift Challenge #232',
    flavor: 'Chaos protocol 232: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x2.',
    reward: 262,
  },
  {
    id: 233,
    title: 'Rift Challenge #233',
    flavor: 'Chaos protocol 233: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x3.',
    reward: 263,
  },
  {
    id: 234,
    title: 'Rift Challenge #234',
    flavor: 'Chaos protocol 234: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x4.',
    reward: 264,
  },
  {
    id: 235,
    title: 'Rift Challenge #235',
    flavor: 'Chaos protocol 235: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x5.',
    reward: 265,
  },
  {
    id: 236,
    title: 'Rift Challenge #236',
    flavor: 'Chaos protocol 236: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x2.',
    reward: 266,
  },
  {
    id: 237,
    title: 'Rift Challenge #237',
    flavor: 'Chaos protocol 237: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x3.',
    reward: 267,
  },
  {
    id: 238,
    title: 'Rift Challenge #238',
    flavor: 'Chaos protocol 238: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x4.',
    reward: 268,
  },
  {
    id: 239,
    title: 'Rift Challenge #239',
    flavor: 'Chaos protocol 239: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x5.',
    reward: 269,
  },
  {
    id: 240,
    title: 'Rift Challenge #240',
    flavor: 'Chaos protocol 240: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x2.',
    reward: 270,
  },
  {
    id: 241,
    title: 'Rift Challenge #241',
    flavor: 'Chaos protocol 241: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x3.',
    reward: 271,
  },
  {
    id: 242,
    title: 'Rift Challenge #242',
    flavor: 'Chaos protocol 242: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x4.',
    reward: 272,
  },
  {
    id: 243,
    title: 'Rift Challenge #243',
    flavor: 'Chaos protocol 243: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x5.',
    reward: 273,
  },
  {
    id: 244,
    title: 'Rift Challenge #244',
    flavor: 'Chaos protocol 244: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x2.',
    reward: 274,
  },
  {
    id: 245,
    title: 'Rift Challenge #245',
    flavor: 'Chaos protocol 245: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x3.',
    reward: 275,
  },
  {
    id: 246,
    title: 'Rift Challenge #246',
    flavor: 'Chaos protocol 246: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x4.',
    reward: 276,
  },
  {
    id: 247,
    title: 'Rift Challenge #247',
    flavor: 'Chaos protocol 247: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x5.',
    reward: 277,
  },
  {
    id: 248,
    title: 'Rift Challenge #248',
    flavor: 'Chaos protocol 248: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x2.',
    reward: 278,
  },
  {
    id: 249,
    title: 'Rift Challenge #249',
    flavor: 'Chaos protocol 249: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x3.',
    reward: 279,
  },
  {
    id: 250,
    title: 'Rift Challenge #250',
    flavor: 'Chaos protocol 250: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x4.',
    reward: 280,
  },
  {
    id: 251,
    title: 'Rift Challenge #251',
    flavor: 'Chaos protocol 251: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x5.',
    reward: 281,
  },
  {
    id: 252,
    title: 'Rift Challenge #252',
    flavor: 'Chaos protocol 252: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x2.',
    reward: 282,
  },
  {
    id: 253,
    title: 'Rift Challenge #253',
    flavor: 'Chaos protocol 253: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x3.',
    reward: 283,
  },
  {
    id: 254,
    title: 'Rift Challenge #254',
    flavor: 'Chaos protocol 254: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x4.',
    reward: 284,
  },
  {
    id: 255,
    title: 'Rift Challenge #255',
    flavor: 'Chaos protocol 255: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x5.',
    reward: 285,
  },
  {
    id: 256,
    title: 'Rift Challenge #256',
    flavor: 'Chaos protocol 256: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x2.',
    reward: 286,
  },
  {
    id: 257,
    title: 'Rift Challenge #257',
    flavor: 'Chaos protocol 257: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x3.',
    reward: 287,
  },
  {
    id: 258,
    title: 'Rift Challenge #258',
    flavor: 'Chaos protocol 258: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x4.',
    reward: 288,
  },
  {
    id: 259,
    title: 'Rift Challenge #259',
    flavor: 'Chaos protocol 259: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x5.',
    reward: 289,
  },
  {
    id: 260,
    title: 'Rift Challenge #260',
    flavor: 'Chaos protocol 260: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x2.',
    reward: 290,
  },
  {
    id: 261,
    title: 'Rift Challenge #261',
    flavor: 'Chaos protocol 261: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x3.',
    reward: 291,
  },
  {
    id: 262,
    title: 'Rift Challenge #262',
    flavor: 'Chaos protocol 262: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x4.',
    reward: 292,
  },
  {
    id: 263,
    title: 'Rift Challenge #263',
    flavor: 'Chaos protocol 263: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x5.',
    reward: 293,
  },
  {
    id: 264,
    title: 'Rift Challenge #264',
    flavor: 'Chaos protocol 264: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x2.',
    reward: 294,
  },
  {
    id: 265,
    title: 'Rift Challenge #265',
    flavor: 'Chaos protocol 265: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x3.',
    reward: 295,
  },
  {
    id: 266,
    title: 'Rift Challenge #266',
    flavor: 'Chaos protocol 266: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x4.',
    reward: 296,
  },
  {
    id: 267,
    title: 'Rift Challenge #267',
    flavor: 'Chaos protocol 267: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x5.',
    reward: 297,
  },
  {
    id: 268,
    title: 'Rift Challenge #268',
    flavor: 'Chaos protocol 268: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x2.',
    reward: 298,
  },
  {
    id: 269,
    title: 'Rift Challenge #269',
    flavor: 'Chaos protocol 269: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x3.',
    reward: 299,
  },
  {
    id: 270,
    title: 'Rift Challenge #270',
    flavor: 'Chaos protocol 270: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x4.',
    reward: 300,
  },
  {
    id: 271,
    title: 'Rift Challenge #271',
    flavor: 'Chaos protocol 271: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x5.',
    reward: 301,
  },
  {
    id: 272,
    title: 'Rift Challenge #272',
    flavor: 'Chaos protocol 272: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x2.',
    reward: 302,
  },
  {
    id: 273,
    title: 'Rift Challenge #273',
    flavor: 'Chaos protocol 273: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x3.',
    reward: 303,
  },
  {
    id: 274,
    title: 'Rift Challenge #274',
    flavor: 'Chaos protocol 274: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x4.',
    reward: 304,
  },
  {
    id: 275,
    title: 'Rift Challenge #275',
    flavor: 'Chaos protocol 275: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x5.',
    reward: 305,
  },
  {
    id: 276,
    title: 'Rift Challenge #276',
    flavor: 'Chaos protocol 276: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x2.',
    reward: 306,
  },
  {
    id: 277,
    title: 'Rift Challenge #277',
    flavor: 'Chaos protocol 277: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x3.',
    reward: 307,
  },
  {
    id: 278,
    title: 'Rift Challenge #278',
    flavor: 'Chaos protocol 278: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x4.',
    reward: 308,
  },
  {
    id: 279,
    title: 'Rift Challenge #279',
    flavor: 'Chaos protocol 279: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x5.',
    reward: 309,
  },
  {
    id: 280,
    title: 'Rift Challenge #280',
    flavor: 'Chaos protocol 280: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x2.',
    reward: 310,
  },
  {
    id: 281,
    title: 'Rift Challenge #281',
    flavor: 'Chaos protocol 281: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x3.',
    reward: 311,
  },
  {
    id: 282,
    title: 'Rift Challenge #282',
    flavor: 'Chaos protocol 282: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x4.',
    reward: 312,
  },
  {
    id: 283,
    title: 'Rift Challenge #283',
    flavor: 'Chaos protocol 283: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x5.',
    reward: 313,
  },
  {
    id: 284,
    title: 'Rift Challenge #284',
    flavor: 'Chaos protocol 284: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x2.',
    reward: 314,
  },
  {
    id: 285,
    title: 'Rift Challenge #285',
    flavor: 'Chaos protocol 285: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x3.',
    reward: 315,
  },
  {
    id: 286,
    title: 'Rift Challenge #286',
    flavor: 'Chaos protocol 286: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x4.',
    reward: 316,
  },
  {
    id: 287,
    title: 'Rift Challenge #287',
    flavor: 'Chaos protocol 287: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x5.',
    reward: 317,
  },
  {
    id: 288,
    title: 'Rift Challenge #288',
    flavor: 'Chaos protocol 288: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x2.',
    reward: 318,
  },
  {
    id: 289,
    title: 'Rift Challenge #289',
    flavor: 'Chaos protocol 289: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x3.',
    reward: 319,
  },
  {
    id: 290,
    title: 'Rift Challenge #290',
    flavor: 'Chaos protocol 290: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x4.',
    reward: 320,
  },
  {
    id: 291,
    title: 'Rift Challenge #291',
    flavor: 'Chaos protocol 291: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x5.',
    reward: 321,
  },
  {
    id: 292,
    title: 'Rift Challenge #292',
    flavor: 'Chaos protocol 292: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x2.',
    reward: 322,
  },
  {
    id: 293,
    title: 'Rift Challenge #293',
    flavor: 'Chaos protocol 293: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x3.',
    reward: 323,
  },
  {
    id: 294,
    title: 'Rift Challenge #294',
    flavor: 'Chaos protocol 294: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x4.',
    reward: 324,
  },
  {
    id: 295,
    title: 'Rift Challenge #295',
    flavor: 'Chaos protocol 295: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x5.',
    reward: 325,
  },
  {
    id: 296,
    title: 'Rift Challenge #296',
    flavor: 'Chaos protocol 296: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x2.',
    reward: 326,
  },
  {
    id: 297,
    title: 'Rift Challenge #297',
    flavor: 'Chaos protocol 297: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x3.',
    reward: 327,
  },
  {
    id: 298,
    title: 'Rift Challenge #298',
    flavor: 'Chaos protocol 298: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x4.',
    reward: 328,
  },
  {
    id: 299,
    title: 'Rift Challenge #299',
    flavor: 'Chaos protocol 299: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x5.',
    reward: 329,
  },
  {
    id: 300,
    title: 'Rift Challenge #300',
    flavor: 'Chaos protocol 300: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x2.',
    reward: 330,
  },
  {
    id: 301,
    title: 'Rift Challenge #301',
    flavor: 'Chaos protocol 301: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x3.',
    reward: 331,
  },
  {
    id: 302,
    title: 'Rift Challenge #302',
    flavor: 'Chaos protocol 302: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x4.',
    reward: 332,
  },
  {
    id: 303,
    title: 'Rift Challenge #303',
    flavor: 'Chaos protocol 303: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x5.',
    reward: 333,
  },
  {
    id: 304,
    title: 'Rift Challenge #304',
    flavor: 'Chaos protocol 304: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x2.',
    reward: 334,
  },
  {
    id: 305,
    title: 'Rift Challenge #305',
    flavor: 'Chaos protocol 305: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x3.',
    reward: 335,
  },
  {
    id: 306,
    title: 'Rift Challenge #306',
    flavor: 'Chaos protocol 306: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x4.',
    reward: 336,
  },
  {
    id: 307,
    title: 'Rift Challenge #307',
    flavor: 'Chaos protocol 307: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x5.',
    reward: 337,
  },
  {
    id: 308,
    title: 'Rift Challenge #308',
    flavor: 'Chaos protocol 308: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x2.',
    reward: 338,
  },
  {
    id: 309,
    title: 'Rift Challenge #309',
    flavor: 'Chaos protocol 309: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x3.',
    reward: 339,
  },
  {
    id: 310,
    title: 'Rift Challenge #310',
    flavor: 'Chaos protocol 310: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x4.',
    reward: 340,
  },
  {
    id: 311,
    title: 'Rift Challenge #311',
    flavor: 'Chaos protocol 311: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x5.',
    reward: 341,
  },
  {
    id: 312,
    title: 'Rift Challenge #312',
    flavor: 'Chaos protocol 312: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 11 enemies with combo above x2.',
    reward: 342,
  },
  {
    id: 313,
    title: 'Rift Challenge #313',
    flavor: 'Chaos protocol 313: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 12 enemies with combo above x3.',
    reward: 343,
  },
  {
    id: 314,
    title: 'Rift Challenge #314',
    flavor: 'Chaos protocol 314: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 13 enemies with combo above x4.',
    reward: 344,
  },
  {
    id: 315,
    title: 'Rift Challenge #315',
    flavor: 'Chaos protocol 315: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 5 enemies with combo above x5.',
    reward: 345,
  },
  {
    id: 316,
    title: 'Rift Challenge #316',
    flavor: 'Chaos protocol 316: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 6 enemies with combo above x2.',
    reward: 346,
  },
  {
    id: 317,
    title: 'Rift Challenge #317',
    flavor: 'Chaos protocol 317: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 7 enemies with combo above x3.',
    reward: 347,
  },
  {
    id: 318,
    title: 'Rift Challenge #318',
    flavor: 'Chaos protocol 318: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 8 enemies with combo above x4.',
    reward: 348,
  },
  {
    id: 319,
    title: 'Rift Challenge #319',
    flavor: 'Chaos protocol 319: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 9 enemies with combo above x5.',
    reward: 349,
  },
  {
    id: 320,
    title: 'Rift Challenge #320',
    flavor: 'Chaos protocol 320: surf neon storms and bonk cosmic gremlins.',
    objective: 'Defeat 10 enemies with combo above x2.',
    reward: 350,
  },
];

function addFeed(message) {
  state.feed.unshift(`[${new Date().toLocaleTimeString()}] ${message}`);
  state.feed = state.feed.slice(0, 18);
  feedEl.innerHTML = state.feed.map((m) => `<p>${m}</p>`).join('');
}

function showMissions() {
  const view = []; 
  for (let i = 0; i < 6; i += 1) {
    const mission = FUN_MISSIONS[(state.missionIndex + i) % FUN_MISSIONS.length];
    view.push(`<p><strong>${mission.title}</strong><br>${mission.objective}<br>Reward: ${mission.reward} coins</p>`);
  }
  missionsEl.innerHTML = view.join('');
}

function spawnEnemy() {
  const edge = Math.floor(rng(0, 4));
  let x = 0;
  let y = 0;
  if (edge === 0) { x = rng(0, WIDTH); y = -30; }
  if (edge === 1) { x = WIDTH + 30; y = rng(0, HEIGHT); }
  if (edge === 2) { x = rng(0, WIDTH); y = HEIGHT + 30; }
  if (edge === 3) { x = -30; y = rng(0, HEIGHT); }
  const tier = Math.min(8, 1 + Math.floor(state.wave / 3));
  enemies.push({
    x, y,
    r: 10 + tier * 1.7,
    hp: 25 + tier * 9,
    maxHp: 25 + tier * 9,
    speed: 1.1 + tier * 0.09,
    color: `hsl(${180 + tier * 18}, 90%, ${40 + tier * 3}%)`,
    type: 'drone',
  });
}

function spawnBoss() {
  enemies.push({
    x: WIDTH / 2,
    y: -100,
    r: 56,
    hp: 1700 + state.wave * 120,
    maxHp: 1700 + state.wave * 120,
    speed: 0.65,
    color: '#ff4ad8',
    type: 'boss',
    phase: 0,
  });
  state.bossActive = true;
  addFeed('⚠️ Rift Boss materialized!');
}

function shoot() {
  if (player.fireCooldown > 0) return;
  player.fireCooldown = player.fireRate;
  for (let i = 0; i < player.multishot; i += 1) {
    const spreadOffset = (i - (player.multishot - 1) / 2) * player.spread;
    const a = player.angle + spreadOffset + rng(-0.01, 0.01);
    bullets.push({
      x: player.x,
      y: player.y,
      vx: Math.cos(a) * player.bulletSpeed,
      vy: Math.sin(a) * player.bulletSpeed,
      life: 90,
      damage: player.bulletDamage,
      pierce: player.pierce,
    });
  }
  if (!muted) zap(220 + rng(-10, 15), 0.03);
}

let audioCtx; 
function zap(freq, dur) {
  audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = 'square';
  o.frequency.value = freq;
  g.gain.value = 0.02;
  o.connect(g);
  g.connect(audioCtx.destination);
  o.start();
  o.stop(audioCtx.currentTime + dur);
}

function burst(x, y, color, count = 16) {
  for (let i = 0; i < count; i += 1) {
    const a = rng(0, Math.PI * 2);
    const sp = rng(1, 4.5);
    particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: rng(22, 46),
      color,
      size: rng(1, 4),
    });
  }
}

function floating(text, x, y, color = '#fff') {
  texts.push({ text, x, y, color, life: 60 });
}

function updatePlayer() {
  let mx = 0;
  let my = 0;
  if (keys.has('w')) my -= 1;
  if (keys.has('s')) my += 1;
  if (keys.has('a')) mx -= 1;
  if (keys.has('d')) mx += 1;
  const len = Math.hypot(mx, my) || 1;
  player.x += (mx / len) * player.speed;
  player.y += (my / len) * player.speed;
  player.x = clamp(player.x, player.r, WIDTH - player.r);
  player.y = clamp(player.y, player.r, HEIGHT - player.r);
  player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
  if (player.fireCooldown > 0) player.fireCooldown -= 1;
  if (player.dashCooldown > 0) player.dashCooldown -= 1;
  player.shield = clamp(player.shield + 0.02, 0, player.maxShield);
  player.hp = clamp(player.hp + player.regen, 0, player.maxHp);
  if (mouse.down) shoot();
}

function doDash() {
  if (player.dashCooldown > 0) return;
  player.x += Math.cos(player.angle) * player.dashPower;
  player.y += Math.sin(player.angle) * player.dashPower;
  player.x = clamp(player.x, player.r, WIDTH - player.r);
  player.y = clamp(player.y, player.r, HEIGHT - player.r);
  player.dashCooldown = 90;
  burst(player.x, player.y, '#3df7ff', 26);
  addFeed('💨 Dash warped space-time.');
}

function usePower() {
  if (state.powerCooldown > 0) return;
  state.powerCooldown = 900;
  addFeed('⚡ Hypernova unleashed!');
  for (let i = 0; i < enemies.length; i += 1) {
    const e = enemies[i];
    const d = dist(player, e);
    if (d < 280) {
      e.hp -= 110;
      lightnings.push({ x1: player.x, y1: player.y, x2: e.x, y2: e.y, life: 10 });
      burst(e.x, e.y, '#c1ff4d', 18);
    }
  }
}

function enemyAI(e) {
  const a = Math.atan2(player.y - e.y, player.x - e.x);
  e.x += Math.cos(a) * e.speed;
  e.y += Math.sin(a) * e.speed;
  if (e.type === 'boss') {
    e.phase += 0.03;
    e.x += Math.sin(e.phase) * 1.8;
    if (frame % 70 === 0) {
      for (let i = 0; i < 8; i += 1) {
        const ang = (Math.PI * 2 * i) / 8 + e.phase;
        bullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(ang) * 2.9,
          vy: Math.sin(ang) * 2.9,
          life: 180,
          damage: 9,
          enemyBullet: true,
          pierce: 0,
        });
      }
    }
  }
}

function hitPlayer(dmg) {
  let remaining = dmg;
  if (player.shield > 0) {
    const absorbed = Math.min(player.shield, remaining);
    player.shield -= absorbed;
    remaining -= absorbed;
  }
  if (remaining > 0) player.hp -= remaining;
  burst(player.x, player.y, '#ff4ad8', 14);
  floating(`-${dmg}`, player.x + rng(-12, 12), player.y - 25, '#ff8cc7');
  if (player.hp <= 0) {
    gameOver = true;
    overlay.classList.remove('hidden');
    overlay.innerHTML = `<div><h2>GAME OVER</h2><p>Score: ${Math.floor(state.score)}</p><p>Press R to restart.</p></div>`;
    addFeed('💀 You got rifted. Press R to run it back.');
  }
}

function updateBullets() {
  for (let i = bullets.length - 1; i >= 0; i -= 1) {
    const b = bullets[i];
    b.x += b.vx;
    b.y += b.vy;
    b.life -= 1;
    if (b.life <= 0 || b.x < -40 || b.x > WIDTH + 40 || b.y < -40 || b.y > HEIGHT + 40) {
      bullets.splice(i, 1);
      continue;
    }
    if (b.enemyBullet && dist(b, player) < player.r + 4) {
      hitPlayer(b.damage);
      bullets.splice(i, 1);
      continue;
    }
    if (b.enemyBullet) continue;
    for (let j = enemies.length - 1; j >= 0; j -= 1) {
      const e = enemies[j];
      if (dist(b, e) < e.r + 4) {
        const crit = Math.random() < player.luck;
        const dmg = crit ? b.damage * 2 : b.damage;
        if (crit) state.crits += 1;
        e.hp -= dmg;
        burst(b.x, b.y, crit ? '#fff447' : '#3df7ff', crit ? 10 : 4);
        if (b.pierce > 0) {
          b.pierce -= 1;
        } else {
          bullets.splice(i, 1);
        }
        if (e.hp <= 0) {
          const val = e.type === 'boss' ? 320 : 18;
          state.score += val * state.combo;
          state.coins += Math.round(val / 4);
          state.kills += 1;
          comboTimer = 180;
          state.combo = clamp(state.combo + 0.08, 1, 9);
          burst(e.x, e.y, e.color, e.type === 'boss' ? 80 : 26);
          floating(`+${Math.floor(val * state.combo)}`, e.x, e.y, '#c1ff4d');
          coins.push({ x: e.x, y: e.y, vx: rng(-1, 1), vy: rng(-1, 1), value: e.type === 'boss' ? 40 : 4 });
          if (e.type === 'boss') {
            state.bossActive = false;
            state.wave += 1;
            addFeed('🏆 Rift Boss defeated! The crowd goes interdimensional.');
          }
          enemies.splice(j, 1);
        }
        break;
      }
    }
  }
}

function updateEnemies() {
  for (let i = enemies.length - 1; i >= 0; i -= 1) {
    const e = enemies[i];
    enemyAI(e);
    if (dist(e, player) < e.r + player.r) {
      hitPlayer(e.type === 'boss' ? 22 : 9);
      e.hp -= 12;
      e.x += (e.x - player.x) * 0.2;
      e.y += (e.y - player.y) * 0.2;
    }
  }
}

function updateCoins() {
  for (let i = coins.length - 1; i >= 0; i -= 1) {
    const c = coins[i];
    c.vx *= 0.97;
    c.vy *= 0.97;
    const d = dist(c, player);
    if (d < player.magnet) {
      const a = Math.atan2(player.y - c.y, player.x - c.x);
      c.vx += Math.cos(a) * 0.5;
      c.vy += Math.sin(a) * 0.5;
    }
    c.x += c.vx;
    c.y += c.vy;
    if (d < player.r + 8) {
      state.coins += c.value;
      floating(`+${c.value}c`, c.x, c.y, '#ffd86f');
      coins.splice(i, 1);
    }
  }
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= 1;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = texts.length - 1; i >= 0; i -= 1) {
    const t = texts[i];
    t.y -= 0.6;
    t.life -= 1;
    if (t.life <= 0) texts.splice(i, 1);
  }
  for (let i = lightnings.length - 1; i >= 0; i -= 1) {
    lightnings[i].life -= 1;
    if (lightnings[i].life <= 0) lightnings.splice(i, 1);
  }
}

function drawBackground() {
  const grad = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  grad.addColorStop(0, '#030712');
  grad.addColorStop(1, '#0b1740');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 127 + frame * 0.3) % WIDTH;
    const y = (i * 71 + frame * 0.17) % HEIGHT;
    ctx.fillStyle = `rgba(110, 170, 255, ${0.05 + (i % 10) * 0.01})`;
    ctx.beginPath();
    ctx.arc(x, y, (i % 3) + 1, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  ctx.fillStyle = '#3df7ff';
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-14, -13);
  ctx.lineTo(-8, 0);
  ctx.lineTo(-14, 13);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d5f9ff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawEntities() {
  for (const c of coins) {
    ctx.fillStyle = '#ffd86f';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const e of enemies) {
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
    ctx.fill();
    const hpW = e.r * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(e.x - e.r, e.y - e.r - 12, hpW, 5);
    ctx.fillStyle = '#7cf2a9';
    ctx.fillRect(e.x - e.r, e.y - e.r - 12, (e.hp / e.maxHp) * hpW, 5);
  }
  for (const b of bullets) {
    ctx.fillStyle = b.enemyBullet ? '#ff77de' : '#8df4ff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.enemyBullet ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life / 50;
    ctx.fillRect(p.x, p.y, p.size, p.size);
    ctx.globalAlpha = 1;
  }
  for (const t of texts) {
    ctx.fillStyle = t.color;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(t.text, t.x, t.y);
  }
  for (const l of lightnings) {
    ctx.strokeStyle = '#c1ff4d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(l.x1, l.y1);
    ctx.lineTo((l.x1 + l.x2) / 2 + rng(-12, 12), (l.y1 + l.y2) / 2 + rng(-12, 12));
    ctx.lineTo(l.x2, l.y2);
    ctx.stroke();
  }
}

function drawHUD() {
  waveEl.textContent = state.wave;
  scoreEl.textContent = Math.floor(state.score);
  comboEl.textContent = `x${state.combo.toFixed(2)}`;
  coinsEl.textContent = state.coins;
  healthEl.textContent = Math.floor(player.hp);
  shieldEl.textContent = Math.floor(player.shield);
  powerStateEl.textContent = state.powerCooldown <= 0 ? 'Ready (Press E)' : `Charging ${Math.ceil(state.powerCooldown / 60)}s`;
}

function render() {
  drawBackground();
  drawEntities();
  drawPlayer();
  drawHUD();
}

function waveLogic() {
  const spawnRate = Math.max(12, 55 - state.wave * 2);
  if (!state.bossActive && frame % spawnRate === 0) spawnEnemy();
  if (!state.bossActive && state.wave % 5 === 0 && enemies.length < 2) spawnBoss();
  if (!state.bossActive && state.kills > state.wave * 14) {
    state.wave += 1;
    state.kills = 0;
    state.missionIndex = (state.missionIndex + 1) % FUN_MISSIONS.length;
    showMissions();
    addFeed(`🌊 Wave ${state.wave} reached. Things get spicier.`);
  }
}

function openShop() {
  shopItemsEl.innerHTML = upgrades.map((u, idx) => `
    <div class='shop-item'>
      <strong>${u.name}</strong> - ${u.cost} coins
      <p>${u.desc}</p>
      <button data-buy='${idx}'>Buy</button>
    </div>
  `).join('');
  shopModal.classList.remove('hidden');
}

shopItemsEl.addEventListener('click', (ev) => {
  const target = ev.target;
  if (!(target instanceof HTMLElement)) return;
  const id = target.dataset.buy;
  if (id == null) return;
  const u = upgrades[Number(id)];
  if (!u) return;
  if (state.coins < u.cost) {
    addFeed('🪙 Not enough coins for that upgrade.');
    return;
  }
  state.coins -= u.cost;
  u.buy();
  addFeed(`🛠️ Upgraded: ${u.name}`);
});

function tick() {
  if (paused || gameOver) return;
  frame += 1;
  if (state.powerCooldown > 0) state.powerCooldown -= 1;
  if (comboTimer > 0) {
    comboTimer -= 1;
  } else {
    state.combo = clamp(state.combo - 0.02, 1, 99);
  }
  updatePlayer();
  updateEnemies();
  updateBullets();
  updateCoins();
  updateParticles();
  waveLogic();
}

function loop(now) {
  const dt = now - lastTime;
  lastTime = now;
  const steps = Math.max(1, Math.min(3, Math.floor(dt / 16.666)));
  for (let i = 0; i < steps; i += 1) tick();
  render();
  requestAnimationFrame(loop);
}

function resetGame() {
  state.wave = 1;
  state.score = 0;
  state.combo = 1;
  state.coins = 0;
  state.kills = 0;
  state.bossActive = false;
  state.powerCooldown = 0;
  player.x = WIDTH / 2;
  player.y = HEIGHT / 2;
  player.hp = player.maxHp;
  player.shield = player.maxShield / 2;
  enemies.length = 0;
  bullets.length = 0;
  particles.length = 0;
  texts.length = 0;
  coins.length = 0;
  lightnings.length = 0;
  frame = 0;
  comboTimer = 0;
  gameOver = false;
  overlay.classList.add('hidden');
  addFeed('🔁 Run restarted. Smash the Rift.');
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === 'shift') doDash();
  if (k === 'e') usePower();
  if (k === 'r' && gameOver) resetGame();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * WIDTH;
  mouse.y = ((e.clientY - rect.top) / rect.height) * HEIGHT;
});
canvas.addEventListener('mousedown', () => { mouse.down = true; });
window.addEventListener('mouseup', () => { mouse.down = false; });

pauseBtn.addEventListener('click', () => {
  paused = !paused;
  pauseBtn.textContent = paused ? 'Resume' : 'Pause';
  if (paused) {
    overlay.classList.remove('hidden');
    overlay.innerHTML = '<div><h2>Paused</h2><p>Take a breath, then jump back in.</p></div>';
  } else if (!gameOver) {
    overlay.classList.add('hidden');
  }
});

muteBtn.addEventListener('click', () => {
  muted = !muted;
  muteBtn.textContent = muted ? 'Unmute' : 'Mute';
});
upgradeBtn.addEventListener('click', openShop);
closeShop.addEventListener('click', () => shopModal.classList.add('hidden'));

showMissions();
addFeed('🎉 Welcome to Neon Rift Arena. Move fast and break everything.');
player.shield = 20;
requestAnimationFrame(loop);
