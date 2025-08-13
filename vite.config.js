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
        // Simple API proxy for development
        if (req.url.startsWith('/api/')) {
          // In development, we'll just return mock responses or proxy to backend if available
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ message: 'API endpoint - configure backend server' }));
        } else {
          next();
        }
      });
    },
  };
}
