'use client';

import { useEffect, useState, useMemo } from 'react';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type MascotMood = 'happy' | 'working' | 'stressed';

export type MascotProps = {
  taskCount: number;
  estimateTotal: number;
  animalType?: string;
};

const ANIMAL_TYPES = [
  'cat', 'dog', 'rabbit', 'bear', 'fox', 'panda', 'penguin', 'koala',
  'hamster', 'owl', 'deer', 'dolphin', 'lion', 'elephant', 'tiger',
  'monkey', 'sheep', 'raccoon', 'squirrel', 'whale',
] as const;

type AnimalType = (typeof ANIMAL_TYPES)[number];

// ---------------------------------------------------------------------------
// Mood logic  -- use the WORSE of taskCount vs estimateTotal
// ---------------------------------------------------------------------------

function getMood(taskCount: number, estimateTotal: number): MascotMood {
  const moodByCount: MascotMood =
    taskCount === 0 ? 'happy' : taskCount <= 5 ? 'working' : 'stressed';
  const moodByEstimate: MascotMood =
    estimateTotal === 0 ? 'happy' : estimateTotal <= 400 ? 'working' : 'stressed';

  const rank: Record<MascotMood, number> = { happy: 0, working: 1, stressed: 2 };
  return rank[moodByCount] >= rank[moodByEstimate] ? moodByCount : moodByEstimate;
}

// ---------------------------------------------------------------------------
// Messages -- CatchBall themed
// ---------------------------------------------------------------------------

function getMoodMessage(mood: MascotMood, taskCount: number): string {
  switch (mood) {
    case 'happy': {
      const msgs = [
        'ボールゼロ！ナイスキャッチ！',
        '全部キャッチ完了！お疲れさま！',
        'グラウンドはピカピカ！ゆっくり休もう！',
        '完全試合達成！今日はMVPだね！',
        'ボール残りなし！最高のプレー！',
      ];
      return msgs[Math.floor(Math.random() * msgs.length)];
    }
    case 'working': {
      const msgs = [
        `${taskCount}個のボール、いい感じにキャッチボールできてるね！`,
        'リズムよく投げ返していこう！',
        'ナイスキャッチ！この調子で続けよう！',
        `あと${taskCount}球！テンポよくいこう！`,
        'いいフォームで投げ返してるね！',
      ];
      return msgs[Math.floor(Math.random() * msgs.length)];
    }
    case 'stressed': {
      const msgs = [
        `${taskCount}個はボール溜まりすぎ…投げ返そう！`,
        'ボールだらけ！一個ずつ拾って返そう！',
        'フィールドがボールで埋まってるよ…！',
        '落ち着いて、まず一球ずつ！',
        'ボール多すぎてジャグリング状態…！',
      ];
      return msgs[Math.floor(Math.random() * msgs.length)];
    }
  }
}

// ---------------------------------------------------------------------------
// Color palettes per mood
// ---------------------------------------------------------------------------

function getMoodColors(mood: MascotMood) {
  switch (mood) {
    case 'happy':
      return { primary: '#4ade80', primaryDark: '#22c55e', accent: '#fbbf24', glow: '#bbf7d0' };
    case 'working':
      return { primary: '#60a5fa', primaryDark: '#3b82f6', accent: '#93c5fd', glow: '#dbeafe' };
    case 'stressed':
      return { primary: '#f87171', primaryDark: '#ef4444', accent: '#fca5a5', glow: '#fee2e2' };
  }
}

// ---------------------------------------------------------------------------
// Ball SVG (shared)
// ---------------------------------------------------------------------------

