/** @type {import('tailwindcss').Config} */
var colors = require('tailwindcss/colors')

module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    colors: {
      primary: '#1890ff',
      white: colors.white,
      blue: colors.blue,
      gray: colors.gray,
      green: colors.green,
      red: colors.red,
      black: colors.black,
      emerald: colors.emerald,
      orange: colors.orange,
      yellow: colors.yellow
    },
    extend: {},
  },
  corePlugins: {
    preflight: false,
  },
  plugins: [],
}

