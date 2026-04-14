#!/bin/bash
# build-apk.sh — بناء APK عبر EAS Build

cd kokab-app

echo "📦 Installing dependencies..."
npm install

echo "🔐 Login to EAS (if not already logged in)..."
eas whoami || eas login

echo "🏗️  Starting EAS Build (Android APK - preview)..."
eas build --platform android --profile preview --non-interactive

echo "✅ Build submitted! Check status at: https://expo.dev"
