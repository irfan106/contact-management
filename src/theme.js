import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#23438e', dark: '#1a3370' },
    error: { main: '#b3261e' },
    text: { primary: '#14171f', secondary: '#636977' },
    divider: '#e5e7ec',
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: "'Figtree', 'Segoe UI', sans-serif",
    button: { textTransform: 'none', fontWeight: 500 },
    h6: { fontFamily: "'Newsreader', Georgia, serif", fontWeight: 500, fontSize: 26 },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
  },
});

export default theme;
