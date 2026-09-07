/** Brand: local calendar day YYYY-MM-DD. Never a UTC instant. */
export type IsoDate = string & { readonly __isoDate: unique symbol };

export type Flow = 'spotting' | 'light' | 'medium' | 'heavy' | 'super_heavy';

export type Period = {
  start: IsoDate;          // first Light+ day
  end: IsoDate;            // last Light+ day in this run
  length: number;          // count of Light+ days (not spotting, not calendar span)
};

export type Cycle = {
  start: IsoDate;                 // period start
  periodLength: number;           // Light+ count
  cycleLength: number | null;     // null if in progress (no following period)
  endExclusive: IsoDate | null;   // next period start, or null
};

export type DayLog = {
  date: IsoDate;
  flow: Flow | null;
  mucus: 'none' | 'sticky' | 'creamy' | 'watery' | 'egg_white' | null;
  mucusSensation: 'dry' | 'damp' | 'wet' | 'slippery' | null; // unused in v1 UI
  intercourse: number | null; // null = not logged; 1 or 2 means yes (2 = 2+)
  intercourseProtection: 'none' | 'condom' | 'other' | null;
  symptoms: Array<{ id: string; intensity?: 'none' | 'mild' | 'moderate' | 'severe' }>;
  tags: string[];
  note: string;
  updatedAt: string; // ISO timestamp
};

export type Meta = {
  schemaVersion: number;
  createdAt: string;
  typicalCycleLength: number;
  typicalPeriodLength: number;
  lastPeriodOnboarding: IsoDate | null;
  omitIntercourseFromPdf: boolean;
  visibleSymptomIds: string[] | null; // null = all defaults visible
  notificationPeriodReminder: boolean;
  notificationDailyLog: boolean; // default false
};

export type CustomTag = { id: string; label: string; archived: boolean };
