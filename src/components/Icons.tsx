import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;
const base = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

export const IconSearch = (p: P) => <svg {...base} {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>;
export const IconX = (p: P) => <svg {...base} {...p}><path d="M18 6 6 18M6 6l12 12" /></svg>;
export const IconPlus = (p: P) => <svg {...base} {...p}><path d="M12 5v14M5 12h14" /></svg>;
export const IconMinus = (p: P) => <svg {...base} {...p}><path d="M5 12h14" /></svg>;
export const IconFit = (p: P) => <svg {...base} {...p}><path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4" /></svg>;
export const IconSun = (p: P) => <svg {...base} {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
export const IconMoon = (p: P) => <svg {...base} {...p}><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" /></svg>;
export const IconStar = (p: P) => <svg {...base} {...p} fill="currentColor" stroke="none"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" /></svg>;
export const IconShare = (p: P) => <svg {...base} {...p}><path d="M12 15V3M8 7l4-4 4 4" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>;
export const IconTree = (p: P) => <svg {...base} {...p}><circle cx="12" cy="12" r="2.5" /><circle cx="12" cy="12" r="6.5" strokeDasharray="2 3" /><circle cx="12" cy="12" r="10" /></svg>;
export const IconList = (p: P) => <svg {...base} {...p}><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" /></svg>;
export const IconHome = (p: P) => <svg {...base} {...p}><path d="M3 11 12 4l9 7" /><path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9" /></svg>;
export const IconChevron = (p: P) => <svg {...base} {...p}><path d="m9 6 6 6-6 6" /></svg>;
export const IconArrow = (p: P) => <svg {...base} {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
export const IconDownload = (p: P) => <svg {...base} {...p}><path d="M12 4v12M7 11l5 5 5-5M5 20h14" /></svg>;
export const IconTarget = (p: P) => <svg {...base} {...p}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /></svg>;

/** The site mark: a root with five branches, in the five branch colours. */
export function LogoMark(p: P) {
  const arcs = [
    { c: 'var(--b0)', a0: 30, a1: 62 },
    { c: 'var(--b1)', a0: 72, a1: 118 },
    { c: 'var(--b2)', a0: 128, a1: 190 },
    { c: 'var(--b3)', a0: 200, a1: 268 },
    { c: 'var(--b4)', a0: 278, a1: 330 },
  ];
  const pt = (r: number, a: number) => [16 + r * Math.sin((a * Math.PI) / 180), 16 - r * Math.cos((a * Math.PI) / 180)];
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" {...p}>
      {arcs.map(({ c, a0, a1 }) => {
        const [x0, y0] = pt(13, a0);
        const [x1, y1] = pt(13, a1);
        return <path key={c} d={`M${x0} ${y0} A13 13 0 0 1 ${x1} ${y1}`} stroke={c} strokeWidth="3.2" fill="none" strokeLinecap="round" />;
      })}
      <circle cx="16" cy="16" r="6.2" fill="var(--trunk)" />
      <circle cx="16" cy="16" r="6.2" fill="none" stroke="var(--gold)" strokeWidth="1.4" />
    </svg>
  );
}
export const IconPhone = (p: P) => <svg {...base} {...p}><path d="M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4Z" /></svg>;
export const IconFacebook = (p: P) => <svg {...base} {...p} fill="currentColor" stroke="none"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4a21 21 0 0 0-2.3-.1c-2.3 0-3.8 1.4-3.8 3.9v2.3H7.9v3h2.6V21h3Z" /></svg>;
export const IconInstagram = (p: P) => <svg {...base} {...p}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".9" fill="currentColor" stroke="none" /></svg>;
