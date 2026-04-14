#!/bin/bash
# ═══════════════════════════════════════════════════════════
# start-dev.sh — تشغيل Kokab بجلستين منفصلتين (tmux)
# الاستخدام: bash start-dev.sh
# ═══════════════════════════════════════════════════════════

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
BLUE='\033[0;34m'; CYAN='\033[0;36m'; NC='\033[0m'

clear
echo -e "${CYAN}"
echo "  ██╗  ██╗ ██████╗ ██╗  ██╗ █████╗ ██████╗ "
echo "  ██║ ██╔╝██╔═══██╗██║ ██╔╝██╔══██╗██╔══██╗"
echo "  █████╔╝ ██║   ██║█████╔╝ ███████║██████╔╝"
echo "  ██╔═██╗ ██║   ██║██╔═██╗ ██╔══██║██╔══██╗"
echo "  ██║  ██╗╚██████╔╝██║  ██╗██║  ██║██████╔╝"
echo "  ╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚═════╝ "
echo -e "${NC}${GREEN}       🌟 Kokab Dev Launcher${NC}"
echo "════════════════════════════════════════════"

ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND="$ROOT/kokab-backend"
APP="$ROOT/kokab-app"

# ── التحقق من Node 18+ ─────────────────────────────────────
NODE_VER=$(node -v 2>/dev/null | cut -d'v' -f2 | cut -d'.' -f1)
if [ -z "$NODE_VER" ] || [ "$NODE_VER" -lt 18 ]; then
  echo -e "${RED}❌ Node.js 18+ مطلوب. نسختك: $(node -v 2>/dev/null || echo 'غير مثبت')${NC}"
  exit 1
fi
echo -e "${GREEN}✅ Node.js $(node -v)${NC}"

# ── فحص backend .env ──────────────────────────────────────
if [ ! -f "$BACKEND/.env" ]; then
  echo -e "${YELLOW}⚠️  kokab-backend/.env غير موجود — إنشاء نسخة من المثال${NC}"
  cp "$BACKEND/.env.example" "$BACKEND/.env"
  echo -e "${RED}❗ عدّل kokab-backend/.env وأضف:${NC}"
  echo -e "   FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, GEMINI_API_KEY"
  echo ""
fi

# ── فحص app .env ──────────────────────────────────────────
if [ ! -f "$APP/.env" ]; then
  echo -e "${YELLOW}⚠️  kokab-app/.env غير موجود — إنشاء نسخة من المثال${NC}"
  cp "$APP/.env.example" "$APP/.env"
  echo -e "${RED}❗ عدّل kokab-app/.env وأضف قيم Firebase Web Config${NC}"
  echo ""
fi

# ── تثبيت الحزم إن لزم ────────────────────────────────────
if [ ! -d "$BACKEND/node_modules" ]; then
  echo -e "${BLUE}📦 تثبيت حزم Backend...${NC}"
  cd "$BACKEND" && npm install
fi
if [ ! -d "$APP/node_modules" ]; then
  echo -e "${BLUE}📦 تثبيت حزم App...${NC}"
  cd "$APP" && npm install
fi

echo ""
echo "════════════════════════════════════════════"

# ── tmux أو terminal منفصل ────────────────────────────────
if command -v tmux &>/dev/null; then
  echo -e "${GREEN}🖥️  تشغيل بـ tmux (جلستان منفصلتان)${NC}"
  echo ""

  SESSION="kokab-dev"
  tmux kill-session -t "$SESSION" 2>/dev/null

  # إنشاء session جديد
  tmux new-session -d -s "$SESSION" -n "backend" -x 220 -y 50

  # Backend في النافذة الأولى
  tmux send-keys -t "$SESSION:backend" "cd '$BACKEND' && echo '🚀 Backend starting...' && npm run dev" Enter

  # Frontend في نافذة ثانية
  tmux new-window -t "$SESSION" -n "frontend"
  tmux send-keys -t "$SESSION:frontend" "sleep 3 && cd '$APP' && echo '📱 Expo starting...' && npx expo start" Enter

  # تفعيل نافذة الـ frontend
  tmux select-window -t "$SESSION:frontend"

  echo -e "${CYAN}════════════════════════════════════════════${NC}"
  echo -e "${GREEN}✅ جلسة tmux تعمل: ${YELLOW}kokab-dev${NC}"
  echo ""
  echo -e "  للتبديل بين الجلستين:"
  echo -e "  ${CYAN}tmux attach -t kokab-dev${NC}"
  echo -e "  ${YELLOW}Ctrl+B then 0${NC}  → Backend logs"
  echo -e "  ${YELLOW}Ctrl+B then 1${NC}  → Expo / Frontend"
  echo -e "  ${YELLOW}Ctrl+B then d${NC}  → Detach (إبقاء كل شيء يعمل)"
  echo ""
  echo -e "  لإيقاف كل شيء: ${RED}tmux kill-session -t kokab-dev${NC}"
  echo -e "${CYAN}════════════════════════════════════════════${NC}"
  echo ""

  tmux attach -t "$SESSION"

else
  # بدون tmux — تشغيل في terminal منفصل أو في الخلفية
  echo -e "${YELLOW}⚠️  tmux غير مثبت — تشغيل Backend في الخلفية${NC}"
  echo -e "${BLUE}   لتثبيت tmux: sudo apt install tmux  أو  pkg install tmux (Termux)${NC}"
  echo ""

  echo -e "${GREEN}🚀 تشغيل Backend → http://localhost:3000${NC}"
  cd "$BACKEND" && npm run dev > /tmp/kokab-backend.log 2>&1 &
  BACKEND_PID=$!

  sleep 4
  if kill -0 $BACKEND_PID 2>/dev/null; then
    echo -e "${GREEN}✅ Backend يعمل (PID: $BACKEND_PID) — السجلات: /tmp/kokab-backend.log${NC}"
  else
    echo -e "${RED}❌ Backend فشل:${NC}"
    cat /tmp/kokab-backend.log
    exit 1
  fi

  echo ""
  echo -e "${GREEN}📱 تشغيل Expo...${NC}"
  echo -e "${YELLOW}   امسح QR Code بتطبيق Expo Go${NC}"
  echo "════════════════════════════════════════════"

  cleanup() { kill $BACKEND_PID 2>/dev/null; echo -e "\n${YELLOW}👋 تم إيقاف كل الخدمات${NC}"; }
  trap cleanup EXIT INT TERM

  cd "$APP" && npx expo start
fi
