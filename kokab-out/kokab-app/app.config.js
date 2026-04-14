/**
 * app.config.js — إعدادات Expo
 * package Android / iOS bundle: com.konai.app
 */
module.exports = {
  expo: {
    name: 'كوكب',
    slug: 'kokab-app',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'dark',
    splash: {
      image: './assets/splash.png',
      resizeMode: 'contain',
      backgroundColor: '#0D0618',
    },
    scheme: 'kokab',
    assetBundlePatterns: ['**/*'],
    ios: {
      supportsTablet: false,
      bundleIdentifier: 'com.konai.app',
      googleServicesFile: './GoogleService-Info.plist',
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#0D0618',
      },
      package: 'com.konai.app',
      googleServicesFile: './google-services.json',
    },
    web: {
      bundler: 'metro',
      output: 'static',
      favicon: './assets/favicon.png',
    },
    plugins: [
      'expo-router',
      'expo-updates',
      [
        'expo-notifications',
        { icon: './assets/notification-icon.png', color: '#8B5CF6' },
      ],
      [
        'expo-image-picker',
        {
          photosPermission:
            'تحتاج كوكب إذن الوصول للصور لتحديث صورة الملف الشخصي.',
        },
      ],
    ],
    updates: {
      url: `https://u.expo.dev/${process.env.EAS_PROJECT_ID ?? 'YOUR_PROJECT_ID'}`,
    },
    runtimeVersion: {
      policy: 'appVersion',
    },
    experiments: {
      typedRoutes: true,
    },
    extra: {
      apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000',
      eas: {
        projectId: process.env.EAS_PROJECT_ID ?? 'YOUR_PROJECT_ID',
      },
    },
  },
};
