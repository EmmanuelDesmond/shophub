import type { Config } from 'tailwindcss'

export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#E56B45',
                    hover: '#CF5734',
                    dark: '#FF7F57',
                },
                secondary: {
                    DEFAULT: '#10231F',
                    light: '#1A3832',
                    dark: '#0A1714',
                },
                lime: {
                    accent: '#C1FF55',
                },
                accent: {
                    DEFAULT: '#F59E0B',
                    dark: '#FBBF24',
                },
                success: '#10B981',
                danger: '#EF4444',
                warning: '#F59E0B',
                info: '#3B82F6',
                light: {
                    DEFAULT: '#F4F5F2',
                    dark: '#1E293B',
                },
                dark: {
                    DEFAULT: '#0F172A',
                    dark: '#090D16',
                },
                background: {
                    DEFAULT: '#F8F7F4',
                    dark: '#0B1120',
                },
                foreground: {
                    DEFAULT: '#0F172A',
                    dark: '#F8FAFC',
                },
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
            },
            screens: {
                'xs': '360px',
                'sm': '640px',
                'md': '768px',
                'lg': '1024px',
                'xl': '1280px',
                '2xl': '1536px',
            },
            spacing: {
                '128': '32rem',
                '144': '36rem',
            },
            borderRadius: {
                'xl': '1rem',
                '2xl': '1.5rem',
            }
        },
    },
    plugins: [],
} satisfies Config
