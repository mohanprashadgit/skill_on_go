# SkillOnGo Setup Guide (Firestore Free + Razorpay + Mail)

All modules work out-of-the-box in **Demo Mode** (using `localStorage`) so you can test everything immediately. To connect live services:

1. Copy `.env.example` to `.env` in `SkillOnGo-React/`.
2. **Firebase Firestore (Free Spark Plan)**:
   - Create a project at https://console.firebase.google.com/
   - Enable **Firestore Database** (start in test mode or set rules for `courses`, `updates`, `registrations`, `enquiries`, `certificates`, `mailLogs`).
   - Register a Web App and copy `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId` into `.env`.
3. **Razorpay Payment Module**:
   - Create a Razorpay account (https://razorpay.com/) and get your **Test Key ID** (`rzp_test_...`) or **Live Key ID** (`rzp_live_...`).
   - Paste it into `VITE_RAZORPAY_KEY_ID` in `.env`.
   - Note: For production signature verification, add a Razorpay webhook or Firebase Cloud Function to verify `razorpay_signature`.
4. **Mail Module (EmailJS Free Tier)**:
   - Create a free account at https://www.emailjs.com/ (200 emails/month free).
   - Connect your Gmail (`skillongoo@gmail.com`) and create a template with variables `{{to_email}}`, `{{to_name}}`, `{{subject}}`, `{{message}}`.
   - Fill `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID`, and `VITE_EMAILJS_PUBLIC_KEY` in `.env`.
5. **Build for Shared Hosting**:
   - Run `npm run build` and upload the contents of `dist/` to `public_html`.
