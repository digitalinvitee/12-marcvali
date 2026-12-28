/* ============================================================================
   აქ იცვლება ყველაფერი, რაც შენს ბიზნესს ეხება. სხვა ფაილის შეცვლა არ გჭირდება.
   This is the only file the owner edits.

   ყურადღება: ეს ფაილი საჯაროა, მას ნებისმიერი ვიზიტორი ხედავს.
   აქ არასდროს ჩაწერო: service_role / sb_secret_... გასაღები, პაროლი, აქტივაციის კოდი.

   სანამ ველში YOUR_... წერია, საიტი მას შეუვსებლად თვლის და მომხმარებელს არ აჩვენებს.
   ============================================================================ */
window.CONFIG = {
  /* ---- პროდუქტი ---- */
  year: 2027,
  price: 27,                 // ეკრანზე ნაჩვენები ფასი. შეკვეთის ფასი ბაზიდან მოდის (ცხრილი products); თუ ცვლი, ორივეგან შეცვალე
  currency: '₾',
  url: 'https://digitalinvitee.github.io/12-marcvali/',

  /* ---- საბანკო რეკვიზიტები ---- */
  bank: {
    holder: 'YOUR_ACCOUNT_HOLDER_NAME',
    accounts: [
      { bank: { ka: 'საქართველოს ბანკი', en: 'Bank of Georgia' }, iban: 'YOUR_BOG_IBAN' },
      { bank: { ka: 'თიბისი ბანკი', en: 'TBC Bank' }, iban: 'YOUR_TBC_IBAN' }
    ]
  },

  /* ---- კონტაქტი ---- */
  contact: {
    instagram: 'YOUR_INSTAGRAM_URL',      // მაგ. https://www.instagram.com/…/
    whatsapp: 'YOUR_WHATSAPP_NUMBER',     // მხოლოდ ციფრები, ქვეყნის კოდით: 9955…
    email: 'YOUR_SUPPORT_EMAIL'
  },

  /* ---- Supabase ---- ეს ორი მნიშვნელობა საჯაროა და აქ უნდა იყოს (docs/SUPABASE_SETUP.md, ნაბიჯი 4) */
  supabase: {
    url: 'YOUR_SUPABASE_URL',             // https://xxxxxxxx.supabase.co
    key: 'YOUR_SUPABASE_PUBLISHABLE_KEY'  // sb_publishable_… ან ძველი anon გასაღები
  }
};