function BallSVG({ x, y, r = 5 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="url(#ballGrad)" stroke="#c2410c" strokeWidth="0.5" />
      <path
        d={`M ${x - r * 0.6} ${y - r * 0.2} Q ${x} ${y - r * 0.8} ${x + r * 0.6} ${y - r * 0.2}`}
        stroke="#dc2626" strokeWidth="0.6" fill="none"
      />
      <path
        d={`M ${x - r * 0.6} ${y + r * 0.3} Q ${x} ${y + r * 0.9} ${x + r * 0.6} ${y + r * 0.3}`}
        stroke="#dc2626" strokeWidth="0.6" fill="none"
      />
      <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.18} fill="white" opacity="0.6" />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Detailed animal SVGs (cat, dog, rabbit, bear, fox)
// ---------------------------------------------------------------------------

function CatSVG({ mood }: { mood: MascotMood }) {
  const c = getMoodColors(mood);
  return (
    <g>
      {/* Tail */}
      <path d="M 22 75 Q 8 60 14 45" stroke={c.primaryDark} strokeWidth="4" fill="none" strokeLinecap="round" />
      {/* Body */}
      <ellipse cx="50" cy="62" rx="24" ry="22" fill={c.primary} />
      <ellipse cx="50" cy="62" rx="24" ry="22" fill="url(#bodyShine)" />
      {/* Belly */}
      <ellipse cx="50" cy="66" rx="15" ry="14" fill="white" opacity="0.35" />
      {/* Head */}
      <circle cx="50" cy="38" r="20" fill={c.primary} />
      <circle cx="50" cy="38" r="20" fill="url(#bodyShine)" />
      {/* Ears - triangular */}
      <polygon points="32,22 28,6 42,18" fill={c.primary} />
      <polygon points="34,20 31,10 41,18" fill={c.accent} opacity="0.6" />
      <polygon points="68,22 72,6 58,18" fill={c.primary} />
      <polygon points="66,20 69,10 59,18" fill={c.accent} opacity="0.6" />
      {/* Face */}
      <EyesPair mood={mood} leftX={42} rightX={58} y={36} />
      {/* Nose - cat triangle */}
      <polygon points="50,42 47,45 53,45" fill="#f472b6" />
      {/* Whiskers */}
      <line x1="30" y1="43" x2="43" y2="42" stroke="#94a3b8" strokeWidth="0.7" />
      <line x1="29" y1="47" x2="43" y2="45" stroke="#94a3b8" strokeWidth="0.7" />
      <line x1="57" y1="42" x2="70" y2="43" stroke="#94a3b8" strokeWidth="0.7" />
      <line x1="57" y1="45" x2="71" y2="47" stroke="#94a3b8" strokeWidth="0.7" />
      {/* Mouth */}
      <MouthShape mood={mood} y={48} />
      {/* Cheeks */}
      <circle cx="35" cy="44" r="4" fill={c.accent} opacity="0.4" />
      <circle cx="65" cy="44" r="4" fill={c.accent} opacity="0.4" />
      {/* Paws */}
      <ellipse cx="36" cy="82" rx="7" ry="4" fill={c.primaryDark} />
      <ellipse cx="64" cy="82" rx="7" ry="4" fill={c.primaryDark} />
      {/* Arms */}
      <ellipse cx="28" cy="64" rx="5" ry="9" fill={c.primaryDark} transform="rotate(12, 28, 64)" />
      <ellipse cx="72" cy="64" rx="5" ry="9" fill={c.primaryDark} transform="rotate(-12, 72, 64)" />
      {/* Paw pads */}
      <circle cx="36" cy="83" r="1.5" fill={c.accent} opacity="0.5" />
      <circle cx="64" cy="83" r="1.5" fill={c.accent} opacity="0.5" />
    </g>
  );
}

function DogSVG({ mood }: { mood: MascotMood }) {
  const c = getMoodColors(mood);
  return (
    <g>
      {/* Tail - wagging */}
      <path d="M 75 70 Q 88 55 82 42" stroke={c.primaryDark} strokeWidth="5" fill="none" strokeLinecap="round" className={mood === 'happy' ? 'animate-mascot-wag' : ''} />
      {/* Body */}
      <ellipse cx="50" cy="62" rx="26" ry="23" fill={c.primary} />
      <ellipse cx="50" cy="62" rx="26" ry="23" fill="url(#bodyShine)" />
      {/* Belly */}
      <ellipse cx="50" cy="67" rx="16" ry="14" fill="white" opacity="0.3" />
      {/* Head */}
      <circle cx="50" cy="36" r="21" fill={c.primary} />
      <circle cx="50" cy="36" r="21" fill="url(#bodyShine)" />
      {/* Floppy ears */}
      <ellipse cx="28" cy="30" rx="9" ry="16" fill={c.primaryDark} transform="rotate(-15, 28, 30)" />
      <ellipse cx="72" cy="30" rx="9" ry="16" fill={c.primaryDark} transform="rotate(15, 72, 30)" />
      {/* Snout */}
      <ellipse cx="50" cy="44" rx="10" ry="7" fill="white" opacity="0.5" />
      {/* Face */}
      <EyesPair mood={mood} leftX={41} rightX={59} y={34} />
      {/* Nose */}
      <ellipse cx="50" cy="42" rx="4" ry="3" fill="#1e293b" />
      <circle cx="49" cy="41" r="1" fill="white" opacity="0.4" />
      {/* Mouth */}
      <MouthShape mood={mood} y={48} />
      {/* Cheeks */}
      <circle cx="35" cy="42" r="4" fill={c.accent} opacity="0.4" />
      <circle cx="65" cy="42" r="4" fill={c.accent} opacity="0.4" />
      {/* Paws */}
      <ellipse cx="36" cy="83" rx="8" ry="4" fill={c.primaryDark} />
      <ellipse cx="64" cy="83" rx="8" ry="4" fill={c.primaryDark} />
      {/* Arms */}
      <ellipse cx="27" cy="64" rx="6" ry="10" fill={c.primaryDark} transform="rotate(10, 27, 64)" />
      <ellipse cx="73" cy="64" rx="6" ry="10" fill={c.primaryDark} transform="rotate(-10, 73, 64)" />
      {/* Tongue out when happy */}
      {mood === 'happy' && (
        <ellipse cx="53" cy="52" rx="3" ry="4" fill="#f472b6" />
      )}
    </g>
  );
}

function RabbitSVG({ mood }: { mood: MascotMood }) {
  const c = getMoodColors(mood);
  return (
    <g>
      {/* Long ears */}
      <ellipse cx="38" cy="10" rx="6" ry="18" fill={c.primary} transform="rotate(-8, 38, 10)" />
      <ellipse cx="38" cy="10" rx="3.5" ry="14" fill={c.accent} opacity="0.5" transform="rotate(-8, 38, 10)" />
      <ellipse cx="62" cy="10" rx="6" ry="18" fill={c.primary} transform="rotate(8, 62, 10)" />
      <ellipse cx="62" cy="10" rx="3.5" ry="14" fill={c.accent} opacity="0.5" transform="rotate(8, 62, 10)" />
      {/* Body */}
      <ellipse cx="50" cy="62" rx="23" ry="22" fill={c.primary} />
      <ellipse cx="50" cy="62" rx="23" ry="22" fill="url(#bodyShine)" />
      {/* Belly */}
      <ellipse cx="50" cy="66" rx="14" ry="13" fill="white" opacity="0.35" />
      {/* Head */}
      <circle cx="50" cy="38" r="19" fill={c.primary} />
      <circle cx="50" cy="38" r="19" fill="url(#bodyShine)" />
      {/* Fluffy tail */}
      <circle cx="75" cy="70" r="6" fill="white" opacity="0.8" />
      {/* Face */}
      <EyesPair mood={mood} leftX={42} rightX={58} y={36} />
      {/* Nose */}
      <ellipse cx="50" cy="43" rx="2.5" ry="2" fill="#f472b6" />
      {/* Y-shaped mouth */}
      <line x1="50" y1="45" x2="50" y2="48" stroke="#1e293b" strokeWidth="1" />
      <MouthShape mood={mood} y={48} />
      {/* Cheeks */}
      <circle cx="34" cy="43" r="4.5" fill={c.accent} opacity="0.4" />
      <circle cx="66" cy="43" r="4.5" fill={c.accent} opacity="0.4" />
      {/* Paws */}
      <ellipse cx="38" cy="82" rx="7" ry="5" fill={c.primaryDark} />
      <ellipse cx="62" cy="82" rx="7" ry="5" fill={c.primaryDark} />
      {/* Arms */}
      <ellipse cx="29" cy="62" rx="5" ry="8" fill={c.primaryDark} transform="rotate(15, 29, 62)" />
      <ellipse cx="71" cy="62" rx="5" ry="8" fill={c.primaryDark} transform="rotate(-15, 71, 62)" />
    </g>
  );
}

function BearSVG({ mood }: { mood: MascotMood }) {
  const c = getMoodColors(mood);
  return (
    <g>
      {/* Body -- bigger, rounder */}
      <ellipse cx="50" cy="60" rx="28" ry="26" fill={c.primary} />
      <ellipse cx="50" cy="60" rx="28" ry="26" fill="url(#bodyShine)" />
      {/* Belly */}
      <ellipse cx="50" cy="65" rx="17" ry="16" fill="white" opacity="0.3" />
      {/* Head */}
      <circle cx="50" cy="34" r="22" fill={c.primary} />
      <circle cx="50" cy="34" r="22" fill="url(#bodyShine)" />
      {/* Round ears */}
      <circle cx="30" cy="18" r="9" fill={c.primary} />
      <circle cx="30" cy="18" r="5.5" fill={c.primaryDark} />
      <circle cx="70" cy="18" r="9" fill={c.primary} />
      <circle cx="70" cy="18" r="5.5" fill={c.primaryDark} />
      {/* Muzzle */}
      <ellipse cx="50" cy="42" rx="11" ry="8" fill="white" opacity="0.45" />
      {/* Face */}
      <EyesPair mood={mood} leftX={40} rightX={60} y={33} />
      {/* Nose */}
      <ellipse cx="50" cy="40" rx="4" ry="3" fill="#1e293b" />
      <circle cx="49" cy="39" r="1.2" fill="white" opacity="0.3" />
      {/* Mouth */}
      <MouthShape mood={mood} y={47} />
      {/* Cheeks */}
      <circle cx="34" cy="42" r="5" fill={c.accent} opacity="0.35" />
      <circle cx="66" cy="42" r="5" fill={c.accent} opacity="0.35" />
      {/* Paws */}
      <ellipse cx="36" cy="84" rx="9" ry="5" fill={c.primaryDark} />
      <ellipse cx="64" cy="84" rx="9" ry="5" fill={c.primaryDark} />
      {/* Paw pads */}
      <circle cx="33" cy="85" r="1.8" fill={c.accent} opacity="0.4" />
      <circle cx="39" cy="85" r="1.8" fill={c.accent} opacity="0.4" />
      <circle cx="61" cy="85" r="1.8" fill={c.accent} opacity="0.4" />
      <circle cx="67" cy="85" r="1.8" fill={c.accent} opacity="0.4" />
      {/* Arms */}
      <ellipse cx="25" cy="62" rx="7" ry="11" fill={c.primaryDark} transform="rotate(10, 25, 62)" />
      <ellipse cx="75" cy="62" rx="7" ry="11" fill={c.primaryDark} transform="rotate(-10, 75, 62)" />
    </g>
  );
}

function FoxSVG({ mood }: { mood: MascotMood }) {
  const c = getMoodColors(mood);
  return (
    <g>
      {/* Big bushy tail */}
      <path d="M 24 72 Q 4 50 12 32 Q 18 38 22 54" fill={c.primary} />
      <path d="M 22 68 Q 8 52 14 38" stroke="white" strokeWidth="2" fill="none" opacity="0.3" />
      {/* Tail tip */}
      <circle cx="12" cy="33" r="4" fill="white" opacity="0.6" />
      {/* Body */}
      <ellipse cx="50" cy="62" rx="24" ry="22" fill={c.primary} />
      <ellipse cx="50" cy="62" rx="24" ry="22" fill="url(#bodyShine)" />
      {/* Belly -- white like a real fox */}
      <ellipse cx="50" cy="67" rx="15" ry="14" fill="white" opacity="0.45" />
      {/* Head */}
      <circle cx="50" cy="37" r="20" fill={c.primary} />
      <circle cx="50" cy="37" r="20" fill="url(#bodyShine)" />
      {/* Pointed ears */}
      <polygon points="30,22 24,2 40,16" fill={c.primary} />
      <polygon points="32,20 27,7 39,17" fill={c.primaryDark} opacity="0.5" />
      <polygon points="70,22 76,2 60,16" fill={c.primary} />
      <polygon points="68,20 73,7 61,17" fill={c.primaryDark} opacity="0.5" />
      {/* White face markings */}
      <path d="M 40 30 Q 50 50 60 30 Q 55 26 50 25 Q 45 26 40 30" fill="white" opacity="0.4" />
      {/* Face */}
      <EyesPair mood={mood} leftX={42} rightX={58} y={35} />
      {/* Nose */}
      <ellipse cx="50" cy="43" rx="3" ry="2.5" fill="#1e293b" />
      <circle cx="49" cy="42" r="0.8" fill="white" opacity="0.3" />
      {/* Mouth */}
      <MouthShape mood={mood} y={48} />
      {/* Cheeks */}
      <circle cx="35" cy="42" r="4" fill={c.accent} opacity="0.35" />
      <circle cx="65" cy="42" r="4" fill={c.accent} opacity="0.35" />
      {/* Paws */}
      <ellipse cx="37" cy="82" rx="7" ry="4" fill={c.primaryDark} />
      <ellipse cx="63" cy="82" rx="7" ry="4" fill={c.primaryDark} />
      {/* Arms */}
      <ellipse cx="28" cy="63" rx="5" ry="9" fill={c.primaryDark} transform="rotate(12, 28, 63)" />
      <ellipse cx="72" cy="63" rx="5" ry="9" fill={c.primaryDark} transform="rotate(-12, 72, 63)" />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Generic round animal (fallback for the other 15 types)
// ---------------------------------------------------------------------------

const GENERIC_FEATURES: Record<string, { earStyle: 'round' | 'pointed' | 'floppy' | 'none'; bodyRatio: number; extraColor?: string }> = {
  panda:    { earStyle: 'round', bodyRatio: 1.1, extraColor: '#1e293b' },
  penguin:  { earStyle: 'none', bodyRatio: 1.0 },
  koala:    { earStyle: 'round', bodyRatio: 1.05, extraColor: '#94a3b8' },
  hamster:  { earStyle: 'round', bodyRatio: 0.95 },
  owl:      { earStyle: 'pointed', bodyRatio: 1.0 },
  deer:     { earStyle: 'pointed', bodyRatio: 1.0 },
  dolphin:  { earStyle: 'none', bodyRatio: 1.1 },
  lion:     { earStyle: 'round', bodyRatio: 1.1 },
  elephant: { earStyle: 'floppy', bodyRatio: 1.15 },
  tiger:    { earStyle: 'round', bodyRatio: 1.05 },
  monkey:   { earStyle: 'round', bodyRatio: 0.95 },
  sheep:    { earStyle: 'floppy', bodyRatio: 1.0 },
  raccoon:  { earStyle: 'round', bodyRatio: 0.95 },
  squirrel: { earStyle: 'pointed', bodyRatio: 0.9 },
  whale:    { earStyle: 'none', bodyRatio: 1.2 },
};

function GenericAnimalSVG({ mood, animalType }: { mood: MascotMood; animalType: string }) {
  const c = getMoodColors(mood);
  const features = GENERIC_FEATURES[animalType] ?? { earStyle: 'round' as const, bodyRatio: 1.0 };
  const br = features.bodyRatio;

  return (
    <g>
      {/* Body */}
      <ellipse cx="50" cy="60" rx={24 * br} ry={23 * br} fill={c.primary} />
      <ellipse cx="50" cy="60" rx={24 * br} ry={23 * br} fill="url(#bodyShine)" />
      {/* Belly */}
      <ellipse cx="50" cy="64" rx={14 * br} ry={13 * br} fill="white" opacity="0.3" />
      {/* Head */}
      <circle cx="50" cy="36" r={20 * br} fill={c.primary} />
      <circle cx="50" cy="36" r={20 * br} fill="url(#bodyShine)" />

      {/* Ears */}
      {features.earStyle === 'round' && (
        <>
          <circle cx="32" cy="20" r="8" fill={features.extraColor ?? c.primaryDark} />
          <circle cx="32" cy="20" r="4.5" fill={c.accent} opacity="0.5" />
          <circle cx="68" cy="20" r="8" fill={features.extraColor ?? c.primaryDark} />
          <circle cx="68" cy="20" r="4.5" fill={c.accent} opacity="0.5" />
        </>
      )}
      {features.earStyle === 'pointed' && (
        <>
          <polygon points="32,22 26,4 42,18" fill={c.primaryDark} />
          <polygon points="68,22 74,4 58,18" fill={c.primaryDark} />
        </>
      )}
      {features.earStyle === 'floppy' && (
        <>
          <ellipse cx="26" cy="32" rx="8" ry="14" fill={c.primaryDark} transform="rotate(-20, 26, 32)" />
          <ellipse cx="74" cy="32" rx="8" ry="14" fill={c.primaryDark} transform="rotate(20, 74, 32)" />
        </>
      )}

      {/* Face */}
      <EyesPair mood={mood} leftX={42} rightX={58} y={34} />
      {/* Nose */}
      <ellipse cx="50" cy="42" rx="3" ry="2.5" fill="#1e293b" />
      <circle cx="49" cy="41" r="0.8" fill="white" opacity="0.3" />
      {/* Mouth */}
      <MouthShape mood={mood} y={48} />
      {/* Cheeks */}
      <circle cx="35" cy="42" r="4" fill={c.accent} opacity="0.35" />
      <circle cx="65" cy="42" r="4" fill={c.accent} opacity="0.35" />
      {/* Paws */}
      <ellipse cx="37" cy="82" rx="7" ry="4" fill={c.primaryDark} />
      <ellipse cx="63" cy="82" rx="7" ry="4" fill={c.primaryDark} />
      {/* Arms */}
      <ellipse cx="28" cy="62" rx="5" ry="9" fill={c.primaryDark} transform="rotate(10, 28, 62)" />
      <ellipse cx="72" cy="62" rx="5" ry="9" fill={c.primaryDark} transform="rotate(-10, 72, 62)" />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Shared face primitives
// ---------------------------------------------------------------------------

function EyesPair({ mood, leftX, rightX, y }: { mood: MascotMood; leftX: number; rightX: number; y: number }) {
  if (mood === 'stressed') {
    return (
      <>
        <text x={leftX} y={y + 4} fontSize="10" textAnchor="middle" fill="#1e293b" fontWeight="bold">x</text>
        <text x={rightX} y={y + 4} fontSize="10" textAnchor="middle" fill="#1e293b" fontWeight="bold">x</text>
      </>
    );
  }
  const ry = mood === 'happy' ? 5 : 4;
  return (
    <>
      {/* Left eye */}
      <ellipse cx={leftX} cy={y} rx="4.5" ry={ry} fill="#1e293b" />
      <circle cx={leftX - 1.5} cy={y - 1.5} r="1.8" fill="white" />
      <circle cx={leftX + 1} cy={y + 1} r="0.8" fill="white" opacity="0.5" />
      {/* Right eye */}
      <ellipse cx={rightX} cy={y} rx="4.5" ry={ry} fill="#1e293b" />
      <circle cx={rightX - 1.5} cy={y - 1.5} r="1.8" fill="white" />
      <circle cx={rightX + 1} cy={y + 1} r="0.8" fill="white" opacity="0.5" />
    </>
  );
}

function MouthShape({ mood, y }: { mood: MascotMood; y: number }) {
  if (mood === 'happy') {
    return <path d={`M 43 ${y} Q 50 ${y + 8} 57 ${y}`} stroke="#1e293b" strokeWidth="2.2" fill="none" strokeLinecap="round" />;
  }
  if (mood === 'working') {
    return <path d={`M 45 ${y} Q 50 ${y + 4} 55 ${y}`} stroke="#1e293b" strokeWidth="1.8" fill="none" strokeLinecap="round" />;
  }
  // stressed
  return <path d={`M 43 ${y + 4} Q 50 ${y - 2} 57 ${y + 4}`} stroke="#1e293b" strokeWidth="2.2" fill="none" strokeLinecap="round" />;
}

// ---------------------------------------------------------------------------
// Mood accessories
// ---------------------------------------------------------------------------

function MoodAccessories({ mood }: { mood: MascotMood }) {
  if (mood === 'happy') {
    return (
      <>
        {/* Sparkles */}
        <g className="animate-twinkle">
          <polygon points="15,18 16.5,22 20,22 17,24.5 18,28 15,26 12,28 13,24.5 10,22 13.5,22" fill="#fbbf24" />
        </g>
        <g className="animate-twinkle-delay">
          <polygon points="82,14 83.2,17 86,17 83.8,18.8 84.5,21.5 82,20 79.5,21.5 80.2,18.8 78,17 80.8,17" fill="#fbbf24" />
        </g>
        <g className="animate-twinkle">
          <circle cx="88" cy="50" r="1.5" fill="#fbbf24" />
          <circle cx="10" cy="55" r="1" fill="#fbbf24" />
        </g>
        {/* Floating ball */}
        <g className="animate-ball-float">
          <BallSVG x={82} y={60} r={5} />
        </g>
      </>
    );
  }

  if (mood === 'working') {
    return (
      <>
        {/* Ball held in arm */}
        <BallSVG x={78} y={58} r={5} />
        {/* Clipboard */}
        <g transform="translate(16, 55) rotate(10)">
          <rect x="0" y="0" width="11" height="15" rx="1.5" fill="#fbbf24" stroke="#d97706" strokeWidth="0.8" />
          <rect x="3" y="-2" width="5" height="3" rx="1" fill="#d97706" />
          <line x1="2.5" y1="5" x2="8.5" y2="5" stroke="#92400e" strokeWidth="0.6" />
          <line x1="2.5" y1="8" x2="8" y2="8" stroke="#92400e" strokeWidth="0.6" />
          <line x1="2.5" y1="11" x2="6" y2="11" stroke="#92400e" strokeWidth="0.6" />
        </g>
      </>
    );
  }

  // stressed
  return (
    <>
      {/* Sweat drops */}
      <g className="animate-drip">
        <ellipse cx="76" cy="28" rx="2" ry="3.5" fill="#7dd3fc" />
        <circle cx="76" cy="25" r="1" fill="#7dd3fc" />
      </g>
      <g className="animate-drip-delay">
        <ellipse cx="24" cy="35" rx="1.5" ry="3" fill="#7dd3fc" />
      </g>
      {/* Balls flying around */}
      <g className="animate-ball-orbit1">
        <BallSVG x={12} y={20} r={4} />
      </g>
      <g className="animate-ball-orbit2">
        <BallSVG x={88} y={18} r={3.5} />
      </g>
      <g className="animate-ball-orbit3">
        <BallSVG x={85} y={75} r={3} />
      </g>
      {/* Stressed eyebrows */}
      <line x1="35" y1="25" x2="44" y2="28" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
      <line x1="56" y1="28" x2="65" y2="25" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
    </>
  );
}

// ---------------------------------------------------------------------------
// Main SVG composer
// ---------------------------------------------------------------------------

function MascotSVG({ mood, animalType }: { mood: MascotMood; animalType: AnimalType }) {
  const animClass =
    mood === 'happy'
      ? 'animate-mascot-bounce'
      : mood === 'working'
      ? 'animate-mascot-nod'
      : 'animate-mascot-shake';

  const renderAnimal = () => {
    switch (animalType) {
      case 'cat':    return <CatSVG mood={mood} />;
      case 'dog':    return <DogSVG mood={mood} />;
      case 'rabbit': return <RabbitSVG mood={mood} />;
      case 'bear':   return <BearSVG mood={mood} />;
      case 'fox':    return <FoxSVG mood={mood} />;
      default:       return <GenericAnimalSVG mood={mood} animalType={animalType} />;
    }
  };

  return (
    <svg viewBox="0 0 100 100" className={`w-24 h-24 ${animClass}`} role="img" aria-label="CatchBallマスコット">
      <defs>
        {/* Body highlight gradient */}
        <radialGradient id="bodyShine" cx="38%" cy="30%" r="65%">
          <stop offset="0%" stopColor="white" stopOpacity="0.25" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        {/* Ball gradient */}
        <radialGradient id="ballGrad" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#fca5a5" />
          <stop offset="50%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#b91c1c" />
        </radialGradient>
        {/* Drop shadow filter */}
        <filter id="dropShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#00000020" />
        </filter>
      </defs>

      {/* Ground shadow */}
      <ellipse cx="50" cy="93" rx="24" ry="4" fill="rgba(0,0,0,0.08)" />

      {/* Animal body */}
      <g filter="url(#dropShadow)">
        {renderAnimal()}
      </g>

      {/* Mood accessories (sparkles, balls, sweat, etc.) */}
      <MoodAccessories mood={mood} />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// CSS keyframe injection (for ball / accessory animations)
// ---------------------------------------------------------------------------

const extraStyles = `
@keyframes ball-float {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-6px); }
}
@keyframes ball-orbit1 {
  0%   { transform: translate(0,0) rotate(0deg); }
  25%  { transform: translate(6px,-4px) rotate(90deg); }
  50%  { transform: translate(0,-8px) rotate(180deg); }
  75%  { transform: translate(-6px,-4px) rotate(270deg); }
  100% { transform: translate(0,0) rotate(360deg); }
}
@keyframes ball-orbit2 {
  0%   { transform: translate(0,0); }
  25%  { transform: translate(-4px,5px); }
  50%  { transform: translate(0,8px); }
  75%  { transform: translate(4px,5px); }
  100% { transform: translate(0,0); }
}
@keyframes ball-orbit3 {
  0%   { transform: translate(0,0); }
  33%  { transform: translate(-5px,-3px); }
  66%  { transform: translate(3px,-6px); }
  100% { transform: translate(0,0); }
}
@keyframes drip {
  0%, 100% { transform: translateY(0); opacity: 1; }
  80%  { transform: translateY(6px); opacity: 0.3; }
}
@keyframes drip-delay {
  0%, 100% { transform: translateY(0); opacity: 1; }
  70%  { transform: translateY(5px); opacity: 0.2; }
}
@keyframes twinkle {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.3; transform: scale(0.6); }
}
@keyframes twinkle-delay {
  0%, 100% { opacity: 0.3; transform: scale(0.6); }
  50% { opacity: 1; transform: scale(1); }
}
@keyframes wag {
  0%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(12deg); }
  75% { transform: rotate(-12deg); }
}
.animate-ball-float   { animation: ball-float 2s ease-in-out infinite; }
.animate-ball-orbit1  { animation: ball-orbit1 1.8s ease-in-out infinite; }
.animate-ball-orbit2  { animation: ball-orbit2 2.2s ease-in-out infinite; }
.animate-ball-orbit3  { animation: ball-orbit3 2s ease-in-out infinite; }
.animate-drip         { animation: drip 1.5s ease-in-out infinite; }
.animate-drip-delay   { animation: drip-delay 1.5s ease-in-out infinite 0.4s; }
.animate-twinkle      { animation: twinkle 1.8s ease-in-out infinite; }
.animate-twinkle-delay{ animation: twinkle-delay 1.8s ease-in-out infinite; }
.animate-mascot-wag   { transform-origin: 75px 70px; animation: wag 0.4s ease-in-out infinite; }
`;

// ---------------------------------------------------------------------------
// Exported component
// ---------------------------------------------------------------------------

export default function Mascot({ taskCount, estimateTotal, animalType = 'cat' }: MascotProps) {
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(false);

  const resolvedAnimal: AnimalType = (ANIMAL_TYPES as readonly string[]).includes(animalType)
    ? (animalType as AnimalType)
    : 'cat';

  const mood = useMemo(() => getMood(taskCount, estimateTotal), [taskCount, estimateTotal]);

  useEffect(() => {
    setMessage(getMoodMessage(mood, taskCount));
    setVisible(false);
    const t = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(t);
  }, [mood, taskCount]);

  return (
    <>
      {/* Inject extra keyframe styles once */}
      <style dangerouslySetInnerHTML={{ __html: extraStyles }} />

      <div
        className={`flex items-center gap-4 p-4 rounded-xl border border-main-border bg-white/80 backdrop-blur-sm
          transition-all duration-500 ease-out
          ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}
          hover:shadow-lg hover:scale-[1.02] group`}
      >
        <div className="shrink-0">
          <MascotSVG mood={mood} animalType={resolvedAnimal} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="relative">
            <div
              className="bg-gray-50 rounded-lg rounded-tl-none px-3 py-2 text-sm text-main-text-dim
                border border-main-border/50 animate-fade-in-up"
            >
              {message}
            </div>
            {/* Speech bubble triangle */}
            <div
              className="absolute -left-0 top-0 w-2 h-2 bg-gray-50 border-l border-t border-main-border/50
                transform -translate-x-1 rotate-[-45deg] translate-y-1"
            />
          </div>
        </div>
      </div>
    </>
  );
}
