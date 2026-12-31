// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  ssr: false,
  devtools: { enabled: true },

  future: {
    compatibilityVersion: 4,
  },

  modules: [
    '@nuxtjs/tailwindcss',
    '@pinia/nuxt',
    '@nuxt/icon',
    '@sidebase/nuxt-auth',
    '@nuxtjs/i18n',
  ],

  app: {
    head: {
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico', sizes: '32x32' },
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'preload',
          as: 'style',
          href: 'https://fonts.googleapis.com/css2?family=Comic+Neue:ital,wght@0,400;0,700;1,400;1,700&display=swap',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Comic+Neue:ital,wght@0,400;0,700;1,400;1,700&display=swap',
        },
        {
          rel: 'preload',
          as: 'style',
          href: 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block',
        },
      ],
    },
  },

  i18n: {
    strategy: 'no_prefix',
    defaultLocale: 'en',
    locales: [
      { code: 'en', language: 'en', name: 'English', file: 'en.json' },
      { code: 'fr', language: 'fr', name: 'Français', file: 'fr.json' },
    ],
    // First visit follows the browser language; a manual choice is then kept in the cookie
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'pixelshare_lang',
      fallbackLocale: 'en',
    },
  },

  icon: {
    serverBundle: {
      collections: ['material-symbols'],
    },
  },

  // Runtime config — public values exposed to the client
  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:3001',
    },
  },

  auth: {
    baseURL: process.env.NUXT_PUBLIC_API_BASE
      ? `${process.env.NUXT_PUBLIC_API_BASE}/api`
      : 'http://localhost:3001/api',
    provider: {
      type: 'local',
      endpoints: {
        signIn:     { path: '/auth/login',    method: 'post' },
        signOut:    false,
        signUp:     { path: '/auth/register', method: 'post' },
        getSession: { path: '/auth/me',       method: 'get'  },
      },
      token: {
        signInResponseTokenPointer: '/accessToken',
        type:              'Bearer',
        cookieName:        'auth.token',
        headerName:        'Authorization',
        maxAgeInSeconds:   900,
        sameSiteAttribute: 'lax',
      },
      refresh: {
        isEnabled: true,
        endpoint: { path: '/auth/refresh', method: 'post' },
        refreshOnlyToken: false,
        token: {
          signInResponseRefreshTokenPointer: '/refreshToken',
          refreshResponseTokenPointer:       '/accessToken',
          cookieName:      'auth.refresh-token',
          maxAgeInSeconds: 2592000,
        },
      },
      session: {
        dataType: {
          id:    'string',
          email: 'string',
          name:  'string',
          role:  "'admin' | 'photographer' | 'client'",
          language: "'en' | 'fr' | undefined",
        },
      },
    },
    globalAppMiddleware: {
      isEnabled:         true,
      allow404WithoutAuth: true,
    },
    sessionRefresh: {
      enablePeriodically:  false,
      enableOnWindowFocus: true,
    },
  },

  css: ['~/assets/css/theme.css', '~/assets/css/main.css'],
})
