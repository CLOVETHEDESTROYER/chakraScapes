import type { Chakra, NatureSound, BinauralPreset } from './types';

export const CHAKRAS: Chakra[] = [
  {
    id: 'root',
    name: 'Root Chakra',
    frequency: 396,
    symbol: 'Muladhara',
    description: 'Liberating Guilt and Fear. Grounding and security.',
    color: '#ef4444', // Red-500
  },
  {
    id: 'sacral',
    name: 'Sacral Chakra',
    frequency: 417,
    symbol: 'Svadhisthana',
    description: 'Undoing Situations and Facilitating Change. Creativity.',
    color: '#f97316', // Orange-500
  },
  {
    id: 'solar_plexus',
    name: 'Solar Plexus',
    frequency: 528,
    symbol: 'Manipura',
    description: 'Transformation and Miracles. Personal power.',
    color: '#eab308', // Yellow-500
  },
  {
    id: 'heart',
    name: 'Heart Chakra',
    frequency: 639,
    symbol: 'Anahata',
    description: 'Connecting/Relationships. Love and compassion.',
    color: '#22c55e', // Green-500
  },
  {
    id: 'throat',
    name: 'Throat Chakra',
    frequency: 741,
    symbol: 'Vishuddha',
    description: 'Awakening Intuition. Expression and truth.',
    color: '#0ea5e9', // Sky-500
  },
  {
    id: 'third_eye',
    name: 'Third Eye',
    frequency: 852,
    symbol: 'Ajna',
    description: 'Returning to Spiritual Order. Intuition.',
    color: '#6366f1', // Indigo-500
  },
  {
    id: 'crown',
    name: 'Crown Chakra',
    frequency: 963,
    symbol: 'Sahasrara',
    description: 'Connecting with the Universe. Consciousness.',
    color: '#a855f7', // Purple-500
  },
];

export const NATURE_SOUNDS: NatureSound[] = [
    {
        id: 'rain',
        name: 'Heavy Rain',
        url: 'https://cdn.pixabay.com/audio/2022/03/15/audio_cda40471d6.mp3',
    },
    {
        id: 'forest',
        name: 'Forest',
        url: 'https://cdn.pixabay.com/audio/2022/02/07/audio_69196172a8.mp3',
    },
    {
        id: 'waves',
        name: 'Ocean',
        url: 'https://cdn.pixabay.com/audio/2022/03/10/audio_c8c8a73467.mp3',
    },
    {
        id: 'stream',
        name: 'River',
        url: 'https://cdn.pixabay.com/audio/2022/03/15/audio_7748c75384.mp3',
    },
    {
        id: 'night',
        name: 'Crickets',
        url: 'https://cdn.pixabay.com/audio/2022/03/10/audio_1d25da713d.mp3',
    },
    {
        id: 'wind',
        name: 'Wind',
        url: 'https://cdn.pixabay.com/audio/2022/03/15/audio_28f6664472.mp3',
    }
];

export const BINAURAL_PRESETS: BinauralPreset[] = [
    {
        id: 'delta',
        name: 'Delta',
        range: '1-4 Hz',
        beatFrequency: 2.5,
        description: 'Deep sleep and healing.',
    },
    {
        id: 'theta',
        name: 'Theta',
        range: '4-8 Hz',
        beatFrequency: 6,
        description: 'Meditation and creativity.',
    },
    {
        id: 'alpha',
        name: 'Alpha',
        range: '8-13 Hz',
        beatFrequency: 10,
        description: 'Relaxation and focus.',
    },
    {
        id: 'beta',
        name: 'Beta',
        range: '13-30 Hz',
        beatFrequency: 20,
        description: 'Active thinking and alertness.',
    },
     {
        id: 'gamma',
        name: 'Gamma',
        range: '30-100 Hz',
        beatFrequency: 40,
        description: 'Peak awareness.',
    }
];

export const UI_SOUNDS = {
    clickOn: 'https://cdn.pixabay.com/audio/2022/03/24/audio_12092d2073.mp3', 
    clickOff: 'https://cdn.pixabay.com/audio/2022/03/24/audio_7071822b83.mp3',
    modeSwitch: 'https://cdn.pixabay.com/audio/2022/03/19/audio_97f8503371.mp3',
};