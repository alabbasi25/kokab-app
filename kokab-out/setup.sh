#!/bin/bash
# ═══════════════════════════════════════════════════════════
# setup.sh — إعداد مشروع Kokab في Termux
# الاستخدام: bash setup.sh
# ═══════════════════════════════════════════════════════════

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
BLUE='\033[0;34m'; CYAN='\033[0;36m'; NC='\033[0m'

ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND="$ROOT/kokab-backend"
APP="$ROOT/kokab-app"

echo -e "${CYAN}══════════════════════════════════════════${NC}"
echo -e "${CYAN}  🌟 Kokab Setup — konai-34cde${NC}"
echo -e "${CYAN}══════════════════════════════════════════${NC}"

# ── 1. التحقق من Node 18+ ──────────────────────────────────
echo -e "\n${BLUE}[1/5] التحقق من Node.js...${NC}"
NODE_VER=$(node -v 2>/dev/null | cut -d'v' -f2 | cut -d'.' -f1)
if [ -z "$NODE_VER" ] || [ "$NODE_VER" -lt 18 ]; then
  echo -e "${RED}❌ يلزم Node.js 18+${NC}"
  echo -e "${YELLOW}   في Termux: pkg install nodejs${NC}"
  exit 1
fi
echo -e "${GREEN}✅ Node.js $(node -v)${NC}"

# ── 2. إعداد Backend .env ──────────────────────────────────
echo -e "\n${BLUE}[2/5] إعداد ملف .env للـ Backend...${NC}"
if [ ! -f "$BACKEND/.env" ]; then
  cp "$BACKEND/.env.example" "$BACKEND/.env"
  echo -e "${YELLOW}⚠️  تم نسخ .env.example → .env${NC}"
  echo -e "${YELLOW}   عليك إضافة القيم الحقيقية في:${NC}"
  echo -e "${YELLOW}   $BACKEND/.env${NC}"
else
  echo -e "${GREEN}✅ .env موجود${NC}"
fi

# ── 3. تثبيت حزم Backend ──────────────────────────────────
echo -e "\n${BLUE}[3/5] تثبيت حزم Backend...${NC}"
cd "$BACKEND" && npm install
echo -e "${GREEN}✅ Backend packages جاهزة${NC}"

# ── 4. بناء Backend TypeScript ────────────────────────────
echo -e "\n${BLUE}[4/5] بناء Backend...${NC}"
cd "$BACKEND" && npm run build
if [ $? -ne 0 ]; then
  echo -e "${RED}❌ فشل البناء — راجع الأخطاء${NC}"
  exit 1
fi
echo -e "${GREEN}✅ Backend مبني في dist/${NC}"

# ── 5. تثبيت حزم App ──────────────────────────────────────
echo -e "\n${BLUE}[5/5] تثبيت حزم App...${NC}"
cd "$APP" && npm install
echo -e "${GREEN}✅ App packages جاهزة${NC}"

echo ""
echo -e "${GREEN}══════════════════════════════════════════${NC}"
echo -e "${GREEN}  ✅ الإعداد مكتمل!${NC}"
echo -e "${GREEN}══════════════════════════════════════════${NC}"
echo ""
echo -e "${CYAN}الخطوات التالية:${NC}"
echo -e "  1. عدّل ملف ${YELLOW}kokab-backend/.env${NC} بالقيم الحقيقية"
echo -e "  2. شغّل التطبيق: ${YELLOW}bash start-dev.sh${NC}"
echo -e "  3. للبناء APK:   ${YELLOW}bash build-apk.sh${NC}"
echo ""
