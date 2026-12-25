import { Rubik } from "next/font/google";

/**
 * One family for both scripts. Rubik's softened corners match the round ends of the yarn on the
 * cup, and its Arabic and Latin were drawn together. Headlines that need to be loud are stitched
 * (components/ui/Stitch.tsx), not set in a second typeface.
 */
export const rubik = Rubik({ subsets: ["arabic", "latin"], variable: "--font-rubik", display: "swap" });
export const fontVars = rubik.variable;
