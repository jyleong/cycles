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
