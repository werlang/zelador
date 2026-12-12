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
  // Botão de atualização no cabeçalho (App.xaml:301-303, SessionApp.ps1:731-732).
  updateBg: 'rgba(255, 255, 255, 0.15)', // WPF #26FFFFFF (AARRGGBB)
  updateBorder: 'rgba(255, 255, 255, 0.33)', // WPF #55FFFFFF
} as const;

export const typography = {
  family: 'Inter, "Segoe UI", sans-serif',
  windowBase: 13,
  headerTitle: 25,
  headerSubtitle: 12,
  sectionTitle: 18,
  groupHeader: 10,
  cardTitle: 13,
  cardHint: 12,
  detailLabel: 12,
  field: 13,
  button: 13,
  status: 12,
  statusHint: 9.5,
} as const;

/**
 * Zona segura da legenda: os 150 px de baixo ficam reservados para as
 * legendas. Conteúdo narrado nunca entra nessa faixa.
 */
export const layout = {
  captionSafeHeight: 150,
  captionBottom: 24,
  captionMaxWidth: 1720,
  captionFontSize: 28,
  windowFocusScale: 1.26,
  windowFocusTop: 32,
} as const;

/** Cores do console do Windows, sem reutilizar a paleta Pine da interface. */
export const consoleColors = {
  background: '#0C0C0C',
  bar: '#1A1A1A',
  text: '#F2F2F2',
  muted: '#B8B8B8',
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

/** Cores de destaque das ilustrações da apresentação. */
export const poster = {
  ink: '#082F2C',
  mint: '#69E6B2',
  lime: '#DAFA67',
  teal: '#209B80',
  shade: '#A7C6B8',
  cream: colors.onPine,
};
