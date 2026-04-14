# 🌟 Kokab — دليل الإعداد الكامل

## المتطلبات الأساسية
- Node.js 18 أو أحدث
- npm 9+
- Expo Go مثبّت على هاتفك (من App Store أو Google Play)
- حساب Firebase (مجاني)

---

## 1️⃣ إعداد Firebase

### أ) إنشاء المشروع
1. اذهب إلى [Firebase Console](https://console.firebase.google.com)
2. أنشئ مشروعاً جديداً
3. فعّل **Authentication** → Email/Password
4. فعّل **Firestore Database** (ابدأ بـ test mode)

### ب) Firebase Web Config (للتطبيق)
1. Project Settings → General → Your apps → Add app → Web
2. انسخ القيم إلى `kokab-app/.env`:
```env
EXPO_PUBLIC_FIREBASE_API_KEY=AIzaSy...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123
```

### ج) Firebase Admin (للـ Backend)
1. Project Settings → Service Accounts → Generate new private key
2. انسخ القيم إلى `kokab-backend/.env`:
```env
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

---

## 2️⃣ إعداد Gemini AI
1. اذهب إلى [Google AI Studio](https://aistudio.google.com/app/apikey)
2. أنشئ API Key جديد
3. أضفه في `kokab-backend/.env`:
```env
GEMINI_API_KEY=AIzaSy...
```

---

## 3️⃣ تشغيل التطبيق

### الطريقة الأولى: tmux (موصى بها — جلستان منفصلتان)
```bash
# تثبيت tmux (مرة واحدة)
sudo apt install tmux        # Linux/WSL
pkg install tmux             # Termux

# تشغيل كل شيء
bash start-dev.sh
```

**التنقل في tmux:**
- `Ctrl+B ثم 0` → Backend logs
- `Ctrl+B ثم 1` → Expo Frontend
- `Ctrl+B ثم d` → Detach (يبقى كل شيء يعمل)
- `tmux attach -t kokab-dev` → العودة للجلسة

### الطريقة الثانية: terminal منفصل لكل خدمة
```bash
# Terminal 1 — Backend
bash start-backend.sh

# Terminal 2 — Frontend (بعد أن يعمل البيكاند)
bash start-frontend.sh
```

### الطريقة الثالثة: يدوياً
```bash
# Terminal 1
cd kokab-backend && npm install && npm run dev

# Terminal 2
cd kokab-app && npm install && npx expo start
```

---

## 4️⃣ فتح التطبيق
- امسح QR Code الظاهر في Terminal 2 بتطبيق **Expo Go**
- أو اضغط `a` لفتح Android Emulator، `i` لـ iOS Simulator

---

## 🔐 Firestore Security Rules (مهم قبل الإنتاج)
في Firebase Console → Firestore → Rules، انسخ هذا:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /couples/{coupleId} {
      allow read, write: if request.auth != null &&
        (resource.data.user1Id == request.auth.uid ||
         resource.data.user2Id == request.auth.uid);
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

---

## 🏗️ هيكل المشروع
```
kokab-fixed/
├── start-dev.sh          ← تشغيل الكل بـ tmux
├── start-backend.sh      ← Backend فقط
├── start-frontend.sh     ← Frontend فقط
├── kokab-backend/        ← Express + Firebase Admin + Gemini
│   ├── src/app.ts        ← نقطة البداية
│   ├── src/routes/       ← 18 route
│   ├── src/socket/       ← Socket.io handlers
│   ├── src/services/     ← Gemini + FCM
│   ├── .env              ← متغيرات البيئة (عدّلها!)
│   └── nodemon.json      ← إعداد الـ dev server
└── kokab-app/            ← Expo React Native
    ├── app/              ← Expo Router screens
    ├── components/       ← UI components
    ├── lib/firebase.ts   ← Firebase JS SDK
    ├── store/            ← Zustand stores
    ├── .env              ← متغيرات البيئة (عدّلها!)
    └── assets/           ← PNG placeholders (استبدلها بصور حقيقية)
```

---

## 🐛 المشاكل الشائعة

| المشكلة | الحل |
|--------|------|
| `Firebase: No Firebase App '[DEFAULT]'` | تحقق من قيم `.env` في `kokab-app` |
| `Unauthorized: Invalid token` | تأكد أن `FIREBASE_PROJECT_ID` في Backend صحيح |
| `Network request failed` | تأكد أن Backend يعمل على port 3000 |
| خطأ CORS | أضف IP هاتفك أو استخدم `*` في `.env` backend |
| الخط لا يظهر | `expo start --clear` لمسح الكاش |

