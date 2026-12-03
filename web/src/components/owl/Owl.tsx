import { owlGeometry, owlView } from '@/components/owl/owlTokens';

const { eyeLeft, eyeRight, irisRadius, socketRadius } = owlGeometry;

const discPath =
  'M200 150 C175 120 120 110 92 150 C62 195 78 265 130 300 C160 320 185 322 200 306 C215 322 240 320 270 300 C322 265 338 195 308 150 C280 110 225 120 200 150 Z';

const barArcs = [
  'M78 235 Q92 252 112 258',
  'M84 262 Q100 280 124 284',
  'M96 150 Q108 142 124 146',
  'M70 205 Q80 215 94 216',
];

const tuftPath =
  'M128 132 C110 112 90 88 74 52 C66 36 62 24 60 14 C74 24 88 30 100 34 C98 46 108 56 116 64 C112 74 122 84 132 94 Z';

const lidPath = 'M-62 -220 L62 -220 L62 64 Q47 72 32 63 Q16 72 0 60 Q-16 66 -32 54 Q-47 58 -62 46 Z';

function Eye({ x, y, side }: { x: number; y: number; side: 'left' | 'right' }) {
  return (
    <g>
      <circle cx={x} cy={y} r={socketRadius} style={{ fill: 'var(--color-owl-lid)' }} />
      <circle cx={x} cy={y} r={socketRadius + 26} fill="url(#owl-halo-gradient)" />
      <circle cx={x} cy={y} r={irisRadius} fill="url(#owl-iris-gradient)" />
      <circle cx={x} cy={y} r={26} data-part={`pupil-${side}`} style={{ fill: 'var(--color-owl-pupil)' }} />
      <circle cx={x - 13} cy={y - 15} r={5} style={{ fill: 'var(--color-owl-catch)', opacity: 0.85 }} />
    </g>
  );
}

function Lid({ x, y, side }: { x: number; y: number; side: 'left' | 'right' }) {
  const mirror = side === 'right' ? ' scale(-1 1)' : '';
  return (
    <g clipPath={`url(#owl-eye-clip-${side})`}>
      <g transform={`translate(${x} ${y})${mirror}`}>
        <g data-part={`lid-${side}`}>
          <path d={lidPath} style={{ fill: 'var(--color-owl-lid)', stroke: 'var(--color-owl-disc-rim)', strokeWidth: 1.5 }} />
        </g>
      </g>
    </g>
  );
}

function Membrane({ x, y, side }: { x: number; y: number; side: 'left' | 'right' }) {
  const angle = side === 'left' ? 145 : 35;
  return (
    <g clipPath={`url(#owl-eye-clip-${side})`}>
      <g transform={`translate(${x} ${y}) rotate(${angle})`}>
        <g data-part={`membrane-${side}`} style={{ opacity: 0 }}>
          <rect x={-22} y={-90} width={44} height={180} fill="url(#owl-membrane-gradient)" />
        </g>
      </g>
    </g>
  );
}

function Bars() {
  return (
    <g fill="none" strokeLinecap="round" strokeWidth={1.6} style={{ stroke: 'var(--color-owl-disc-rim)', opacity: 0.6 }}>
      {barArcs.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
  );
}

export function Owl() {
  return (
    <svg
      viewBox={`0 0 ${owlView.width} ${owlView.height}`}
      className="size-full overflow-visible"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="owl-disc-gradient" cx="50%" cy="45%" r="60%">
          <stop offset="0" style={{ stopColor: 'var(--color-disc-grey)' }} />
          <stop offset="1" style={{ stopColor: 'var(--color-owl-disc-rim)' }} />
        </radialGradient>
        <radialGradient id="owl-iris-gradient" cx="50%" cy="50%" r="50%">
          <stop offset="0" style={{ stopColor: 'var(--color-owl-yellow)' }} />
          <stop offset="0.65" style={{ stopColor: 'var(--color-owl-yellow)' }} />
          <stop offset="1" style={{ stopColor: 'var(--color-owl-iris-deep)' }} />
        </radialGradient>
        <radialGradient id="owl-halo-gradient" cx="50%" cy="50%" r="50%">
          <stop offset="0.5" style={{ stopColor: 'var(--color-owl-yellow)', stopOpacity: 0.16 }} />
          <stop offset="1" style={{ stopColor: 'var(--color-owl-yellow)', stopOpacity: 0 }} />
        </radialGradient>
        <linearGradient id="owl-membrane-gradient" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--color-owl-membrane)', stopOpacity: 0 }} />
          <stop offset="0.5" style={{ stopColor: 'var(--color-owl-membrane)', stopOpacity: 0.65 }} />
          <stop offset="1" style={{ stopColor: 'var(--color-owl-membrane)', stopOpacity: 0 }} />
        </linearGradient>
        <clipPath id="owl-eye-clip-left">
          <circle cx={eyeLeft.x} cy={eyeLeft.y} r={socketRadius} />
        </clipPath>
        <clipPath id="owl-eye-clip-right">
          <circle cx={eyeRight.x} cy={eyeRight.y} r={socketRadius} />
        </clipPath>
      </defs>

      <g data-part="disc" style={{ opacity: 0.18 }}>
        <path d={discPath} fill="url(#owl-disc-gradient)" style={{ stroke: 'var(--color-owl-disc-rim)', strokeWidth: 3 }} />
        <Bars />
        <g transform={`translate(${owlView.width} 0) scale(-1 1)`}>
          <Bars />
        </g>
      </g>

      <g data-part="tuft-left">
        <path d={tuftPath} style={{ fill: 'var(--color-owl-tuft)' }} />
      </g>
      <g transform={`translate(${owlView.width} 0) scale(-1 1)`}>
        <g data-part="tuft-right">
          <path d={tuftPath} style={{ fill: 'var(--color-owl-tuft)' }} />
        </g>
      </g>

      <g data-part="eye-layer">
        <Eye x={eyeLeft.x} y={eyeLeft.y} side="left" />
        <Eye x={eyeRight.x} y={eyeRight.y} side="right" />
        <Lid x={eyeLeft.x} y={eyeLeft.y} side="left" />
        <Lid x={eyeRight.x} y={eyeRight.y} side="right" />
        <Membrane x={eyeLeft.x} y={eyeLeft.y} side="left" />
        <Membrane x={eyeRight.x} y={eyeRight.y} side="right" />
      </g>

      <path
        d="M191 236 Q200 230 209 236 Q208 258 200 278 Q194 262 191 236 Z"
        style={{ fill: 'var(--color-owl-beak)' }}
      />
    </svg>
  );
}
