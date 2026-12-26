import type { Config } from 'tailwindcss'

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        klein: {
          DEFAULT: '#002FA7',
          deep: '#001B68',
          mid: '#1847C6',
          vivid: '#3B6EFF',
          glow: '#7DA2FF',
          ice: '#B8CEFF',
        },
        ink: {
          DEFAULT: '#06080E',
          abyss: '#0B0E17',
          well: '#0F1320',
          card: '#151B2C',
        },
        paper: {
          DEFAULT: '#F5F7FB',
          warm: '#EAECEF',
        },
        ice: {
          DEFAULT: '#F5F7FB',
          dim: '#9AA5BC',
          muted: '#5D677D',
        },
        ember: '#FF5A3D',
      },
      fontFamily: {
        display: [
          '"IBM Plex Sans"',
          '"ZcoolKuHei"',
          '"IBM Plex Sans SC"',
          '"PingFang SC"',
          '"HarmonyOS Sans SC"',
          'system-ui',
          'sans-serif',
        ],
        serif: [
          '"Newsreader Variable"',
          '"Noto Serif SC Variable"',
          '"Source Han Serif SC"',
          '"Songti SC"',
          '"STSong"',
          'Georgia',
          'serif',
        ],
        expanded: [
          '"Unbounded Variable"',
          '"IBM Plex Sans"',
          'sans-serif',
        ],
        sans: [
          '"IBM Plex Sans"',
          '"IBM Plex Sans SC"',
          '-apple-system',
          'BlinkMacSystemFont',
          '"PingFang SC"',
          '"HarmonyOS Sans SC"',
          '"Microsoft YaHei UI"',
          'system-ui',
          'sans-serif',
        ],
        mono: [
          '"IBM Plex Mono"',
          '"IBM Plex Sans SC"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Consolas',
          'monospace',
        ],
      },
      boxShadow: {
        'klein-glow':
          '0 20px 50px -10px rgba(0, 47, 167, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.24)',
        'klein-bar': '0 0 14px rgba(59, 110, 255, 0.72)',
        'klein-card': '0 32px 72px -28px rgba(0, 0, 0, 0.82)',
      },
      transitionTimingFunction: {
        frontier: 'cubic-bezier(0.2, 0.7, 0.1, 1)',
        'strong-out': 'cubic-bezier(0.23, 1, 0.32, 1)',
        deck: 'cubic-bezier(0.18, 0.8, 0.24, 1)',
      },
    },
  },
  plugins: [],
} satisfies Config
