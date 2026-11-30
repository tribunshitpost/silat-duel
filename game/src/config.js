// SILAT DUEL — data: gaya hewan pencak silat, petarung, dan arena.
// Ditulis dari nol untuk entri ini; tidak ada aset luar, tidak ada network.

'use strict';

// Ukuran panggung dan lantai pendopo.
const ARENA = {
  width: 1280,
  height: 720,
  groundY: 606,
  leftWall: 70,
  rightWall: 1210,
  roundTime: 60,
};

// Tiga gaya hewan. Gaya mengubah kecepatan, kekuatan, jangkauan, jurus, dan warna aura.
const STYLES = {
  harimau: {
    id: 'harimau',
    name: 'Harimau',
    epithet: 'Si Raja Rimba',
    desc: 'Tenaga besar, cakaran maut. Lambat tapi sekali kena terasa.',
    speed: 4.0,
    power: 1.45,
    range: 1.0,
    aura: '#ff5a2a',
    auraSoft: 'rgba(255, 90, 42, 0.35)',
    trim: '#ff8c42',
    special: {
      name: 'Cakaran Harimau',
      desc: 'Terjangan cakar 3x, damage besar, jarak dekat.',
      damage: 22,
      reach: 120,
    },
  },
  elang: {
    id: 'elang',
    name: 'Elang',
    epithet: 'Si Pemburu Langit',
    desc: 'Paling cepat, tendangan menyelam dari udara, menjangkau setengah arena.',
    speed: 6.0,
    power: 1.0,
    range: 1.15,
    aura: '#ffc93c',
    auraSoft: 'rgba(255, 201, 60, 0.35)',
    trim: '#ffe08a',
    special: {
      name: 'Terjangan Elang',
      desc: 'Lompat tinggi, tendangan menyelam lintas arena.',
      damage: 18,
      reach: 170,
    },
  },
  ular: {
    id: 'ular',
    name: 'Ular',
    epithet: 'Si Penunggu Sunyi',
    desc: 'Jangkauan terjauh, sambaran cepat bagai lidah ular.',
    speed: 4.8,
    power: 1.0,
    range: 1.6,
    aura: '#4ade80',
    auraSoft: 'rgba(74, 222, 128, 0.35)',
    trim: '#a7f3c7',
    special: {
      name: 'Lidah Ular',
      desc: 'Sambaran lurus jarak jauh, paling jauh jangkauannya.',
      damage: 14,
      reach: 210,
    },
  },
};

const STYLE_ORDER = ['harimau', 'elang', 'ular'];

// Dua petarung orisinal.
const FIGHTERS = [
  {
    id: 'rangga',
    name: 'RANGGA',
    title: 'Pendekar Tapak Rimba',
    sash: '#c0392b',
    sashDark: '#7e2318',
    skin: '#c98a5a',
    skinDark: '#a96f42',
    pants: '#3d2b1f',
    headband: '#e8b23a',
    homeX: 380,
  },
  {
    id: 'kirana',
    name: 'KIRANA',
    title: 'Pendekar Bayang Senja',
    sash: '#1e6b3a',
    sashDark: '#124a26',
    skin: '#d9a06c',
    skinDark: '#b57e4e',
    pants: '#24382a',
    headband: '#e8b23a',
    homeX: 900,
  },
];

// Gerakan dasar: jangkauan (px) dan damage sebelum pengali gaya.
const MOVES = {
  light: { damage: 6, reach: 78, startup: 0.07, active: 0.08, recover: 0.16, meter: 11, knock: 3.5 },
  heavy: { damage: 11, reach: 102, startup: 0.15, active: 0.10, recover: 0.30, meter: 16, knock: 8 },
};

// Warna arena: senja emas di atas sawah.
const PALETTE = {
  skyTop: '#3b1d4e',
  skyMid: '#b3402e',
  skyLow: '#f2a541',
  sun: '#ffd97a',
  sunCore: '#fff3c4',
  mountainFar: '#5b2a52',
  mountainNear: '#3d1f3a',
  terrace: ['#2f7a3d', '#3f9a4a', '#57b25e', '#6fc46a'],
  floor: '#6b4423',
  floorDark: '#4a2d16',
  pillar: '#7a4a22',
  roof: '#8a2f23',
  roofTrim: '#e8b23a',
  mat: '#c9a86a',
  matDark: '#a8874f',
};
