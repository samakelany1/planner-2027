# بلانر 2027

واجهة عربية RTL لمخطط سنوي لعام 2027 مبنية باستخدام React وVite وFirebase.

## التشغيل محليًا

1. ثبتي Node.js (الإصدار 20 أو أحدث).
2. انسخي `.env.example` إلى `.env.local` وضعي إعدادات Firebase Web App.
3. نفذي `npm install` ثم `npm run dev`.

## Firebase

- Authentication: فعّلي Email/Password وGoogle.
- Firestore: أنشئي قاعدة بيانات في Production mode.
- تُحفظ بيانات كل مستخدمة في `users/{uid}/planner/current`.
- تأكدي من نشر قواعد Firestore التي تقصر الوصول على صاحب الحساب:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, create, update, delete: if request.auth != null && request.auth.uid == userId;
      match /{document=**} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}
```

إعدادات Firebase الخاصة بتطبيق الويب ليست Service Account credentials. لا تضعي أي Service Account key أو مفاتيح خادم في مستودع عام.

## ملاحظات

- تسجيل الدخول بالبريد الإلكتروني وكلمة المرور وGoogle مدعوم.
- تسجيل Apple مخفي مؤقتًا حتى إكمال إعداد Apple Developer وFirebase.
- لا توجد مدفوعات أو اشتراكات Plus مفعّلة بعد؛ الواجهة تعرض الميزة كقريبًا.
