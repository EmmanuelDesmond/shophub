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
                    DEFAULT: '#FF6B35',
                    dark: '#FF8555',
                },
                secondary: {
                    DEFAULT: '#004E89',
                    dark: '#0066B3',
                },
                accent: {
                    DEFAULT: '#F7931E',
                    dark: '#FFA940',
                },
                success: '#10B981',
                danger: '#EF4444',
                warning: '#F59E0B',
                info: '#3B82F6',
                light: {
                    DEFAULT: '#F3F4F6',
                    dark: '#374151',
                },
                dark: {
                    DEFAULT: '#1F2937',
                    dark: '#111827',
                },
                background: {
                    DEFAULT: '#FFFFFF',
                    dark: '#0F172A',
                },
                foreground: {
                    DEFAULT: '#1F2937',
                    dark: '#F9FAFB',
                },
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
            },
            screens: {
                'xs': '320px',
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
