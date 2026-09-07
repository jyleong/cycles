import { isValidIsoDate, parseIsoDate } from '../../domain/dates';
import type { IsoDate } from '../../domain/types';

export function selectedDateFromQuery(
  dateParam: string | null,
  today: IsoDate,
): IsoDate {
  if (dateParam != null && isValidIsoDate(dateParam)) {
    return parseIsoDate(dateParam);
  }
  return today;
}
