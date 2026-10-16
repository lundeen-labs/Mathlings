/**
 * The ten jungle companions, copied from Tyler's BrainBuddies spec: the subject and personality
 * columns of the animal tables, the voice profile, the character description, and the "Core
 * Animation Theme" as each animal's signature movement.
 */

import type { AnimalId } from "./types";

export interface AnimalInfo {
  id: AnimalId;
  name: string;
  species: string;
  fullName: string;
  /** Spec subject and character description. */
  role: string;
  personality: string;
  voice: string;
  /** Spec "Core Animation Theme": the way this animal moves. */
  signature: string;
}

export const ANIMALS: Record<AnimalId, AnimalInfo> = {
  newton: {
    id: "newton",
    name: "Newton",
    species: "Elephant",
    fullName: "Newton the Elephant",
    role: "Math: patient math mentor wearing a graduation cap",
    personality: "Patient teacher",
    voice: "Deep, calm, methodical tone",
    signature: "Slow, thoughtful movements, trunk gestures",
  },
  beaker: {
    id: "beaker",
    name: "Beaker",
    species: "Monkey",
    fullName: "Beaker the Monkey",
    role: "Science: energetic scientist with goggles and lab coat",
    personality: "Energetic explorer",
    voice: "High-pitched, excited, rapid speech",
    signature: "Bouncing, swinging, discovery gestures",
  },
  rhythm: {
    id: "rhythm",
    name: "Rhythm",
    species: "Frog",
    fullName: "Rhythm the Frog",
    role: "Music and cross-curricular: cheerful pond musician creating jungle beats",
    personality: "Rhythmic guide",
    voice: "Cheerful, rhythmic, musical quality",
    signature: "Hopping, dancing, musical movements",
  },
  atlas: {
    id: "atlas",
    name: "Atlas",
    species: "Gorilla",
    fullName: "Atlas the Gorilla",
    role: "Physical learning: gentle giant demonstrating strength activities",
    personality: "Gentle giant",
    voice: "Deep, supportive, protective tone",
    signature: "Powerful but careful movements",
  },
  pixel: {
    id: "pixel",
    name: "Pixel",
    species: "Chameleon",
    fullName: "Pixel the Chameleon",
    role: "Problem solving: adaptive puzzle master changing colors with environment",
    personality: "Adaptive helper",
    voice: "Clever, adaptable, helpful tone",
    signature: "Color-changing, shape-shifting",
  },
  palette: {
    id: "palette",
    name: "Palette",
    species: "Toucan",
    fullName: "Palette the Toucan",
    role: "Art: colorful artist with paint-splattered beak",
    personality: "Artistic inspiration",
    voice: "Musical, varied pitch, artistic flair",
    signature: "Fluid, graceful motions, paint flourishes",
  },
  zen: {
    id: "zen",
    name: "Zen",
    species: "Sloth",
    fullName: "Zen the Sloth",
    role: "Mindfulness and focus: calm meditation guide moving slowly through trees",
    personality: "Calm presence",
    voice: "Soft, soothing, zen-like tone",
    signature: "Slow, meditative movements",
  },
  echo: {
    id: "echo",
    name: "Echo",
    species: "Parrot",
    fullName: "Echo the Parrot",
    role: "Language: social communicator flying between tree levels",
    personality: "Social communicator",
    voice: "Talkative, social, encouraging",
    signature: "Wing gestures, mimicking actions",
  },
  sage: {
    id: "sage",
    name: "Sage",
    species: "Jaguar",
    fullName: "Sage the Jaguar",
    role: "Reading: mysterious storyteller with reading glasses",
    personality: "Mysterious storyteller",
    voice: "Whispered, dramatic storytelling tone",
    signature: "Prowling, dramatic poses, book interactions",
  },
  journey: {
    id: "journey",
    name: "Journey",
    species: "Butterfly",
    fullName: "Journey the Butterfly",
    role: "Growth and transformation: inspirational guide floating through jungle transformations",
    personality: "Inspirational guide",
    voice: "Light, inspiring, transformative tone",
    signature: "Floating, transformative motions",
  },
};

export const ANIMAL_IDS = Object.keys(ANIMALS) as AnimalId[];
