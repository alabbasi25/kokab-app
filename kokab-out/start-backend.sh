#!/bin/bash
# start-backend.sh — تشغيل Backend فقط (Session منفصل)
ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND="$ROOT/kokab-backend"
[ ! -f "$BACKEND/.env" ] && cp "$BACKEND/.env.example" "$BACKEND/.env"
[ ! -d "$BACKEND/node_modules" ] && cd "$BACKEND" && npm install
cd "$BACKEND" && npm run dev
