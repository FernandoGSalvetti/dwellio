import { describe, expect, it } from 'vitest';
import {
  formatDueInput,
  isTaskOverdue,
  parseDueInput,
} from './date-utils';

describe('date-utils', () => {
  it('formats and parses dates in pt-BR (DD/MM/YYYY HH:mm) and en (MM/DD/YYYY HH:mm)', () => {
    const ptIso = parseDueInput('16/12/2026 18:30', 'pt-BR');
    expect(ptIso).not.toBeNull();
    const ptDate = new Date(ptIso as string);
    expect(formatDueInput(ptDate, 'pt-BR')).toBe('16/12/2026 18:30');
    expect(formatDueInput(ptDate, 'en')).toBe('12/16/2026 18:30');

    const enIso = parseDueInput('12/16/2026 18:30', 'en');
    expect(enIso).toBe(ptIso);
  });

  it('rejects malformed or impossible calendar dates', () => {
    expect(parseDueInput('31/02/2026 10:00', 'pt-BR')).toBeNull();
    expect(parseDueInput('16/13/2026 10:00', 'pt-BR')).toBeNull();
    expect(parseDueInput('2026-12-16 10:00', 'en')).toBeNull();
    expect(parseDueInput('16/12/2026 25:00', 'pt-BR')).toBeNull();
  });

  it('detects overdue status only for incomplete past tasks', () => {
    const now = new Date('2026-12-16T12:00:00.000Z');
    expect(isTaskOverdue('2026-12-16T11:00:00.000Z', null, now)).toBe(true);
    expect(isTaskOverdue('2026-12-16T13:00:00.000Z', null, now)).toBe(false);
    expect(
      isTaskOverdue('2026-12-16T11:00:00.000Z', '2026-12-16T10:30:00.000Z', now),
    ).toBe(false);
  });
});
