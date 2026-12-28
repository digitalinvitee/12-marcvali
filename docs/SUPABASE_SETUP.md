# ნაბიჯი 1. Supabase: ანგარიშები და ბაზა

Supabase ინახავს მომხმარებლების ანგარიშებს, სურვილებს და შეკვეთებს. ამ გვერდს დაახლოებით ერთი საათი სჭირდება. მიჰყევი რიგით.

ღილაკების სახელები ინგლისურადაა, როგორც Supabase-ში წერია. თუ მენიუში სახელი ოდნავ შეცვლილია, მსგავსი მოძებნე.

## 1. რომელი ანგარიშები გჭირდება

| სერვისი | რისთვის | მისამართი |
|---|---|---|
| GitHub | საიტი უკვე აქ არის | github.com |
| Supabase | ბაზა და შესვლა | supabase.com |
| Brevo **ან** Resend | ექვსნიშნა კოდის წერილების გაგზავნა | brevo.com, resend.com |

Brevo აირჩიე, თუ საკუთარი დომენი არ გაქვს: ერთი გამგზავნი მისამართის დადასტურება საკმარისია. Resend-ს საკუთარი დომენი სჭირდება. `github.io` მისამართიდან წერილის გაგზავნა შეუძლებელია.

## 2. პროექტის შექმნა

1. შედი supabase.com-ზე და დააჭირე **New project**.
2. Name: `12-grapes`.
3. Database Password: დააჭირე **Generate a password** და პაროლი საიმედო ადგილას შეინახე. საიტს ის არ სჭირდება. არავის გაუგზავნო.
4. Region: `Central EU (Frankfurt)`.
5. დააჭირე **Create new project** და დაელოდე.

ეს პროექტი მხოლოდ „12 მარცვლისთვის“ გამოიყენე. ბაზის ფაილი მასში პაროლით შესვლას მთლიანად თიშავს.

> **უფასო გეგმა მხოლოდ ცდისთვის ვარგა.** უმოქმედო უფასო პროექტი ჩერდება და სარეზერვო ასლები არ აქვს. გაყიდვის დაწყებამდე გადადი **Pro** გეგმაზე.

## 3. ბაზის შექმნა

1. მარცხნივ გახსენი **SQL Editor**, შემდეგ **New query**.
2. გახსენი ფაილი [`DATABASE_SETUP.sql`](DATABASE_SETUP.sql), მონიშნე ყველაფერი და დააკოპირე.
3. ჩასვი რედაქტორში და დააჭირე **Run**.
4. უნდა გამოჩნდეს `Success. No rows returned`.

თუ Supabase გაგაფრთხილებს, რომ მოთხოვნა რაღაცას შლის (`destructive`), ეს ნორმალურია: ფაილი ძველ წესებს შლის და ახლიდან ქმნის. ცხრილებს და ჩანაწერებს არ ეხება. ფაილის მეორედ გაშვება უსაფრთხოა.

## 4. საიტის დაკავშირება

1. Supabase-ში გახსენი **Project Settings → Data API** და დააკოპირე **Project URL** (`https://….supabase.co`).
2. გახსენი **Project Settings → API Keys** და დააკოპირე **Publishable key** (`sb_publishable_…`).
3. GitHub-ზე გახსენი [`js/config.js`](../js/config.js), დააჭირე ფანქარს და შეავსე:

```js
supabase: {
  url: 'https://შენი-პროექტი.supabase.co',
  key: 'sb_publishable_…'
}
```

ეს ორი მნიშვნელობა საჯაროა და აქ უნდა იყოს: მომხმარებლების მონაცემებს ბაზის წესები იცავს და არა ამ გასაღების დამალვა.

> **არასდროს ჩაწერო** საიტის ფაილში `sb_secret_…` ან `service_role` გასაღები. ის ყველა დაცვას გვერდს უვლის. საიტს ის არსად სჭირდება, ამიტომ უბრალოდ არსად დააკოპირო.

## 5. წერილების გაგზავნა (SMTP)

ეს ნაბიჯი **აუცილებელია**. Supabase-ის საკუთარი გამგზავნი მხოლოდ ცდისთვისაა: საათში ორ წერილს გზავნის და მხოლოდ შენი გუნდის მისამართებზე.

