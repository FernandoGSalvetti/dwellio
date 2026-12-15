import type { SupportedLocale } from '../i18n';

const pad2 = (n: number): string => String(n).padStart(2, '0');

export const formatDueInput = (
  date: Date,
  locale: SupportedLocale,
): string => {
  const day = pad2(date.getDate());
  const month = pad2(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());

  if (locale === 'pt-BR') {
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  }
  return `${month}/${day}/${year} ${hours}:${minutes}`;
};

export const parseDueInput = (
  raw: string,
  locale: SupportedLocale,
): string | null => {
  const match = raw
    .trim()
    .match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})$/);
  if (match === null) {
    return null;
  }

  const part1 = Number(match[1]);
  const part2 = Number(match[2]);
  const year = Number(match[3]);
  const hours = Number(match[4]);
  const minutes = Number(match[5]);

  const day = locale === 'pt-BR' ? part1 : part2;
  const month = locale === 'pt-BR' ? part2 : part1;

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  const candidate = new Date(year, month - 1, day, hours, minutes, 0, 0);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day ||
    candidate.getHours() !== hours ||
    candidate.getMinutes() !== minutes
  ) {
    return null;
  }

  return candidate.toISOString();
};

export const formatDueDisplay = (
  isoDate: string,
  locale: SupportedLocale,
): string => {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return formatDueInput(date, locale);
};

export const isTaskOverdue = (
  dueAtIso: string,
  completedAtIso: string | null,
  now: Date = new Date(),
): boolean => {
  if (completedAtIso !== null) {
    return false;
  }
  const due = new Date(dueAtIso);
  return !Number.isNaN(due.getTime()) && due.getTime() < now.getTime();
};
