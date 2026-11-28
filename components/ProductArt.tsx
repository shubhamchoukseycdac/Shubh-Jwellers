import type { Karat } from "@/lib/types";

/**
 * Illustrated placeholder for products without a photo.
 * Vector art, so it is crisp at any size and loads instantly.
 */
const GOLD: Record<Karat, [string, string, string]> = {
  24: ["#FFE08A", "#E3AC1F", "#A6740B"],
  22: ["#F6D77E", "#D4A02C", "#9A6C14"],
  20: ["#F0D28E", "#C99A45", "#8F6420"],
  18: ["#F3D2AE", "#CB9A6E", "#94653F"],
};

type P = [number, number];
const bez = (a: P, b: P, c: P, d: P, t: number): P => {
  const u = 1 - t;
  return [
    u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
  ];
};
const angle = (p: P, q: P) => (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;

export default function ProductArt({
  type,
  karat,
  id,
  className = "",
}: {
  type: string;
  karat: Karat;
  id: string;
  className?: string;
}) {
  const [hi, mid, lo] = GOLD[karat];
  // SVG ids must be plain characters: a slug with spaces or brackets would break the gradients
  const safe = id.replace(/[^a-zA-Z0-9_-]/g, "-");
  const g = `g-${safe}`;
  const gr = `gr-${safe}`;
  const gem = "#7A1630";

  const gold = `url(#${g})`;
  const defs = (
    <defs>
      <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={hi} />
        <stop offset="0.5" stopColor={mid} />
        <stop offset="1" stopColor={lo} />
      </linearGradient>
      <radialGradient id={gr} cx="50%" cy="38%" r="75%">
        <stop offset="0" stopColor="#FFFDF8" />
        <stop offset="1" stopColor="#F1E4D2" />
      </radialGradient>
    </defs>
  );

  // Chain/necklace curve
  const A: P = [70, 70], B: P = [95, 270], C: P = [305, 270], D: P = [330, 70];
  const chainPts = Array.from({ length: 31 }, (_, i) => bez(A, B, C, D, i / 30));
  const mid2 = bez(A, B, C, D, 0.5);

  const links = (pts: P[], rx = 9, ry = 5) =>
    pts.slice(0, -1).map((p, i) => (
      <ellipse
        key={i}
        cx={p[0]}
        cy={p[1]}
        rx={rx}
        ry={ry}
        transform={`rotate(${angle(p, pts[i + 1])} ${p[0]} ${p[1]})`}
        fill="none"
        stroke={gold}
        strokeWidth="3.4"
      />
    ));

  // Admin can create any type ("mangalsutra", "anklets"...): map unknown slugs to the closest drawing.
  const KNOWN = ["necklaces", "earrings", "rings", "men-rings", "bangles", "chains", "bracelets", "pendants"];
  const kind = KNOWN.includes(type) ? type
    : /ring/.test(type) ? "rings"
    : /ear|jhum|stud|tops|tika/.test(type) ? "earrings"
    : /bang|kada|cuff/.test(type) ? "bangles"
    : /chain|mangal|anklet/.test(type) ? "chains"
    : /neck|choker|haar|set/.test(type) ? "necklaces"
    : /brace/.test(type) ? "bracelets"
    : "pendants";

  let art: React.ReactNode;
  switch (kind) {
    case "necklaces":
      art = (
        <>
          <path d={`M${A} C${B} ${C} ${D}`} fill="none" stroke={gold} strokeWidth="5" />
          <path d={`M${A[0] + 14},${A[1]} C${B[0] + 20},${B[1] - 26} ${C[0] - 20},${C[1] - 26} ${D[0] - 14},${D[1]}`}
            fill="none" stroke={gold} strokeWidth="3" strokeDasharray="1 9" strokeLinecap="round" />
          {chainPts.filter((_, i) => i % 3 === 0 && i > 3 && i < 27).map((p, i) => (
            <circle key={i} cx={p[0]} cy={p[1] + 16} r="5.5" fill={gold} />
          ))}
          <path d={`M${mid2[0]},${mid2[1] + 6} l-34,40 q34,54 68,0 z`} fill={gold} />
          <path d={`M${mid2[0]},${mid2[1] + 22} l-18,22 q18,30 36,0 z`} fill={gem} opacity=".9" />
          <circle cx={mid2[0]} cy={mid2[1] + 66} r="6" fill={gold} />
        </>
      );
      break;
    case "earrings":
      art = (
        <>
          {[135, 265].map((x) => (
            <g key={x}>
              <circle cx={x} cy="82" r="9" fill="none" stroke={gold} strokeWidth="4" />
              <circle cx={x} cy="112" r="14" fill={gold} />
              <path d={`M${x - 52},232 Q${x - 52},138 ${x},138 Q${x + 52},138 ${x + 52},232 Z`} fill={gold} />
              <path d={`M${x - 34},222 Q${x - 34},160 ${x},160 Q${x + 34},160 ${x + 34},222`} fill="none" stroke={lo} strokeOpacity=".35" strokeWidth="3" />
              <circle cx={x} cy="190" r="9" fill={gem} />
              <path d={`M${x - 52},232 h104`} stroke={lo} strokeWidth="4" />
              {[-42, -21, 0, 21, 42].map((dx) => (
                <g key={dx}>
                  <line x1={x + dx} y1="236" x2={x + dx} y2={258 + (Math.abs(dx) < 1 ? 10 : 0)} stroke={gold} strokeWidth="3" />
                  <circle cx={x + dx} cy={266 + (Math.abs(dx) < 1 ? 10 : 0)} r="7" fill={gold} />
                </g>
              ))}
            </g>
          ))}
        </>
      );
      break;
    case "rings":
    case "men-rings": {
      const signet = type === "men-rings";
      art = (
        <>
          <ellipse cx="200" cy="262" rx="92" ry="86" fill="none" stroke={gold} strokeWidth={signet ? 28 : 18} />
          <ellipse cx="200" cy="262" rx="92" ry="86" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="3" transform="translate(-6 -6)" />
          {signet ? (
            <>
              <rect x="140" y="112" width="120" height="86" rx="14" fill={gold} />
              <rect x="156" y="126" width="88" height="58" rx="8" fill="none" stroke={lo} strokeOpacity=".4" strokeWidth="3" />
              <path d="M200 140 l12 22 -12 8 -12 -8z" fill={lo} fillOpacity=".5" />
            </>
          ) : (
            <>
              <path d="M200 100 l34 34 -34 52 -34 -52z" fill="#fff" stroke={gold} strokeWidth="5" />
              <path d="M166 134 h68 M200 100 l-14 34 14 52 14 -52z" stroke="#CFE3F2" strokeWidth="2.5" fill="none" />
              <path d="M162 130 q38 -44 76 0" fill="none" stroke={gold} strokeWidth="7" />
            </>
          )}
        </>
      );
      break;
    }
    case "bangles":
      art = (
        <>
          {[-34, 34].map((dx, k) => (
            <g key={dx} transform={`translate(${dx} ${k ? 16 : -10})`}>
              <circle cx="200" cy="200" r="104" fill="none" stroke={gold} strokeWidth="26" />
              <circle cx="200" cy="200" r="104" fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="3" transform="translate(-9 -9)" />
              <circle cx="200" cy="200" r="104" fill="none" stroke={lo} strokeOpacity=".45" strokeWidth="3" strokeDasharray="2 12" strokeLinecap="round" />
            </g>
          ))}
        </>
      );
      break;
    case "chains": {
      const pts = Array.from({ length: 36 }, (_, i) => bez([70, 60], [90, 300], [310, 300], [330, 60], i / 35));
      art = <>{links(pts, 10, 6)}<circle cx="200" cy={pts[17][1] + 6} r="0" /></>;
      break;
    }
    case "bracelets": {
      const n = 18;
      art = (
        <>
          {Array.from({ length: n }, (_, i) => {
            const a = (i / n) * Math.PI * 2;
            const x = 200 + Math.cos(a) * 112, y = 200 + Math.sin(a) * 112;
            return (
              <rect key={i} x={x - 22} y={y - 11} width="44" height="22" rx="11"
                transform={`rotate(${(a * 180) / Math.PI + 90} ${x} ${y})`}
                fill="none" stroke={gold} strokeWidth="5" />
            );
          })}
          <rect x="176" y="86" width="48" height="26" rx="6" fill={gold} />
        </>
      );
      break;
    }
    case "pendants":
      art = (
        <>
          <path d="M120 40 L200 120 L280 40" fill="none" stroke={gold} strokeWidth="4" />
          <circle cx="200" cy="124" r="9" fill="none" stroke={gold} strokeWidth="4" />
          <circle cx="200" cy="224" r="84" fill={gold} />
          <circle cx="200" cy="224" r="68" fill="none" stroke={lo} strokeOpacity=".45" strokeWidth="3" />
          <path d="M200 160 L212 212 L264 224 L212 236 L200 288 L188 236 L136 224 L188 212 Z" fill="#FFF3CF" fillOpacity=".85" />
          <circle cx="200" cy="224" r="8" fill={gem} />
        </>
      );
      break;
    default:
      art = <circle cx="200" cy="200" r="90" fill={gold} />;
  }

  return (
    <svg viewBox="0 0 400 400" role="img" aria-label={`${karat}K gold ${type}`} className={className}>
      {defs}
      <rect width="400" height="400" fill={`url(#${gr})`} />
      {[[60, 330, 7], [338, 330, 5], [44, 140, 4], [352, 150, 6]].map(([x, y, s], i) => (
        <path key={i} d={`M${x} ${y - s} L${x + s / 3} ${y - s / 3} L${x + s} ${y} L${x + s / 3} ${y + s / 3} L${x} ${y + s} L${x - s / 3} ${y + s / 3} L${x - s} ${y} L${x - s / 3} ${y - s / 3}Z`} fill={mid} opacity=".5" />
      ))}
      {art}
    </svg>
  );
}
