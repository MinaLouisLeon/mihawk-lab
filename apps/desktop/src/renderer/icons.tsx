import type { ReactNode } from "react";
import type { ProgramIcon } from "../shared/hub";

const Icon = ({ size, children }: { size: number; children: ReactNode }) => (
  <svg width={size} height={size} viewBox="-50 -50 100 100" aria-hidden>
    {children}
  </svg>
);
const Line = ({ d, width = 8 }: { d: string; width?: number }) => (
  <path d={d} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
);

export const Play = () => (
  <Icon size={20}>
    <path d="M-24 -32 L34 0 L-24 32 Z" fill="currentColor" />
  </Icon>
);
export const Square = () => (
  <Icon size={18}>
    <rect x="-36" y="-36" width="72" height="72" fill="currentColor" />
  </Icon>
);
export const Gear = () => (
  <Icon size={30}>
    <circle r="22" fill="none" stroke="currentColor" strokeWidth="12" />
    <circle r="34" fill="none" stroke="currentColor" strokeWidth="10" strokeDasharray="12 14.7" />
  </Icon>
);
export const Usb = () => (
  <Icon size={38}>
    <Line d="M0 36 V-26 M-12 -20 L0 -36 L12 -20 M0 14 L-22 -2 V-14 M0 2 L22 -12 V-20" />
  </Icon>
);
export const Bluetooth = () => (
  <Icon size={38}>
    <Line d="M-20 -20 L20 20 L0 38 V-38 L20 -20 L-20 20" />
  </Icon>
);
export const Wifi = () => (
  <Icon size={38}>
    <Line d="M-34 -8 A48 48 0 0 1 34 -8 M-20 10 A28 28 0 0 1 20 10" width={9} />
    <circle cy="28" r="8" fill="currentColor" />
  </Icon>
);
export const Smile = () => (
  <Icon size={54}>
    <circle r="34" fill="none" stroke="currentColor" strokeWidth="8" />
    <circle cx="-13" cy="-9" r="6" fill="currentColor" />
    <circle cx="13" cy="-9" r="6" fill="currentColor" />
    <Line d="M-16 12 Q0 28 16 12" />
  </Icon>
);

export const Phone = () => (
  <Icon size={54}>
    <rect x="-24" y="-42" width="48" height="84" rx="10" fill="none" stroke="currentColor" strokeWidth="8" />
    <circle cy="28" r="5" fill="currentColor" />
  </Icon>
);

/** The hub's own program pictures. */
const programs = import.meta.glob<string>("../../../../firmware/art/programs/*.svg", { eager: true, query: "?url", import: "default" });
export const programPicture = (icon: ProgramIcon): string => programs[`../../../../firmware/art/programs/${icon}.svg`]!;
