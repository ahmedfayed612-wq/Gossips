import { Alexandria, Instrument_Serif, Manrope, Unbounded } from "next/font/google";

/**
 * Display: Unbounded, a wide geometric face, stands in for Gossips' own wordmark font
 * (TODO(gossips): swap the licensed font into --font-display in app/globals.css).
 */
export const unbounded = Unbounded({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-unbounded", display: "swap" });
export const instrumentSerif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument-serif", display: "swap" });
export const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-manrope", display: "swap" });
export const alexandria = Alexandria({ subsets: ["arabic", "latin"], weight: ["300", "400", "500", "600"], variable: "--font-alexandria", display: "swap" });

export const fontVars = [unbounded.variable, instrumentSerif.variable, manrope.variable, alexandria.variable].join(" ");
