export const tokens = {
  colors: {
    bg: '#F6F7FB',
    surface: '#FFFFFF',
    text: '#111827',
    muted: '#6B7280',
    label: '#374151',
    primary: '#4F46E5',
    primaryHover: '#4338CA',
    primarySoft: '#EEF2FF',
    avatarBg: '#E0E7FF',
    border: '#E5E7EB',
    divider: '#F3F4F6',
    tabTrack: '#E5E7EB',
    tabInactive: '#4B5563',
    errorBg: '#FEF2F2',
    errorText: '#B91C1C',
    errorBorder: '#FECACA',
    white: '#FFFFFF',
  },
  radius: {
    sm: 9,
    md: 10,
    lg: 12,
    card: 14,
    pill: 999,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
  },
  typography: {
    fontFamily: {
      regular: 'Montserrat_400Regular',
      semiBold: 'Montserrat_600SemiBold',
      bold: 'Montserrat_700Bold',
      extraBold: 'Montserrat_800ExtraBold',
    },
    size: {
      xs: 12,
      sm: 13,
      md: 14,
      lg: 20,
      xl: 22,
      brand: 24,
    },
  },
} as const;

export type Tokens = typeof tokens;
