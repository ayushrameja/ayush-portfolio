const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

/** 4 → "Four", so a title keeps up with the content it counts. */
export const countWord = (n: number) => WORDS[n] ?? String(n);
