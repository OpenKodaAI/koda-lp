/** The vocabulary of a Koda (from koda/src/contracts/views/agent.ts). */
export type AgentMood =
  | 'idle'
  | 'thinking'
  | 'working'
  | 'speaking'
  | 'success'
  | 'error'
  | 'waiting' // needs a decision from the user
  | 'sleeping';

/** Plush silhouettes. */
export type MascotShape =
  'circle' | 'square' | 'diamond' | 'cloud' | 'drop' | 'capsule' | 'star' | 'bean';

/** The closed fur palette. Each name maps to tuned colours in design-system/mascots. */
export type MascotHue =
  | 'coral'
  | 'tangerine'
  | 'honey'
  | 'moss'
  | 'mint'
  | 'lagoon'
  | 'sky'
  | 'iris'
  | 'orchid'
  | 'cocoa'
  | 'fog';

/** The one accessory a mascot may wear. */
export type MascotAccessory =
  | 'none'
  | 'cap'
  | 'tophat'
  | 'beanie'
  | 'crown'
  | 'glasses'
  | 'sunglasses'
  | 'monocle'
  | 'earring'
  | 'cigar'
  | 'bowtie'
  | 'scarf'
  | 'headphones'
  | 'tuft'
  | 'moustache';

/** Everything needed to draw a mascot. Same spec → same character, always. */
export interface MascotSpec {
  /** Drives the fur pattern and blink rhythm, so two identical specs still feel individual. */
  seed: string;
  shape: MascotShape;
  hue: MascotHue;
  accessory: MascotAccessory;
}
