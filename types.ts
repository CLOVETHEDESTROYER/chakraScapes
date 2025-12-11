export interface Chakra {
  id: string;
  name: string;
  frequency: number;
  description: string;
  symbol: string;
  color: string;
}

export enum Mode {
  Chakra = 'CHAKRA',
  Binaural = 'BINAURAL',
}

export interface NatureSound {
  id: string;
  name: string;
  url: string;
}

export interface Volumes {
  master: number;
  tone: number;
  nature: number;
}

export interface BinauralPreset {
  id: string;
  name: string;
  range: string;
  beatFrequency: number;
  description: string;
}