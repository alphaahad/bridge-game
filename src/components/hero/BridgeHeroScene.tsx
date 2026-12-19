'use client';

import React, { useMemo } from 'react';
import { HERO_THEMES, SkySlot, getSkySlotByHour } from './heroThemes';
import { HERO_PAIRS, HERO_SPRITES, HeroPairId } from './spritePairs';

interface BridgeHeroSceneProps {
  skySlot?: SkySlot;
  pairId?: HeroPairId;
  showFigures?: boolean;
  variant?: 'full' | 'desktop_band';
  className?: string;
}

function cableY(x: number): number {
  if (x <= 102) {
    const t = x / 102;
    return (1 - t) ** 2 * 452 + 2 * (1 - t) * t * 434 + t ** 2 * 390;
  }
  if (x <= 290) {
    const t = (x - 102) / (290 - 102);
    return (1 - t) ** 2 * 390 + 2 * (1 - t) * t * 478 + t ** 2 * 390;
  }
  const t = (x - 290) / (390 - 290);
  return (1 - t) ** 2 * 390 + 2 * (1 - t) * t * 434 + t ** 2 * 452;
}

function Sprite({ id }: { id: string }) {
  const sp = HERO_SPRITES[id];
  if (!sp) return null;
  return (
    <g transform="scale(4)">
      {sp.base.map((l, i) => <path key={`b${i}`} fill={l.fill} d={l.d} />)}
      <g className="hero-la">{sp.legsA.map((l, i) => <path key={`a${i}`} fill={l.fill} d={l.d} />)}</g>
      <g className="hero-lb" opacity={0}>{sp.legsB.map((l, i) => <path key={`l${i}`} fill={l.fill} d={l.d} />)}</g>
    </g>
  );
}

/** Full-width subtle widescreen starfield layer rendered once behind the desktop upper sky */
export function DesktopStarfieldSky({ skySlot }: { skySlot: SkySlot }) {
  const theme = HERO_THEMES[skySlot];
  const stars = theme.starsMode === 'dawn'
    ? [
        [80, 62, 2], [240, 118, 2], [430, 44, 2], [680, 96, 2],
        [980, 52, 2], [1180, 128, 2], [1360, 74, 2], [150, 210, 2], [1290, 224, 2],
      ]
    : [
        [44, 72, 3], [142, 168, 2], [220, 42, 2], [316, 134, 3], [408, 228, 2],
        [520, 64, 2], [630, 186, 2], [810, 48, 2], [930, 152, 2], [1040, 78, 3],
        [1140, 206, 2], [1220, 54, 2], [1310, 148, 3], [1390, 96, 2], [86, 260, 2], [1345, 255, 2],
      ];

  return (
    <svg
      viewBox="0 0 1440 360"
      preserveAspectRatio="xMidYMin slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-[360px] w-full select-none"
    >
      <style>{`
        .dsk-tw{animation:dsktw 2.4s steps(1,end) infinite}
        @keyframes dsktw{0%{opacity:.78}50%{opacity:.18}}
        @media (prefers-reduced-motion: reduce){.dsk-tw{animation:none!important}}
      `}</style>
      {stars.map(([x, y, s], i) => (
        <rect
          key={i}
          className="dsk-tw"
          style={{ animationDelay: `${(i * 0.27) % 2.4}s` }}
          x={x}
          y={y}
          width={s}
          height={s}
          fill={theme.starsMode === 'dawn' ? '#fff3e0' : '#f0e2ff'}
          opacity={theme.starsMode === 'dawn' ? 0.32 : 0.65}
        />
      ))}
      {theme.starsMode !== 'dawn' && (
        <>
          <rect className="dsk-tw" style={{ animationDelay: '0.2s' }} x="190" y="294" width="5" height="5" fill="#ff2d8f" opacity="0.45" />
          <rect className="dsk-tw" style={{ animationDelay: '0.8s' }} x="1245" y="282" width="5" height="5" fill="#3ccfcf" opacity="0.45" />
          <rect className="dsk-tw" style={{ animationDelay: '1.4s' }} x="1115" y="318" width="4" height="4" fill="#ffc857" opacity="0.4" />
        </>
      )}
      {theme.hasComet &&
        Array.from({ length: 9 }).map((_, i) => (
          <rect
            key={`comet-${i}`}
            x={210 + i * 7}
            y={128 - i * 3}
            width={i === 0 ? 4 : i < 3 ? 3 : 2}
            height={i === 0 ? 4 : i < 3 ? 3 : 2}
            fill={i < 2 ? '#fff' : '#e0c8ff'}
            opacity={Math.max(0.08, 0.9 - i * 0.1)}
          />
        ))}
    </svg>
  );
}

