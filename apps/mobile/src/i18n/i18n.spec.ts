import { describe, expect, it } from 'vitest';
import en from './locales/en.json';
import ptBR from './locales/pt-BR.json';
import { initI18n, resolveLocale } from './index.js';

const flattenKeys = (obj: Record<string, unknown>, prefix = ''): string[] => {
  return Object.entries(obj)
    .flatMap(([key, value]) => {
      const next = prefix ? `${prefix}.${key}` : key;
      if (typeof value === 'object' && value !== null) {
        return flattenKeys(value as Record<string, unknown>, next);
      }
      return [next];
    })
    .sort();
};

describe('mobile i18n', () => {
  it('keeps exact key parity between pt-BR and en dictionaries', () => {
    expect(flattenKeys(ptBR)).toEqual(flattenKeys(en));
  });

  it('resolves Portuguese tags to pt-BR and falls back to en', () => {
    expect(resolveLocale('pt-BR')).toBe('pt-BR');
    expect(resolveLocale('pt-PT')).toBe('pt-BR');
    expect(resolveLocale('en-US')).toBe('en');
    expect(resolveLocale('es-ES')).toBe('en');
    expect(resolveLocale(undefined)).toBe('en');
  });

  it('initializes i18n and translates keys in both locales', () => {
    const instance = initI18n('pt-BR');
    expect(instance.t('auth.loginAction')).toBe('Entrar');

    initI18n('en-US');
    expect(instance.t('auth.loginAction')).toBe('Sign in');
  });
});