**Brevo-ში:**

1. შექმენი ანგარიში და გახსენი **Senders, Domains & Dedicated IPs → Senders**. დაამატე შენი მისამართი და დაადასტურე.
2. გახსენი **SMTP & API → SMTP** და დააჭირე **Generate a new SMTP key**.

**Supabase-ში:** გახსენი **Authentication → Emails → SMTP Settings** და ჩართე **Enable custom SMTP**.

| ველი | Brevo | Resend |
|---|---|---|
| Sender email | დადასტურებული მისამართი | მისამართი შენს დომენზე |
| Sender name | `12 Grapes` | `12 Grapes` |
| Host | `smtp-relay.brevo.com` | `smtp.resend.com` |
| Port | `587` | `465` |
| Username | Brevo-ს SMTP Login | `resend` |
| Password | SMTP key | API key |

SMTP პაროლი **მხოლოდ აქ** იწერება. GitHub-ზე არა.

ბოლოს შეამოწმე Brevo-ს დღიური ლიმიტი. უფასო გეგმა საახალწლო ღამისთვის შეიძლება არ გეყოს: ერთი შესვლა ერთი წერილია.

## 6. ექვსნიშნა კოდი

1. **Authentication → Sign In / Providers → Email**:
   - **Enable Email provider**: ჩართული.
   - **Confirm email**: ჩართული. ეს აუცილებელია.
   - **Secure email change**: ჩართული.
   - **Email OTP Length**: `6`. ახალ პროექტში შეიძლება `8` ეწეროს.
   - **Email OTP Expiration**: `600` (ათი წუთი).
   - **Save**.
2. სხვა გზები (Phone, Google, Anonymous sign-ins) გამორთული დატოვე.
3. **Authentication → Emails → Templates**. გახსენი [`email/otp.html`](email/otp.html), დააკოპირე მთლიანად და ჩასვი **ორივე** შაბლონში:
   - **Confirm signup**: პირველი შესვლის წერილი;
   - **Magic Link**: ყველა შემდეგი.

   Subject ორივეგან: `{{ .Token }} — შენი კოდი / your code`

   თუ ერთ-ერთს გამოტოვებ, ზოგი მომხმარებელი კოდის ნაცვლად ბმულს მიიღებს და ვერ შევა.
4. **Authentication → URL Configuration → Site URL**: `https://digitalinvitee.github.io/12-marcvali/`

## 7. ლიმიტები

**Authentication → Rate Limits**. SMTP-ის ჩართვის შემდეგ Supabase საათში მხოლოდ **30** წერილს უშვებს. რეკლამის დღეს ეს რამდენიმე წუთში ამოიწურება.

- **Rate limit for sending emails**: მაგალითად `500`, მაგრამ არაუმეტეს იმისა, რასაც Brevo ან Resend გაძლევს.
- დანარჩენი ისე დატოვე.

## 8. შემოწმება

1. გახსენი საიტი, აირჩიე **შესვლა** და ჩაწერე შენი ელფოსტა.
2. ერთ წუთში უნდა მოვიდეს წერილი ექვსნიშნა კოდით. თუ არ ჩანს, ნახე Spam.
3. ჩაწერე კოდი. უნდა გაიხსნას აქტივაციის გვერდი.

| რა ხდება | რა შეამოწმო |
|---|---|
| „შესვლა და შეძენა ჯერ არ არის ჩართული“ | `js/config.js`-ის ორი ველი |
| წერილი არ მოდის | ნაბიჯი 5; Supabase-ში **Logs → Auth** |
| კოდის ნაცვლად ბმული მოვიდა | ნაბიჯი 6.3, ორივე შაბლონი |
| კოდი რვანიშნაა | ნაბიჯი 6.1, OTP Length |
| „ძალიან ბევრი მცდელობა იყო“ | ნაბიჯი 7 |

შემდეგი: [ADMIN_SETUP.md](ADMIN_SETUP.md).

---

წყაროები: [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [ლიმიტები](https://supabase.com/docs/guides/auth/rate-limits), [გასაღებები](https://supabase.com/docs/guides/getting-started/api-keys), [Brevo და Supabase](https://developers.brevo.com/docs/supabase-smtp-integration).
