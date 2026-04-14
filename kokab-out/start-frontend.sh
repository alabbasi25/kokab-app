#!/bin/bash
# start-frontend.sh — تشغيل Expo فقط (Session منفصل)
ROOT="$(cd "$(dirname "$0")" && pwd)"
APP="$ROOT/kokab-app"
[ ! -f "$APP/.env" ] && cp "$APP/.env.example" "$APP/.env"
[ ! -d "$APP/node_modules" ] && cd "$APP" && npm install
cd "$APP" && npx expo start
