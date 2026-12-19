import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

const buildId = Date.now().toString(36)

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
            '@components': path.resolve(__dirname, './src/components'),
            '@pages': path.resolve(__dirname, './src/pages'),
            '@store': path.resolve(__dirname, './src/store'),
            '@types': path.resolve(__dirname, './src/types'),
            '@utils': path.resolve(__dirname, './src/utils'),
            '@mock': path.resolve(__dirname, './src/mock'),
        },
    },
    server: {
        port: 5173,
        open: true
    },
    build: {
        outDir: 'dist',
        sourcemap: false,
        minify: 'terser',
        rollupOptions: {
            output: {
                entryFileNames: `assets/[name]-${buildId}-[hash].js`,
                chunkFileNames: `assets/[name]-${buildId}-[hash].js`
            }
        }
    }
})
