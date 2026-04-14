#!/bin/bash
# ═══════════════════════════════════════════════════════════
# install-termux.sh — نسخ المشروع وتجهيزه في Termux
# الاستخدام: bash install-termux.sh
# المسار الهدف: ~/projects/kokab-fixed-2
# ═══════════════════════════════════════════════════════════

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
BLUE='\033[0;34m'; CYAN='\033[0;36m'; NC='\033[0m'

SRC="/sdcard/Download/kokab-fixed-2"
DEST="$HOME/projects/kokab-fixed-2"

echo -e "${CYAN}══════════════════════════════════════════${NC}"
echo -e "${CYAN}  🌟 Kokab — نسخ المشروع إلى Termux${NC}"
echo -e "${CYAN}══════════════════════════════════════════${NC}"

# ── التحقق من المصدر ──────────────────────────────────────
if [ ! -d "$SRC" ]; then
  echo -e "${RED}❌ المجلد غير موجود: $SRC${NC}"
  echo -e "${YELLOW}   ضع مجلد kokab-fixed-2 في /sdcard/Download/${NC}"
  exit 1
fi
echo -e "${GREEN}✅ المصدر موجود: $SRC${NC}"

# ── إنشاء مجلد projects ───────────────────────────────────
mkdir -p "$HOME/projects"

# ── نسخ المشروع ───────────────────────────────────────────
echo -e "${BLUE}📋 نسخ المشروع...${NC}"
rm -rf "$DEST"
cp -r "$SRC" "$DEST"
echo -e "${GREEN}✅ تم النسخ إلى: $DEST${NC}"

# ── تحويل أذونات الملفات ──────────────────────────────────
chmod +x "$DEST"/*.sh 2>/dev/null

# ── تثبيت الأدوات في Termux إن لزم ────────────────────────
echo -e "\n${BLUE}🔧 التحقق من الأدوات...${NC}"

if ! command -v node &>/dev/null; then
  echo -e "${YELLOW}تثبيت Node.js...${NC}"
  pkg install -y nodejs
fi
echo -e "${GREEN}✅ Node.js $(node -v)${NC}"

if ! command -v git &>/dev/null; then
  pkg install -y git
fi

# ── تشغيل الإعداد ─────────────────────────────────────────
echo ""
cd "$DEST" && bash setup.sh
