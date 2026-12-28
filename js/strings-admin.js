/* The words of the admin panel (admin.html), in both languages. They are apart from js/strings.js, because no customer ever needs them. */
window.ADMIN = {
  ka: {
    title: 'მართვა', doc: '12 მარცვალი · მართვა', other: 'EN', otherLang: 'English', back: 'აპლიკაციაში დაბრუნება', out: 'გასვლა', cancel: 'დახურვა', loading: 'იტვირთება…', again: 'განახლება', working: 'ერთი წამით…',
    setup: 'ბაზა ჯერ არ არის მიერთებული. შეავსე js/config.js ფაილში supabase-ის ველები. ინსტრუქცია: docs/SUPABASE_SETUP.md.',
    signIn: { lead: 'შედი იმ ელფოსტით, რომელსაც მართვის უფლება აქვს.', email: 'ელფოსტა', send: 'გამომიგზავნე კოდი', sent: mail => `კოდი გამოგზავნილია: ${mail}`, code: 'ექვსნიშნა კოდი', go: 'შესვლა', change: 'სხვა ელფოსტა' },
    denied: { title: 'ამ ანგარიშს მართვის უფლება არ აქვს.', lead: mail => `შესული ხარ როგორც ${mail}. უფლებას მხოლოდ მფლობელი ანიჭებს, ბაზიდან. ინსტრუქცია: docs/ADMIN_SETUP.md.` },
    errors: { net: 'პასუხი არ მოვიდა. შეამოწმე ინტერნეტი და სცადე ხელახლა.', session: 'სესია დასრულდა. შედი თავიდან.', denied: 'ამ მოქმედების უფლება არ გაქვს.', busy: 'ძალიან ბევრი ცდა იყო. ცოტა ხანში სცადე.', code: 'კოდი არასწორია ან ვადა გაუვიდა.', email: 'შეამოწმე ელფოსტის მისამართი.', other: 'ვერ შესრულდა. განაახლე გვერდი და სცადე ხელახლა.', changed: 'ეს შეკვეთა უკვე შეიცვალა. სია განახლდა.' },
    tabs: { overview: 'ჯამი', orders: 'შეკვეთები', customers: 'წვდომა', codes: 'კოდები' },
    overview: {
      revenue: 'დადასტურებული შემოსავალი', revenueWhy: 'მხოლოდ აქ დადასტურებული გადახდები. ცალკე გაყიდული კოდები ამ თანხაში არ შედის.',
      users: 'რეგისტრირებული მომხმარებელი', active: 'აქტიური წვდომა', pending: 'გადახდის მოლოდინში', saidPaid: 'მათ შორის წერს, რომ გადაიხადა', confirmed: 'დადასტურებული გადახდა', available: 'გამოუყენებელი კოდი', redeemed: 'გააქტიურებული კოდი',
      private: 'მომხმარებლების სურვილები და დღიური აქ არ ჩანს.'
    },
    search: 'ელფოსტა ან გადახდის ნომერი', find: 'ძებნა', none: 'აქ ჯერ არაფერია.', notFound: 'ვერაფერი მოიძებნა.', latest: 'ნაჩვენებია ბოლო 60. დანარჩენი ძებნით იპოვე.',
    orders: {
      views: { pending: 'მოლოდინში', confirmed: 'დადასტურებული', all: 'ყველა' },
      status: { pending: 'გადახდას ელოდება', confirmed: 'დადასტურებულია', cancelled: 'გაუქმებულია', refunded: 'თანხა დაბრუნდა' },
      saidPaid: at => `წერს, რომ გადაიხადა: ${at}`, created: at => `შეიქმნა: ${at}`, gift: 'საჩუქარი', noEmail: 'ანგარიში წაშლილია',
      opened: 'წვდომა გახსნილია.', waits: 'წვდომა ამ ელფოსტით პირველივე შესვლისას გაიხსნება.', closed: 'წვდომა დახურულია.', codeOut: n => `გაცემულია კოდი №${n}, ჯერ გამოუყენებელი.`, codeUsed: n => `კოდი №${n} გააქტიურებულია.`,
      confirm: 'გადახდის დადასტურება', cancel: 'შეკვეთის გაუქმება', newCode: 'ახალი კოდი', refund: 'თანხა დაბრუნდა',
      confirmWhy: (sum, ref) => `ჯერ ბანკში ნახე: მოვიდა თუ არა ${sum} დანიშნულებით ${ref}.`,
      account: 'ჩამოვიდა, გაუხსენი ანგარიში', accountWhy: mail => `${mail} შევა თავისი ელფოსტით. კოდი არ დასჭირდება.`, code: 'ჩამოვიდა, მომეცი კოდი', codeWhy: 'კოდს შენ თვითონ გაუგზავნი.',
      already: 'ამ ადამიანს წვდომა უკვე აქვს. თუ მეორე ცალი იყიდა, აირჩიე კოდი.',
      cancelWhy: ref => `${ref} აღარ დადასტურდება. მომხმარებელი ახალ შეკვეთას შექმნის.`, newCodeWhy: 'ძველი კოდი აღარ იმუშავებს.', refundWhy: 'წვდომა დაიხურება, თანხა კი შემოსავალს გამოაკლდება. თანხას ბანკიდან შენ თვითონ აბრუნებ.',
      used: 'კოდი უკვე გამოყენებულია, ამიტომ ახლის შექმნა არ შეიძლება.', done: 'გადახდა დადასტურდა.', cancelled: 'შეკვეთა გაუქმდა.', refunded: 'შეკვეთა დაბრუნებულად მოინიშნა.'
    },
    code: { title: n => `აქტივაციის კოდი №${n}`, once: 'კოდი მხოლოდ ახლა ჩანს. დააკოპირე, სანამ დახურავ.', copy: 'კოდის კოპირება', message: 'მზა წერილის კოპირება', copied: 'დაკოპირდა.' },
    letter: (code, url) => `გამარჯობა! შენი „12 მარცვლის“ აქტივაციის კოდია:\n${code}\n\nგახსენი ${url}, აირჩიე „უკვე მაქვს კოდი“, შედი ელფოსტით და ჩაწერე კოდი. კოდი ერთხელ გამოიყენება.`,
    customers: {
      access: { active: 'წვდომა გახსნილია', revoked: 'წვდომა დახურულია', none: 'წვდომა არ აქვს' }, source: { order: ref => `გადახდა ${ref || ''}`, code: n => `კოდი №${n || ''}`, admin: () => 'გახსნა ადმინმა' }, since: at => `რეგისტრაცია: ${at}`,
      revoke: 'წვდომის დახურვა', restore: 'წვდომის აღდგენა', open: 'წვდომის გახსნა', revokeWhy: mail => `${mail} თავის წელს ვეღარ გახსნის. ჩანაწერები არ წაიშლება და აღდგენისას დაბრუნდება.`, restoreWhy: mail => `${mail} ისევ გახსნის თავის წელს.`, openWhy: mail => `${mail} მიიღებს წვდომას გადახდის გარეშე. შემოსავალში არ აისახება.`,
      revoked: 'წვდომა დაიხურა.', restored: 'წვდომა გაიხსნა.'
    },
    codes: {
      lead: 'კოდები ერთხელ გამოჩნდება. შემდეგ მათ ვერავინ წაიკითხავს, შენც ვერ, ამიტომ ფაილი მაშინვე შეინახე.', make: n => `${n} კოდის შექმნა`, makeWhy: n => `შეიქმნება ${n} ახალი კოდი და ჩამოიტვირთება CSV ფაილი. შეინახე ის საიმედო ადგილას და არ ატვირთო GitHub-ზე.`,
      ready: (n, a, b) => `მზადაა ${n} კოდი: №${a}–№${b}.`, download: 'CSV ფაილის ჩამოტვირთვა', saved: 'ფაილი ჩამოიტვირთა. გახსენი და შეამოწმე, სანამ ამ გვერდს დახურავ.', forget: 'ფაილი შენახული მაქვს', forgetWhy: 'კოდები ეკრანიდან გაქრება და მათი ხელახლა ჩამოტვირთვა ვეღარ მოხერხდება.', counts: (a, r) => `გამოუყენებელი: ${a}<br>გააქტიურებული: ${r}`,
      lostWhy: 'პასუხი არ მოვიდა. კოდები შეიძლება მაინც შეიქმნა, მაგრამ მათ ვეღარავინ ნახავს. ეს უსაფრთხოა: უბრალოდ სცადე ხელახლა.'
    }
  },
  en: {
    title: 'Admin', doc: '12 Grapes · Admin', other: 'ქარ', otherLang: 'ქართული', back: 'Back to the app', out: 'Sign out', cancel: 'Close', loading: 'Loading…', again: 'Refresh', working: 'One moment…',
    setup: 'The database is not connected yet. Fill in the supabase fields in js/config.js. Instructions: docs/SUPABASE_SETUP.md.',
    signIn: { lead: 'Sign in with the email that has admin rights.', email: 'Email', send: 'Send me a code', sent: mail => `The code was sent to ${mail}`, code: 'Six-digit code', go: 'Sign in', change: 'Another email' },
    denied: { title: 'This account has no admin rights.', lead: mail => `You are signed in as ${mail}. Only the owner can give this right, from the database. Instructions: docs/ADMIN_SETUP.md.` },
    errors: { net: 'There was no answer. Check your connection and try again.', session: 'Your session has ended. Sign in again.', denied: 'You are not allowed to do this.', busy: 'Too many tries. Please wait a little.', code: 'The code is wrong or too old.', email: 'Please check the email address.', other: 'It did not work. Refresh the page and try again.', changed: 'This order has already changed. The list was refreshed.' },
    tabs: { overview: 'Overview', orders: 'Orders', customers: 'Access', codes: 'Codes' },
    overview: {
      revenue: 'Confirmed revenue', revenueWhy: 'Only payments confirmed here. Codes you sell separately are not part of this sum.',
      users: 'Registered users', active: 'Active access', pending: 'Waiting for payment', saidPaid: 'Of these, say they have paid', confirmed: 'Confirmed payments', available: 'Unused codes', redeemed: 'Redeemed codes',
      private: 'Wishes and journals of customers are never shown here.'
    },
    search: 'Email or payment number', find: 'Search', none: 'Nothing here yet.', notFound: 'Nothing was found.', latest: 'The latest 60 are shown. Use the search for the rest.',
    orders: {
      views: { pending: 'Waiting', confirmed: 'Confirmed', all: 'All' },
      status: { pending: 'Waiting for payment', confirmed: 'Confirmed', cancelled: 'Cancelled', refunded: 'Refunded' },
      saidPaid: at => `Says they have paid: ${at}`, created: at => `Created: ${at}`, gift: 'Gift', noEmail: 'The account was deleted',
      opened: 'Access is open.', waits: 'Access opens the first time they sign in with this email.', closed: 'Access is closed.', codeOut: n => `Code No. ${n} was given out and is not used yet.`, codeUsed: n => `Code No. ${n} was redeemed.`,
      confirm: 'Confirm payment', cancel: 'Cancel order', newCode: 'New code', refund: 'Mark as refunded',
      confirmWhy: (sum, ref) => `First look at your bank: did ${sum} arrive with the reference ${ref}?`,
      account: 'It arrived, open their account', accountWhy: mail => `${mail} signs in with this email. They need no code.`, code: 'It arrived, give me a code', codeWhy: 'You send the code yourself.',
      already: 'This person already has access. If they bought a second one, choose the code.',
      cancelWhy: ref => `${ref} can no longer be confirmed. The customer can make a new order.`, newCodeWhy: 'The old code will stop working.', refundWhy: 'Access is closed and the sum is taken out of the revenue. You return the money yourself, from the bank.',
      used: 'The code was already used, so a new one cannot be made.', done: 'The payment is confirmed.', cancelled: 'The order is cancelled.', refunded: 'The order is marked as refunded.'
    },
    code: { title: n => `Activation code No. ${n}`, once: 'The code is visible only now. Copy it before you close this.', copy: 'Copy the code', message: 'Copy a ready message', copied: 'Copied.' },
    letter: (code, url) => `Hello! Here is your activation code for 12 Grapes:\n${code}\n\nOpen ${url}, choose “I Have a Code”, sign in with your email and enter the code. It can be used once.`,
    customers: {
      access: { active: 'Access is open', revoked: 'Access is closed', none: 'No access' }, source: { order: ref => `Payment ${ref || ''}`, code: n => `Code No. ${n || ''}`, admin: () => 'Opened by an admin' }, since: at => `Registered: ${at}`,
      revoke: 'Close access', restore: 'Restore access', open: 'Open access', revokeWhy: mail => `${mail} will no longer be able to open their year. Nothing they wrote is deleted; it comes back when you restore access.`, restoreWhy: mail => `${mail} will be able to open their year again.`, openWhy: mail => `${mail} gets access without a payment. It is not counted as revenue.`,
      revoked: 'Access is closed.', restored: 'Access is open.'
    },
    codes: {
      lead: 'Codes are shown once. After that nobody can read them, not even you, so save the file right away.', make: n => `Create ${n} codes`, makeWhy: n => `${n} new codes will be created and a CSV file will be downloaded. Keep it in a safe place and never upload it to GitHub.`,
      ready: (n, a, b) => `${n} codes are ready: No. ${a}–${b}.`, download: 'Download the CSV file', saved: 'The file was downloaded. Open and check it before you close this page.', forget: 'I have saved the file', forgetWhy: 'The codes will disappear from the screen and cannot be downloaded again.', counts: (a, r) => `Unused: ${a}<br>Redeemed: ${r}`,
      lostWhy: 'There was no answer. The codes may have been created, but nobody will ever see them. That is safe: just try again.'
    }
  }
};
