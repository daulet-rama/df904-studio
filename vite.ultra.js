import config from './vite.config.js'
export default {
  ...config,
  publicDir: false,
  build: {
    ...config.build,
    emptyOutDir: false,
    rollupOptions: { ...config.build.rollupOptions, input: 'ultra.html' },
  },
}
