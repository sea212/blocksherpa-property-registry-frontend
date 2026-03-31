import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

const __dirname = path.resolve();

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    fontOptimizationPlugin(), 
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-motion': ['framer-motion'],
          'vendor-ui': ['lucide-react', '@radix-ui/react-dialog', '@radix-ui/react-slider'],
        },
      },
    },
  },
  assetsInclude: ['**/*.svg', '**/*.csv'],
})


function validateEnvironment() {
  const required = ['VITE_API_URL', 'VITE_ENVIRONMENT'];
  const missing = required.filter(key => !process.env[key]);
  return {
    isValid: missing.length === 0,
    missing,
    mode: process.env.NODE_ENV || 'development',
    apiUrl: process.env.VITE_API_URL || 'http://localhost:3000',
  };
}

const env = validateEnvironment();


function getSourceMapConfig() {
  const isProduction = process.env.NODE_ENV === 'production';
  const enableSourceMaps = process.env.VITE_ENABLE_SOURCE_MAPS === 'true';
  if (isProduction) {
    return enableSourceMaps;
  }
  return true;
}

const sourceMapsEnabled = getSourceMapConfig();


const FEATURE_FLAGS = {
  enableNewDashboard: process.env.VITE_ENABLE_NEW_DASHBOARD === 'true',
  enableAnalytics: process.env.VITE_ENABLE_ANALYTICS !== 'false',
  enableExperimentalFeatures: process.env.VITE_ENABLE_EXPERIMENTAL === 'true',
  enablePWA: process.env.VITE_ENABLE_PWA === 'true',
  enableSentry: process.env.VITE_ENABLE_SENTRY === 'true',
};


const API_CONFIG = {
  baseUrl: process.env.VITE_API_URL || 'http://localhost:3000',
  timeout: parseInt(process.env.VITE_API_TIMEOUT || '30000'),
  retryAttempts: parseInt(process.env.VITE_API_RETRY_ATTEMPTS || '3'),
  retryDelay: parseInt(process.env.VITE_API_RETRY_DELAY || '1000'),
  endpoints: {
    auth: '/api/auth',
    users: '/api/users',
    properties: '/api/properties',
    analytics: '/api/analytics',
  },
};


const ASSET_OPTIMIZATION = {
  images: {
    maxSize: 1024 * 10,
    quality: 80,
    formats: ['webp', 'avif'],
  },
  fonts: {
    maxSize: 1024 * 50,
    formats: ['woff2', 'woff'],
    preload: true,
    display: 'swap',
  },
  scripts: {
    minify: true,
    sourceMap: sourceMapsEnabled,
    target: 'es2015',
  },
  styles: {
    minify: true,
    sourceMap: sourceMapsEnabled,
    modules: false,
  },
};


const CACHE_RULES = {
  images: {
    maxAge: 60 * 60 * 24 * 30,
    immutable: true,
  },
  fonts: {
    maxAge: 60 * 60 * 24 * 365,
    immutable: true,
  },
  scripts: {
    maxAge: 60 * 60 * 24 * 7,
    immutable: false,
  },
  styles: {
    maxAge: 60 * 60 * 24 * 7,
    immutable: false,
  },
};


const BUNDLE_ANALYSIS = {
  enabled: process.env.VITE_ANALYZE_BUNDLE === 'true',
  thresholds: {
    warning: 500 * 1024,
    error: 1024 * 1024,
  },
  exclude: ['react', 'react-dom', 'react-router-dom'],
};


const SERVICES = {
  sentry: {
    dsn: process.env.VITE_SENTRY_DSN || '',
    environment: process.env.NODE_ENV || 'development',
    tracesSampleRate: parseFloat(process.env.VITE_SENTRY_SAMPLE_RATE || '0.1'),
  },
  firebase: {
    apiKey: process.env.VITE_FIREBASE_API_KEY || '',
    authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || '',
    projectId: process.env.VITE_FIREBASE_PROJECT_ID || '',
  },
  googleAnalytics: {
    trackingId: process.env.VITE_GA_TRACKING_ID || '',
    debugMode: process.env.NODE_ENV === 'development',
  },
};


const PATH_ALIASES = {
  '@': path.resolve(__dirname, './src'),
  '@components': path.resolve(__dirname, './src/components'),
  '@pages': path.resolve(__dirname, './src/pages'),
  '@hooks': path.resolve(__dirname, './src/hooks'),
  '@utils': path.resolve(__dirname, './src/utils'),
  '@services': path.resolve(__dirname, './src/services'),
  '@styles': path.resolve(__dirname, './src/styles'),
  '@assets': path.resolve(__dirname, './src/assets'),
  '@config': path.resolve(__dirname, './src/config'),
};


const DEV_SERVER = {
  port: parseInt(process.env.VITE_DEV_PORT || '5173'),
  host: process.env.VITE_DEV_HOST || 'localhost',
  https: process.env.VITE_DEV_HTTPS === 'true',
  open: process.env.VITE_DEV_OPEN === 'true',
  cors: true,
  hmr: {
    overlay: true,
    timeout: 30000,
  },
  proxy: {
    '/api': {
      target: API_CONFIG.baseUrl,
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api/, ''),
    },
  },
};

import { 
  bootstrapFontSystem, 
  validateFontSystem, 
  generateFontPreloads,
  FONT_CONFIG 
} from "./assets/fontConfig.js";

function fontOptimizationPlugin() {
  return {
    name: 'vite-plugin-font-optimization',
    
    configureServer(server) {
      if (process.env.NODE_ENV !== 'production') {
        setTimeout(() => {
          bootstrapFontSystem().catch(() => {});
        }, 1000);
      }
    },
    
    transformIndexHtml(html) {
      const preloads = generateFontPreloads();
      if (preloads.length > 0) {
        const preloadTags = preloads.join('\n    ');
        return html.replace('</head>', `    ${preloadTags}\n  </head>`);
      }
      return html;
    },
    
    buildStart() {
      if (process.env.NODE_ENV === 'production') {
        const validation = validateFontSystem();
        if (!validation.valid) {
        }
      }
    },
    
    generateBundle() {
      // Placeholder
    }
  };
}

const BUILD_OPTIMIZATION = {
  minify: process.env.VITE_MINIFY !== 'false',
  target: 'es2015',
  sourcemap: sourceMapsEnabled,
  chunkSizeWarningLimit: 500,
  rollupOptions: {
    output: {
      manualChunks: {
        'vendor-react': ['react', 'react-dom', 'react-router-dom'],
        'vendor-motion': ['framer-motion'],
        'vendor-ui': ['lucide-react', '@radix-ui/react-dialog', '@radix-ui/react-slider'],
      },
    },
  },
  commonjsOptions: {
    include: [/node_modules/],
    extensions: ['.js', '.cjs'],
  },
};


const CSS_CONFIG = {
  preprocessorOptions: {
    scss: {
      additionalData: `@import "@/styles/variables.scss";`,
    },
  },
  modules: {
    localsConvention: 'camelCase',
    generateScopedName: '[name]__[local]___[hash:base64:5]',
  },
};


if (process.env.NODE_ENV !== 'production') {
  setTimeout(() => {
    bootstrapFontSystem().catch(() => {});
  }, 100);
}


export {
  env,
  sourceMapsEnabled,
  FEATURE_FLAGS,
  API_CONFIG,
  ASSET_OPTIMIZATION,
  CACHE_RULES,
  BUNDLE_ANALYSIS,
  SERVICES,
  PATH_ALIASES,
  DEV_SERVER,
  BUILD_OPTIMIZATION,
  CSS_CONFIG,
  fontOptimizationPlugin,
}
