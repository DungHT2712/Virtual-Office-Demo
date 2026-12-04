import { createTheme } from '@mui/material/styles'

const muiTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#426dea',
    },
    secondary: {
      main: '#42eacb',
    },
  },
  zIndex: {
    mobileStepper: 11000,
    fab: 11050,
    speedDial: 11050,
    appBar: 11100,
    drawer: 11200,
    modal: 11300,
    snackbar: 11400,
    tooltip: 11500,
  },
})

export default muiTheme
