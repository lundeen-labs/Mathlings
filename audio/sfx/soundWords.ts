/**
 * Sound words for the three jungle companions who guide no place, so story/lands.ts gives them none (critique M4):
 * Newton (the Jungle's host and the hint guide), Echo and Journey. Every other guide's sound word is its place's
 * `guide.sound` in story/lands.ts. scripts/sfx/make-stings.ts reads both. Their land is the Jungle.
 */
export const EXTRA_SOUND_WORDS: Readonly<Record<"newton" | "echo" | "journey", string>> = {
  newton: "Hroo-hroo!", // a patient elephant's soft, low trumpet, twice
  echo: "Awk, awk!", // a parrot's friendly call, said twice as a parrot repeats
  journey: "Flutter-by!", // a butterfly floating up
};
