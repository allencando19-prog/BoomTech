import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const unityBrotliTypes = {
  '/nido_demo_build/Build/Build.data.br': 'application/octet-stream',
  '/nido_demo_build/Build/Build.framework.js.br': 'application/javascript',
  '/nido_demo_build/Build/Build.wasm.br': 'application/wasm',
}

function unityBrotliHeaders() {
  const middleware = (req, res, next) => {
    const contentType = unityBrotliTypes[req.url?.split('?')[0]]
    if (contentType) {
      const writeHead = res.writeHead
      res.writeHead = function (...args) {
        const headers = args.length > 2 ? args[2] : typeof args[1] === 'object' ? args[1] : null
        if (headers) {
          headers['Content-Type'] = contentType
          headers['Content-Encoding'] = 'br'
        }
        this.setHeader('Content-Type', contentType)
        this.setHeader('Content-Encoding', 'br')
        return writeHead.apply(this, args)
      }
    }
    next()
  }

  return {
    name: 'unity-brotli-headers',
    configureServer(server) { server.middlewares.use(middleware) },
    configurePreviewServer(server) { server.middlewares.use(middleware) },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')

  return {
    plugins: [tailwindcss(), react(), unityBrotliHeaders()],
    server: {
      proxy: {
        '/api': env.API_PROXY_TARGET || 'http://127.0.0.1:5000',
      },
    },
  }
})
