import { describe, expect, it } from 'vitest';
import { tokens } from './tokens.js';

describe('@dwellio/ui tokens', () => {
  it('defines centralized colors, radius, and Montserrat typography matching ux.html', () => {
    expect(tokens.colors.primary).toBe('#4F46E5');
    expect(tokens.colors.bg).toBe('#F6F7FB');
    expect(tokens.colors.surface).toBe('#FFFFFF');
    expect(tokens.radius.card).toBe(14);
    expect(tokens.typography.fontFamily.regular).toBe('Montserrat_400Regular');
    expect(tokens.typography.fontFamily.bold).toBe('Montserrat_700Bold');
  });
});
