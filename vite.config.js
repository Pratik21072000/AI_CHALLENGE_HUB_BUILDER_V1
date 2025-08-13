import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8081,
    hmr: false, // Completely disable HMR to prevent fetch errors
    ws: false,  // Disable WebSocket connections
    fs: {
      allow: ["./client", "./shared"],
      deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "server/**"],
    },
  },
  build: {
    outDir: "dist/spa",
  },
  plugins: [react(), expressPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(process.cwd(), "./client"),
      "@shared": path.resolve(process.cwd(), "./shared"),
    },
  },
  esbuild: {
    loader: "jsx",
    include: /.*\.[tj]sx?$/,
    exclude: [],
  },
  optimizeDeps: {
    esbuildOptions: {
      loader: {
        '.js': 'jsx',
        '.ts': 'tsx',
        '.tsx': 'tsx',
      },
    },
    exclude: [
      'client/utils/*.ts',
      'client/services/*.ts',
      'client/hooks/use-toast.ts',
      'client/lib/utils.ts'
    ]
  },
  define: {
    global: 'globalThis',
  },
  assetsInclude: ['**/*.ts', '**/*.tsx'],
}));

function expressPlugin() {
  return {
    name: "express-server",
    configureServer(server) {
      // Disable WebSocket connections
      server.ws = null;
      
      // Simple Express server integration for development
      server.middlewares.use('/api', async (req, res, next) => {
        // Proxy API calls to the backend server
        if (req.url.startsWith('/api/')) {
          try {
            const backendUrl = `http://localhost:3002${req.url}`;
            const response = await fetch(backendUrl, {
              method: req.method,
              headers: req.headers,
              body: req.body
            });
            const data = await response.text();
            res.setHeader('Content-Type', 'application/json');
            res.end(data);
          } catch (error) {
            console.error('API proxy error:', error);
            res.setHeader('Content-Type', 'application/json');
            res.status(500).end(JSON.stringify({ error: 'Backend server not available' }));
          }
        } else {
          next();
        }
      });
    },
  };
}
