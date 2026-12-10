/**
 * Design tokens do Zelador.
 *
 * Cores literais de native/App.xaml:12-29 (paleta Pine/Green/Paper/Putty),
 * raios, espaçamentos e tamanhos de fonte tirados do XAML (App.xaml:31-277).
 * Nenhum componente define cor hexadecimal fora deste arquivo.
 */

export const colors = {
  paper: '#FBFAF5',
  putty: '#E7E5DC',
  pine: '#133B31',
  pineSoft: '#1C4A3D',
  green: '#1C6B4A',
  greenDark: '#16573C',
  greenTint: '#EDF3ED',
  ink: '#202824',
  muted: '#5B655F',
  line: '#CFCEC4',
  lineStrong: '#9DA79F',
  amber: '#7A4E00',
  amberBg: '#FBF1DC',
  danger: '#9E2F2F',
  dangerBg: '#FBEAEA',
  focus: '#2E7D5B',
  onPine: '#F4F1E8',
  onPineMuted: '#BDCCC2',
} as const;

export const typography = {
  family: 'Inter, "Segoe UI", sans-serif',
  windowBase: 13,
  headerTitle: 25,
  headerSubtitle: 12,
  sectionTitle: 18,
  groupHeader: 10,
  cardTitle: 13,
  cardHint: 11,
  detailLabel: 12,
  field: 13,
  button: 13,
  status: 12,
  statusHint: 9.5,
} as const;

export const weights = {
  regular: 400,
  semiBold: 600,
  bold: 700,
} as const;

export const radii = {
  card: 8,
  control: 2,
  field: 5,
  toggle: 12,
} as const;

export const space = {
  window: 22,
  cardPaddingX: 14,
  cardPaddingY: 12,
  cardGap: 8,
  detailIndent: 12,
  headerY: 13,
  footerY: 9,
} as const;

export const shadow = {
  window: '0 26px 90px rgba(19, 59, 49, 0.28)',
  panel: '0 14px 44px rgba(19, 59, 49, 0.12)',
} as const;
