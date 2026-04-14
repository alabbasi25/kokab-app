# كوكب — Kokab App

تطبيق زوجي متكامل مبني بـ Expo + React Native + Firebase.

---

## 🚀 البناء عبر EAS (Firebase Studio / Expo EAS)

### المتطلبات
- Node.js 18+
- `npm install -g eas-cli`
- حساب على [expo.dev](https://expo.dev)

### الخطوات

**1. ربط المشروع بـ EAS:**
```bash
cd kokab-app
eas init --id YOUR_EAS_PROJECT_ID
```
> استبدل `YOUR_PROJECT_ID` في `app.config.js` بالـ ID الحقيقي

**2. رفع المتغيرات السرية:**
```bash
# عدّل .env بالقيم الحقيقية أولاً
bash setup-eas-secrets.sh
```

**3. بناء APK:**
```bash
eas build --platform android --profile preview
```

**4. بناء AAB للـ Production:**
```bash
eas build --platform android --profile production
```

---

## ⚙️ متغيرات البيئة المطلوبة

انظر `.env.example` — أو ارفعها كـ EAS Secrets:

| المتغير | الوصف |
|---------|-------|
| `EXPO_PUBLIC_FIREBASE_API_KEY` | Firebase API Key |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | Firebase Project ID |
| `EXPO_PUBLIC_API_URL` | رابط Backend (Render/Railway/...) |
| `EAS_PROJECT_ID` | معرف مشروع EAS |

---

## 🖥️ تشغيل الـ Backend

```bash
cd kokab-backend
npm install
npm run dev
```

انظر `kokab-backend/.env.example` للمتغيرات المطلوبة.
