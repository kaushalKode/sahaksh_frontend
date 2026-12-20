// Shared functional icons retain their familiar meaning; these original sport
// marks add the angular motion and energy of an illustrated training arc.
export * from "lucide-react";
import { createLucideIcon } from "lucide-react";

export const Dumbbell = createLucideIcon("LeagueDumbbell", [
  ["path", { d: "M7 8 4 11l9 9 3-3M11 4 8 7l9 9 3-3", key: "plates" }],
  ["path", { d: "m5.5 9.5-2-2 2-2 2 2M16.5 16.5l2 2 2-2-2-2M10.5 10.5l3 3", key: "bar" }],
  ["path", { d: "M3 3v2M3 3h2M19 21h2v-2", key: "motion" }],
]);

export const Trophy = createLucideIcon("LeagueTrophy", [
  ["path", { d: "M7 4h10v4c0 4-2 6-5 6S7 12 7 8V4ZM7 6H4v2c0 2 1.5 3 3.5 3M17 6h3v2c0 2-1.5 3-3.5 3M12 14v4M8 21h8M9 18h6", key: "cup" }],
  ["path", { d: "m11 7 1-1 1 1-1 1-1-1ZM2 3l2 1M22 3l-2 1", key: "energy" }],
]);

export const Flame = createLucideIcon("LeagueFlame", [
  ["path", { d: "M12 21c4.2 0 6.5-2.7 6.5-6.3 0-2.9-1.8-5.1-3.4-6.6.1 2-1 3-1.9 3.3C13.6 7.8 11.9 5 9.5 3c.2 3.2-1 5.3-2.7 7.3-1 1.2-1.5 2.8-1.5 4.4C5.3 18.3 7.8 21 12 21Z", key: "flame" }],
  ["path", { d: "M12 21c-1.7 0-2.8-1.2-2.8-2.7 0-1.3.9-2.4 2.2-3.8.3 1.2 1 1.7 1.7 2.2.8.6 1.2 1.1 1.2 1.9 0 1.4-.9 2.4-2.3 2.4ZM3 7l1 1M21 6l-1 2", key: "spark" }],
]);

export const Target = createLucideIcon("LeagueTarget", [
  ["circle", { cx: "11", cy: "13", r: "8", key: "outer" }],
  ["circle", { cx: "11", cy: "13", r: "4", key: "inner" }],
  ["path", { d: "m11 13 8-8M16 5l3-3v3h3l-3 3M3 3l2 1", key: "arrow" }],
]);

export const Medal = createLucideIcon("LeagueMedal", [
  ["path", { d: "m6 3 3 7M18 3l-3 7M9 3h6M8 3H5l2 6M16 3h3l-2 6", key: "ribbon" }],
  ["circle", { cx: "12", cy: "15", r: "6", key: "medal" }],
  ["path", { d: "m12 11 1.1 2.4 2.6.3-1.9 1.8.5 2.5-2.3-1.2-2.3 1.2.5-2.5-1.9-1.8 2.6-.3L12 11Z", key: "star" }],
]);
