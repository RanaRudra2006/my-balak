# बालक मंडल App — चालू करने का तरीका

**चाहिए:** एक computer, Node.js (LTS), internet, और मुफ़्त accounts: supabase.com और expo.dev.

नीचे Part 1–3 से पूरा app चलने लगेगा। Automatic WhatsApp (Part 4) बाद में भी जोड़ सकते हैं।

## Part 1 — Database (Supabase)
1. supabase.com पर **New project** बनाएँ (Region: Mumbai)।
2. **SQL Editor** में `supabase/schema.sql` का पूरा text paste करके **Run**।
3. **Authentication → Sign In / Providers** में **Allow new users to sign up** बंद करें।
4. **Authentication → Users → Add user** से अपना email और password बनाएँ (**Auto Confirm User** चालू)।
5. SQL Editor में अपना email डालकर Run करें (आप पहले admin बन जाएँगे):
   ```sql
   insert into public.members (user_id, email, role)
   select id, email, 'admin' from auth.users where email = 'aapka@email.com';
   ```
6. Terminal में, इस folder के अंदर (access देने वाला server code):
   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase functions deploy manage-members
   ```
`YOUR_PROJECT_REF` आपके project URL `https://XXXX.supabase.co` का `XXXX` है।

## Part 2 — App तैयार करना
`balak-app` folder के **बाहर** से चलाएँ:
```bash
npx create-expo-app@latest my-balak --template blank-typescript
```
फिर `balak-app` की ये चीज़ें `my-balak` में copy करें (पुरानी files पर replace करें):
`App.tsx`, `app.json`, `eas.json`, `src/`, `public/`, `assets/icon.png`, `.env.example`, `supabase/`

```bash
cd my-balak
npx expo install @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill base64-arraybuffer expo-image-picker expo-notifications expo-sms react-native-safe-area-context react-dom react-native-web @expo/metro-runtime
```
`.env.example` की copy बनाकर नाम `.env` रखें, और उसमें Supabase का **Project URL** और **anon public key** डालें (Project Settings → API Keys)।
`service_role` key कभी भी app में न डालें।

## Part 3 — Mobile में install

**Android (APK):**
```bash
npx eas-cli login
npx eas-cli build -p android --profile preview
```
Build पूरा होने पर link मिलेगा। उसे phone में खोलकर APK install करें। यही link दूसरों को भेजें। वे install करके आपके दिए email/password से login करेंगे।

**iPhone (या बिना APK):**
```bash
npx expo export -p web
npx eas-cli deploy --prod
```
मिले हुए link को Safari में खोलें → Share → **Add to Home Screen**।
ध्यान दें: web version में birthday notification नहीं आती। असली iPhone app के लिए Apple Developer account (paid) चाहिए।

## Part 4 — Automatic WhatsApp messages
इसके लिए **Meta WhatsApp Business Platform (Cloud API)** चाहिए। इसमें हर message के पैसे लग सकते हैं।

1. developers.facebook.com पर Business app बनाएँ, WhatsApp जोड़ें, अपना number register करें।
2. **WhatsApp Manager → Message templates** में दो templates बनाएँ (Language: **Hindi**), और Meta की approval का इंतज़ार करें:
   - `balak_birthday` : `प्रिय {{1}}, आपको जन्मदिन की बहुत-बहुत शुभकामनाएँ! खूब खुश रहें। 🎂`
   - `balak_saturday` : `जय श्री कृष्ण {{1}}! याद रखें, बाल सभा में ज़रूर आइए। धन्यवाद।`

   शनिवार का message आप अपने हिसाब से बदलें (`{{1}}` = बच्चे का नाम)। WhatsApp के लिए माता-पिता की सहमति लें।
3. Secrets डालें और deploy करें (`CRON_SECRET` में कोई लंबा random password):
   ```bash
   npx supabase secrets set WHATSAPP_TOKEN=... WHATSAPP_PHONE_ID=... CRON_SECRET=...
   npx supabase functions deploy send-messages --no-verify-jwt
   ```
   Token के लिए **permanent (System User) token** लें; test token जल्दी बंद हो जाता है।
4. `supabase/cron.sql` में project ref और वही secret डालकर SQL Editor में Run करें।

Messages रोज़ सुबह 9 बजे check होते हैं। क्या गया और क्या fail हुआ, यह **Admin** tab में दिखता है।

## रोज़ का इस्तेमाल
| काम | कहाँ |
|---|---|
| बालक जोड़ना | Dashboard → **+ बालक जोड़ें** |
| Edit / Delete | बालक के नाम पर दबाएँ |
| Call / WhatsApp / SMS | बालक के card पर |
| Attendance | **Attendance** tab → नाम पर tick → **Save** |
| किसी को access देना या हटाना | **Admin** tab |

**General panel** (सिर्फ देखना) वाले लोग list, details और attendance देख सकते हैं और call/message कर सकते हैं, पर कुछ बदल नहीं सकते।

## ध्यान रखें
- यह बच्चों का निजी data है। Access सिर्फ भरोसेमंद लोगों को दें।
- Birthday notification उस phone पर आती है जहाँ app install है और notification allow है। नया data आने के लिए app बीच-बीच में खोलें।
- Supabase का free project लंबे समय तक इस्तेमाल न हो तो pause हो सकता है।
