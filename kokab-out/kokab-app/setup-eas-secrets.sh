#!/bin/bash
# setup-eas-secrets.sh
# تشغيل هذا السكريبت مرة واحدة لرفع المتغيرات السرية إلى EAS

echo "Setting up EAS secrets for Kokab App..."

# اقرأ من .env
source .env

eas secret:create --scope project --name EXPO_PUBLIC_FIREBASE_API_KEY           --value "$EXPO_PUBLIC_FIREBASE_API_KEY"
eas secret:create --scope project --name EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN       --value "$EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN"
eas secret:create --scope project --name EXPO_PUBLIC_FIREBASE_PROJECT_ID        --value "$EXPO_PUBLIC_FIREBASE_PROJECT_ID"
eas secret:create --scope project --name EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET    --value "$EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET"
eas secret:create --scope project --name EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID --value "$EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID"
eas secret:create --scope project --name EXPO_PUBLIC_FIREBASE_APP_ID            --value "$EXPO_PUBLIC_FIREBASE_APP_ID"
eas secret:create --scope project --name EXPO_PUBLIC_API_URL                    --value "$EXPO_PUBLIC_API_URL"

echo "Done! Run: eas build --platform android --profile preview"
