export const PAIN_IDS = ['headache', 'bloating', 'cramps'] as const;
export const MOOD_IDS = [
  'fine',
  'happy',
  'irritable',
  'anxious',
  'sad',
  'sensitive',
] as const;

export type PainId = (typeof PAIN_IDS)[number];
export type MoodId = (typeof MOOD_IDS)[number];
export type Intensity = 'none' | 'mild' | 'moderate' | 'severe';

export const PAIN_LABELS: Record<PainId, string> = {
  headache: 'Headache',
  bloating: 'Bloating',
  cramps: 'Cramps',
};

export const MOOD_LABELS: Record<MoodId, string> = {
  fine: 'Fine',
  happy: 'Happy',
  irritable: 'Irritable',
  anxious: 'Anxious',
  sad: 'Sad',
  sensitive: 'Sensitive',
};

export const INTENSITY_OPTIONS: Intensity[] = [
  'mild',
  'moderate',
  'severe',
];

export function isPainId(id: string): id is PainId {
  return (PAIN_IDS as readonly string[]).includes(id);
}

export function isMoodId(id: string): id is MoodId {
  return (MOOD_IDS as readonly string[]).includes(id);
}