export default function BridgeHeroScene({
  skySlot,
  pairId = 'banana-nasa',
  showFigures = true,
  variant = 'full',
  className = '',
}: BridgeHeroSceneProps) {
  const slot = skySlot ?? getSkySlotByHour();
  const theme = HERO_THEMES[slot];
  const pair = useMemo(() => HERO_PAIRS.find((p) => p.id === pairId) ?? HERO_PAIRS[0], [pairId]);
  const isDesktopBand = variant === 'desktop_band';

  const stayPath = useMemo(() => {
    const segs: string[] = [];
    for (let x = 20; x < 380; x += 14) {
      if ((x >= 96 && x <= 108) || (x >= 284 && x <= 296)) continue;
      const y0 = Math.round(cableY(x));
      if (y0 < 470) segs.push(`M${x} ${y0} V470`);
    }
    return segs.join('');
  }, []);

  const cx = theme.celestialType === 'sun_mid' ? 298 : 296;
  const cy = theme.celestialType === 'crescent' ? 384 : theme.celestialType === 'sun_low' ? 424 : 410;
  const moonMaskId = `bridge-moon-mask-${variant}-${slot}`;
  const hillFadeMaskId = `bridge-hill-fade-${variant}-${slot}`;

  return (
    <svg
      viewBox={isDesktopBand ? '0 342 390 220' : '0 0 390 844'}
      preserveAspectRatio={isDesktopBand ? 'xMidYMid meet' : 'xMidYMid slice'}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{ width: '100%', height: '100%' }}
    >
      <style>{`
        .hero-wl{animation:hwl 8s steps(11,end) infinite,hfd 8s linear infinite}
        .hero-wr{animation:hwr 8s steps(11,end) infinite,hfd 8s linear infinite}
        @keyframes hwl{0%{transform:translateX(-140px)}55%,100%{transform:translateX(0px)}}
        @keyframes hwr{0%{transform:translateX(144px)}55%,100%{transform:translateX(0px)}}
        @keyframes hfd{0%{opacity:0}5%{opacity:1}90%{opacity:1}97%,100%{opacity:0}}
        .hero-bob{animation:hbob .8s steps(1,end) infinite}
        @keyframes hbob{0%{transform:translateY(0)}50%{transform:translateY(-4px)}}
        .hero-la{animation:hla .8s steps(1,end) infinite}
        .hero-lb{animation:hlb .8s steps(1,end) infinite}
        @keyframes hla{0%{opacity:1}50%{opacity:0}}
        @keyframes hlb{0%{opacity:0}50%{opacity:1}}
        .hero-sp{transform-origin:195px 440px;animation:hsp 8s steps(6,end) infinite}
        @keyframes hsp{0%,54%{opacity:0;transform:scale(.2)}58%{opacity:1;transform:scale(1)}70%,100%{opacity:0;transform:scale(2)}}
        .hero-pt{animation:hpt 8s steps(6,end) infinite}
        @keyframes hpt{0%,55%{opacity:0;transform:translateY(0)}58%{opacity:1}82%{opacity:1;transform:translateY(-18px)}92%,100%{opacity:0;transform:translateY(-24px)}}
        .hero-tw{animation:htw 2.4s steps(1,end) infinite}
        @keyframes htw{0%{opacity:1}50%{opacity:.18}}
        .hero-sh{animation:hsh 2.4s steps(1,end) infinite}
        @keyframes hsh{0%{transform:translateX(0)}50%{transform:translateX(8px)}}
        @media (prefers-reduced-motion: reduce){
          .hero-wl,.hero-wr,.hero-bob,.hero-la,.hero-lb,.hero-sp,.hero-pt,.hero-tw,.hero-sh{animation:none!important}
          .hero-wl,.hero-wr{transform:translateX(0px)!important;opacity:1!important}
          .hero-sp{opacity:1!important;transform:scale(1)!important}
          .hero-pt{opacity:1!important;transform:translateY(-14px)!important}
        }
      `}</style>
      <defs>
        {!isDesktopBand && (
          <>
            <linearGradient id={`bridge-bg-${slot}`} x1="0" y1="0" x2="0" y2="1">
              {theme.bgStops.map(([offset, color]) => (
                <stop key={offset} offset={offset} stopColor={color} />
              ))}
            </linearGradient>
            <pattern id={`bridge-dots-${slot}`} width="16" height="16" patternUnits="userSpaceOnUse">
              <rect x="1" y="1" width="2" height="2" fill="#ffffff" opacity="0.065" />
            </pattern>
          </>
        )}
        {isDesktopBand && (
          <mask id={hillFadeMaskId}>
            <linearGradient id={`hill-grad-${slot}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#000" />
              <stop offset="14%" stopColor="#fff" />
              <stop offset="86%" stopColor="#fff" />
              <stop offset="100%" stopColor="#000" />
            </linearGradient>
            <rect x="0" y="342" width="390" height="220" fill={`url(#hill-grad-${slot})`} />
          </mask>
        )}
        {theme.celestialType === 'crescent' && (
          <mask id={moonMaskId}>
            <rect x={cx - 35} y={cy - 35} width="70" height="70" fill="#fff" />
            <circle cx={cx - 10} cy={cy - 6} r="23" fill="#000" />
          </mask>
        )}
      </defs>

      {!isDesktopBand && (
        <>
          <rect width="390" height="844" fill={`url(#bridge-bg-${slot})`} />
          <rect width="390" height="844" fill={`url(#bridge-dots-${slot})`} />

          {theme.starsMode === 'dawn' ? (
            [[32,82],[112,46],[268,70],[356,118],[24,210],[364,240]].map(([x,y], i) => (
              <rect key={i} className="hero-tw" style={{ animationDelay: `${i*0.4}s` }} x={x} y={y} width="2" height="2" fill="#fff3e0" opacity="0.35" />
            ))
          ) : (
            <>
              {[[22,110,3],[366,236,3],[14,330,3],[374,300,3],[64,72,2],[156,44,2],[248,86,2],[336,62,2],[38,224,2],[344,174,2],[86,314,2],[308,308,2]].map(([x,y,s], i) => (
                <rect key={i} className="hero-tw" style={{ animationDelay: `${(i*0.28)%2.4}s` }} x={x} y={y} width={s} height={s} fill="#f0e2ff" opacity="0.72" />
              ))}
              <rect className="hero-tw" style={{ animationDelay: '0s' }} x="24" y="396" width="6" height="6" fill="#ff2d8f" opacity="0.5" />
              <rect className="hero-tw" style={{ animationDelay: '0.6s' }} x="368" y="326" width="5" height="5" fill="#3ccfcf" opacity="0.5" />
              <rect className="hero-tw" style={{ animationDelay: '1.2s' }} x="342" y="428" width="4" height="4" fill="#ffc857" opacity="0.45" />
              <rect className="hero-tw" style={{ animationDelay: '1.8s' }} x="58" y="430" width="4" height="4" fill="#9be15d" opacity="0.4" />
            </>
          )}

          {theme.hasComet && Array.from({ length: 9 }).map((_, i) => (
            <rect key={i} x={68 + i * 6} y={136 - i * 3} width={i === 0 ? 4 : i < 3 ? 3 : 2} height={i === 0 ? 4 : i < 3 ? 3 : 2} fill={i < 2 ? '#fff' : '#e0c8ff'} opacity={Math.max(0.08, 0.92 - i * 0.1)} />
          ))}
        </>
      )}

      <circle cx={cx} cy={cy} r={theme.celestialType === 'sun_low' ? 66 : 58} fill={theme.haloColor} opacity="0.1" />
      <circle cx={cx} cy={cy} r={theme.celestialType === 'sun_low' ? 46 : 40} fill={theme.haloColor} opacity="0.16" />
      <circle
        cx={cx}
        cy={cy}
        r={theme.celestialType === 'crescent' ? 26 : theme.celestialType === 'sun_low' ? 32 : 28}
        fill={theme.celestialColor}
        opacity="0.96"
        mask={theme.celestialType === 'crescent' ? `url(#${moonMaskId})` : undefined}
      />

      {[[-24,488,48,0.28],[-18,496,36,0.22],[-22,505,44,0.16],[-14,515,28,0.11],[-10,526,20,0.07]].map(([dx,y,w,op], i) => (
        <rect key={i} x={cx + dx} y={y} width={w} height="3" fill={theme.waterGlint} opacity={op} />
      ))}

      <g opacity="0.8">
        <rect x="18" y="408" width="66" height="6" fill={theme.cloudFill} />
        <rect x="30" y="400" width="38" height="8" fill={theme.cloudFill} />
        <rect x="36" y="400" width="18" height="2" fill={theme.cloudHi} />
        <rect x="234" y="378" width="54" height="5" fill={theme.cloudFill} />
        <rect x="248" y="372" width="24" height="6" fill={theme.cloudFill} />
        <rect x="322" y="402" width="68" height="7" fill={theme.cloudFill} />
        <rect x="342" y="395" width="36" height="7" fill={theme.cloudFill} />
      </g>

      <g mask={isDesktopBand ? `url(#${hillFadeMaskId})` : undefined}>
        <path fill={theme.hillFar} d="M0 444 H28 V438 H66 V432 H98 V436 H128 V444 H164 V448 H212 V444 H246 V436 H286 V430 H328 V436 H362 V442 H390 V474 H0 Z" />
        <path fill={theme.hillNear} d="M0 456 H38 V452 H72 V458 H110 V464 H270 V458 H318 V450 H364 V454 H390 V474 H0 Z" />
      </g>

      <path fill="none" stroke={theme.cableColor} strokeWidth="2" d="M0 452 Q52 434 102 390 Q195 478 290 390 Q340 434 390 452" />
      <path stroke={theme.stayColor} strokeWidth="2" d={stayPath} />
      {theme.hasArches && (
        <path fill="none" stroke={theme.towerFill} strokeWidth="4" d="M0 492 Q50 474 100 494 M104 494 Q195 472 288 494 M292 494 Q340 474 390 492" />
      )}
      <g fill={theme.towerFill} stroke={theme.towerStroke} strokeWidth="2">
        <rect x="97" y="388" width="10" height="94" />
        <rect x="285" y="388" width="10" height="94" />
      </g>
      <rect x="99" y="383" width="6" height="5" fill={theme.beaconColor} opacity="0.95" />
      <rect x="287" y="383" width="6" height="5" fill={theme.beaconColor} opacity="0.95" />
      <rect x="96" y="380" width="12" height="10" fill={theme.beaconColor} opacity="0.22" />
      <rect x="284" y="380" width="12" height="10" fill={theme.beaconColor} opacity="0.22" />

      {theme.hasCableBeacons && [48, 76, 138, 168, 222, 252, 316, 344].map((bx) => (
        <rect key={bx} x={bx - 2} y={Math.round(cableY(bx)) - 3} width="4" height="4" fill="#ff2d8f" opacity="0.88" />
      ))}

      <rect x="0" y="470" width="390" height="10" fill={theme.deckFill} />
      <rect x="0" y="470" width="390" height="3" fill={theme.deckTop} />

      {theme.hasLanterns && [18, 50, 82, 114, 146, 178, 210, 242, 274, 306, 338, 370].filter((x) => !(x >= 94 && x <= 110) && !(x >= 282 && x <= 298)).map((lx) => (
        <g key={lx}>
          <rect x={lx} y="464" width="2" height="6" fill={theme.towerStroke} />
          <rect x={lx - 1} y="461" width="4" height="3" fill="#ffe69e" />
          <rect x={lx} y="492" width="2" height="3" fill="#ffe69e" opacity="0.34" />
        </g>
      ))}

      <rect x="189" y="434" width="12" height="12" fill="#ff2d8f" />
      <rect x="189" y="496" width="12" height="12" fill="#ff2d8f" opacity="0.3" />
      <rect x="189" y="520" width="12" height="6" fill="#ff2d8f" opacity="0.16" />
      <rect x="189" y="540" width="12" height="3" fill="#ff2d8f" opacity="0.08" />

      <g className="hero-sh" fill={theme.stayColor}>
        <rect x="20" y="500" width="48" height="3" opacity="0.5" />
        <rect x="290" y="506" width="64" height="3" opacity="0.5" />
        <rect x="110" y="524" width="40" height="3" opacity="0.4" />
        <rect x="240" y="534" width="56" height="3" opacity="0.35" />
        <rect x="40" y="552" width="64" height="3" opacity="0.25" />
      </g>
      <g fill={theme.towerFill} opacity="0.62">
        <rect x="97" y="482" width="10" height="38" />
        <rect x="285" y="482" width="10" height="38" />
      </g>

      {showFigures && (
        <>
          <g transform="translate(0 422)">
            <g className="hero-wl"><g transform="translate(144 0)"><g className="hero-bob"><Sprite id={pair.leftSprite} /></g></g></g>
            <g className="hero-wr"><g transform="translate(198 0)"><g className="hero-bob"><Sprite id={pair.rightSprite} /></g></g></g>
          </g>
          <g className="hero-sp">
            <g fill="#fff0c0"><rect x="193" y="424" width="4" height="4" /><rect x="193" y="452" width="4" height="4" /><rect x="175" y="438" width="4" height="4" /><rect x="211" y="438" width="4" height="4" /></g>
            <g fill="#ff2d8f"><rect x="185" y="428" width="4" height="4" /><rect x="201" y="428" width="4" height="4" /><rect x="185" y="448" width="4" height="4" /><rect x="201" y="448" width="4" height="4" /></g>
          </g>
          <text className="hero-pt" x="195" y="402" textAnchor="middle" fontFamily="Space Mono, ui-monospace, monospace" fontWeight="700" fontSize="16" fill="#3df0b0">
            +{pair.highScore}
          </text>
        </>
      )}
    </svg>
  );
}
