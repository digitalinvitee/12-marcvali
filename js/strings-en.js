/* All user-facing copy in English: the same keys as js/strings.js. */
COPY.en = {
  brand: '12 Grapes', docTitle: `12 Grapes · ${CONFIG.year}`,
  back: 'Back', cancel: 'Cancel', nav: 'Main navigation', soundOn: 'Turn the music on', soundOff: 'Turn the music off', otherLang: 'ქართული', otherLangShort: 'ქარ', me: 'My account',
  problems: {
    unavailable: 'This browser does not allow saving. Your notes cannot be kept.', corrupt: 'The copy on this device was damaged and has been set aside.', newer: 'This data was made by a newer version and will not be changed.'
  },
  product: `Your manifesto for ${CONFIG.year}`,
  promise: 'Your wishes will not stay behind on New Year’s Eve.',
  months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  status: { empty: 'Not written yet', draft: 'Draft', none: 'Wished', progress: 'On its way', done: 'Came true' },
  tabs: { home: 'Home', wishes: 'Wishes', journal: 'Journal', profile: 'Profile' },

  night: {
    title: ['On the most magical', 'night of the year...'], lead: ['12 grapes. 12 wishes.', 'A year you create yourself.'], table: 'Slip under the table',
    scene: 'New Year’s Eve: snowy Tbilisi and the Mtatsminda funicular through the window, a candle burning on the sill'
  },
  table: {
    title: 'It is only you here.', lead: ['For one moment, forget everything.', 'Think about the thing', 'you want most of all.'], go: 'Let’s begin',
    scene: 'Under the table: an old carpet, a porcelain plate of grapes and a lantern with a burning candle'
  },
  sealed: { title: 'All twelve are here.', lead: 'Touch a grape and remember.' },
  lentils: {
    title: ['Your 12 wishes', 'are ready.'], lead: 'Now it is time to seal them.', why: 'Run a finger through the lentils, or simply touch the button. Once sealed, the original words of a wish no longer change.', go: 'Seal with lentils', scene: 'Run a finger through the lentils'
  },
  ending: { title: ['The wishes are made.', 'Now it all begins.'], lead: ['Your wishes will stay here.', 'Come back whenever you need a reminder of where you are going.'], share: 'Share that you made your wishes' },

  gate: {
    title: ['Your grapes', 'are waiting.'], lead: `12 wishes, 12 months and your own private space for all of ${CONFIG.year}.`,
    buy: `Unlock Your ${CONFIG.year} —\u00a0${CONFIG.price}\u00a0GEL`, code: 'I Have a Code', signIn: 'Sign In', inside: 'What is inside?',
    revoked: 'Access for this account is paused. Your notes have not been deleted. Write to us and we will sort it out.',
    setup: 'Signing in and buying are not switched on yet.', lost: ['No connection.', 'Your notes are safe in your account. Check the internet and try again.'], again: 'Try again', support: 'Write to us'
  },
  signIn: {
    title: 'Enter your space', lead: 'Write your email and we will send you a six-digit code. You do not need a password.', leadCode: 'Your email first: the activation code will belong to your account for good.', leadBuy: 'Sign in with the same email you gave with the order.',
    email: 'Email', emailHint: 'name@example.com', send: 'Send me a code', sending: 'Sending…',
    codeTitle: 'Check your email', codeLead: mail => `A six-digit code was sent to ${mail}`, code: 'The code from the email', check: 'Sign in', checking: 'Checking…',
    resend: 'Send the code again', resendIn: s => `Send again in ${s} seconds`, resent: 'A new code is on its way.', other: 'Use another email',
    nothing: 'No email? Look in Spam or Promotions. A code works for 10 minutes, and only the latest one counts.',
    badEmail: 'Please check the email address.', badCode: 'The code is wrong or too old. Check it or ask for a new one.', busy: 'Too many attempts. Wait a few minutes and try again.', net: 'No connection. Check the internet and try again.', failed: 'That did not work. Please try again.',
    ended: 'Your session has ended. Sign in again, your notes are in your account.', agree: 'By signing in you agree to the', privacy: 'privacy terms'
  },
  activate: {
    title: `Open your ${CONFIG.year}`, lead: 'Write your activation code. The grape ripens with every letter.', code: 'Activation code', go: 'Open', checking: 'Opening…', noCode: 'I do not have a code yet',
    once: 'A code is used once. After that you only need your email.',
    done: [`Your ${CONFIG.year}`, 'is open.'], doneLead: 'Now sit down quietly and think.', start: 'Let’s begin',
    says: {
      format: 'The code is not complete. It looks like this: GRAPE-XXXX-XXXX-XXXX-XXXX', reference: 'This is a payment reference, not an activation code. You get the code after your transfer has been checked.', invalid: 'We could not find this code. Please check that it is written correctly.', used: 'This code has already been used. If it was you, sign in with the same email.',
      wait: 'Too many attempts. Try again in 15 minutes.', already: 'Your year is already open. This code was not used up, you can give it to someone.'
    }
  },
  buy: {
    title: `12 Grapes ${CONFIG.year}`, lead: 'One payment. No subscription and no automatic charges.', gift: 'I am buying a gift', giftWhy: 'You will get a code to give to anyone you like.',
    email: 'Your email', emailWhy: 'You will open your year with this address.', next: 'Payment details', making: 'One moment…',
    steps: 'How to get access', how: ['Transfer the amount to one of the accounts.', 'Write only your reference as the payment description.', 'Tell us that you have paid. We check it and send you an activation code, or open your access.'],
    amount: 'Amount', reference: 'Payment reference', referenceWhy: 'Write it as the payment description, so that we can find your transfer.', holder: 'Account holder', copyIban: 'Copy account number', copyReference: 'Copy reference', copied: 'Copied.',
    missing: 'The account number has not been added yet.', noAccounts: 'Bank details will be added soon. Please write to us before you transfer.',
    paid: 'I have paid', paidSaid: 'Thank you. We check every transfer by hand, and you get access as soon as we see it. This button does not open anything by itself.', contact: 'Write to us', whatsapp: 'WhatsApp', instagram: 'Instagram', mail: 'Email',
    message: ref => `Hello! I have paid for 12 Grapes ${CONFIG.year}. My reference is ${ref}.`, noContact: 'A contact address will be added soon.',
    confirmed: 'Your payment is confirmed.', confirmedAccount: 'Sign in with the email you gave with the order and your year will open.', confirmedCode: 'Your activation code has been sent or is about to arrive.', check: 'Check now', still: 'The payment is not confirmed yet.', another: 'New order', cancelled: 'This order was cancelled.',
    closed: 'Sales are closed right now.', wait: 'Too many orders. Please try later.'
  },
  offer: {
    lead: 'Your wishes, always with you.',
    features: [
      ['moon', 'A magical New Year’s Eve', 'The window, slipping under the table, grapes and lentils.'], ['wishes', 'Twelve personal wishes', 'One grape and one month for each.'], ['board', 'A board of dreams', 'All your wishes together, always at hand.'],
      ['steps', 'Small steps', 'A wish turns into small things you can do.'], ['book', 'A journal', 'Quiet thoughts, without obligation.'], ['growth', 'Progress', 'See what has changed and what came true.'], ['hourglass', 'The story of your year', 'In December you will look back on the whole way.']
    ],
    honest: 'Manifestation here is a symbolic practice for reflection, attention and motivation. It does not guarantee results. Your own steps take you forward.', full: `Full access for ${CONFIG.year}`, once: ['One payment.', 'No automatic renewal.'], yours: `Your ${CONFIG.year} is already open.`
  },
  account: {
    title: 'My account', open: `Access for ${CONFIG.year} is open.`, none: `Access for ${CONFIG.year} is not open yet.`, saved: 'My notes', language: 'Language', gift: `Give ${CONFIG.year} as a gift`, privacy: 'Privacy', admin: 'Admin panel',
    out: 'Sign out', outWhy: 'Your notes stay in your account and are removed from this device.', outLost: n => `${n} ${n === 1 ? 'change has' : 'changes have'} not reached your account yet. If you sign out now, ${n === 1 ? 'it' : 'they'} will be lost. Better to wait for the internet.`, outAnyway: 'Sign out anyway',
    remove: 'Delete my account', removeWhy: `Every wish, every note and your access for ${CONFIG.year} will be deleted for good. This cannot be undone, and the activation code cannot be used again. If you like, download a copy first.`, removeType: mail => `To confirm, write your email: ${mail}`, removeGo: 'Delete for good', removed: 'The account has been deleted.'
  },
  sync: {
    clean: 'Everything is saved in your account.', saving: 'Saving to your account…', waiting: 'Your changes are on this device and not in your account yet. They will be sent by themselves when the internet is back.', error: 'Your account did not accept one change. The text is on this device. Try again or write to us.',
    here: 'Saved on this device only. It will go to your account when the internet is back.', keptHere: n => `${n} / 12 wishes on this device`, retry: 'Try now', sign: 'State of saving'
  },
  old: {
    title: 'This browser holds older notes', lead: found => `${found.wishes} wishes and ${found.entries} notes. They were kept without an account, so they may belong to someone else.`, why: 'If they are yours, we only fill the empty places. Nothing that is already in your account will change.',
    take: 'They are mine, bring them', leave: 'Not mine, leave them', taken: told => `Brought over: ${told.wishes} wishes and ${told.entries} notes.${told.left ? ` ${told.left} stayed behind because their place was already taken.` : ''}`,
    drop: 'Delete the old copy', dropWhy: 'The older notes will be deleted from this browser. What was brought into your account stays.', dropped: 'The old copy has been deleted.', section: 'Older notes'
  },
  privacy: {
    title: 'Privacy', lead: 'A wish is personal. Here is what is kept and who can see it, in plain words.',
    parts: [
      ['What we keep', 'Your email, your name (if you write it), wishes, steps, journal, language and order details. We never ask for a card or a bank password.'],
      ['Where it is kept', 'In a protected database run for us by Supabase. Your device keeps a copy too, so that it opens without internet. Signing out removes that copy.'],
      ['Who can see it', 'Another customer can never see your notes: the database forbids it. The admin panel does not show wishes or journals. Notes are not end-to-end encrypted, so the owner of the database technically has access to them. We do not read them or pass them on.'],
      ['What does not happen', 'No advertising, no analytics, no tracking. Your wishes are not sent anywhere except to your own account.'],
      ['Security', 'To stop people guessing codes we keep attempts for a short time: about a day, with the address in a disguised form.'],
      ['Your right', 'At any time you can download everything or delete your account for good. The record of an order stays for the books, but without your email.']
    ], contact: 'Questions?'
  },

  bunch: {
    title: ['12 grapes.', '12 wishes.'], lead: 'Touch a grape and make a wish.', months: ['Every grape has its month.', 'Your wishes have the whole year.'], rest: 'You can make the other wishes later.', of: n => `${n} / 12 wishes`,
    label: 'A bunch of twelve grapes', state: { empty: 'no wish yet', draft: 'started, not saved yet', saved: 'wish saved', done: 'wish came true' }
  },
  wish: {
    questions: [
      { ask: ['What would you wish for a new beginning?'] }, { ask: ['What would you ask of love?'], loose: true }, { ask: ['What change do you dream of?'] }, { ask: ['What do you want to start but have not dared to yet?'], loose: true },
      { ask: ['What would make you happier?'] }, { ask: ['Where would you like to find yourself?'], loose: true }, { ask: ['Which dream do you most want to come true?'] }, { ask: ['What would you wish for yourself?'] },
      { ask: ['What would you like to achieve?'] }, { ask: ['What do you want to bring into your life?'] }, { ask: ['What do you want to be grateful for at the end of the year?'], loose: true }, { ask: ['If everything were possible,', 'what would you wish for?'] }
    ],
    anything: 'Or simply wish for whatever your heart wants.', label: 'My wish', hint: 'Write your wish...', addStep: 'Add a first step', step: 'My first step', stepHint: 'What could you do for this wish?',
    save: 'Save and go on', saveLast: 'Save the last wish', saveEdit: 'Save changes', skip: 'Skip', bunch: 'My grapes', empty: 'Make a wish first.', failed: 'The wish could not be saved. Try again.', retry: 'Try again', kept: n => `${n} / 12 wishes saved`
  },
  milestones: { 1: 'Your first wish is with you.', 6: 'Six wishes made already.', 11: 'One more wish to go.', 12: 'All twelve wishes are saved.' },
  resume: { action: 'Go on wishing', draft: 'Go on from where you stopped.', all: 'My twelve wishes' },
  complete: { title: ['All twelve wishes', 'are with you.'], lead: ['Twelve grapes.', 'Twelve wishes.', 'One year to make them true.'], action: 'Golden rain', review: 'Look through my wishes' },
  review: { title: 'My wishes', lead: 'Touch a wish if you want to change something.', pending: 'Unsaved change' },
  sample: ['Spend more time with my family', 'Start learning a new language', 'Travel to the mountains', 'Make a small project of my own', 'Take care of my health', 'See the sea in summer', 'Learn one piece on the piano', 'Set up my own corner to work in', 'Read the books I kept putting off', 'Save for something important', 'Be calmer with myself', 'Gather my friends around one table'],

  home: {
    greeting: { morning: 'Good morning', day: 'Hello', evening: 'Good evening' }, title: `My ${CONFIG.year}`, kept: n => [`${n} / 12`, 'wishes saved'], done: n => [`${n}`, n === 1 ? 'wish came true' : 'wishes came true'], whole: ['All twelve wishes', 'are with you.'],
    first: 'Make the first wish', blank: 'Begin with one grape. The others can wait.', next: 'My next step', choose: 'Choose the wish of the month', review: 'Look back on your year', write: 'New journal entry'
  },
  focus: {
    title: 'Wish of the month', ask: 'Which wish do you want to come closer to this month?', choose: 'Choose a wish', open: 'See the wish', change: 'Change the wish of the month', add: 'Add a step', keep: 'Keep this wish', none: 'No wish of the month',
    soon: `${CONFIG.year} is still ahead, but you can already choose.`, turned: month => `A new month has begun: ${month}. Go on with the same wish?`, done: 'This wish has already come true. Choose another one if you like.', any: 'Choose any of them. The month is only a symbol.',
    step: 'Next step', chosen: 'chosen', pick: 'Make it the wish of the month', drop: 'No longer the wish of the month'
  },
  thoughts: ['Great wishes begin with small steps.', 'You can come closer to your dream today, too.', 'Your wishes have their own time.', 'Notice what has already worked out.', 'Sometimes one small decision is enough to begin.', 'Remember why you made this wish.', 'Not everything has to happen in one day.', 'Find some time for yourself today.', 'What would make you happy today, even a little?', 'Rest is part of the way, too.', 'A wish may change. You change, too.', 'Whom would you tell about your dream today?', 'One sentence is a good entry, too.', 'What will you remember of today?'],

  list: { title: 'My wishes', bunch: 'Bunch', list: 'List', view: 'How to look', write: 'Make a wish', hidden: 'The text is hidden', steps: (done, all) => `${done} / ${all} steps`, tap: 'Touch a grape to open its wish.' },
  detail: {
    title: 'My wish', born: 'Wished on', sealed: 'The wish is sealed and its words no longer change.', edit: 'Change the wish', pending: 'A change you started has not been saved yet.', now: 'Where I am now', first: 'My first step', steps: 'Small steps', stepsHint: 'One small step is enough. You may also leave it empty.',
    newStep: 'New step', add: 'Add', change: 'Change the step', save: 'Save', remove: 'Delete', removed: 'The step was deleted.', notes: 'My notes', notesHint: 'What do you think about this wish now?', auto: 'Saves by itself', kept: 'Saved',
    journal: 'From the journal', write: 'Write about this wish in the journal', done: 'My wish came true', cameTrue: 'It came true', editDone: 'Change the day or the memory', undo: 'It has not come true yet', undone: 'Taken back. Your memory is kept.'
  },
  fulfil: { title: 'Did your wish come true?', lead: 'This day is truly worth remembering.', date: 'When did it come true?', how: 'How did your wish come true?', hint: 'Keep this special memory...', yes: 'It came true!', no: 'Not yet', later: 'Choose today or an earlier day.', real: 'A dream became real.', go: 'Go on', editTitle: 'That special day', editSave: 'Save', editNo: 'Cancel' },

  journal: {
    title: 'My journal', add: 'New entry', empty: 'The small stories of your year will be kept here.', first: 'Write the first entry', page: 'Entry',
    prompts: { thanks: 'What am I grateful for today?', joy: 'What made me happy today?', step: 'What step did I take towards my wish?', keep: 'What do I want to remember?' },
    ideas: 'If you do not know where to begin', text: 'Entry', hint: 'Write whatever you like...', date: 'Date', wish: 'Which wish is it about?', noWish: 'None', save: 'Save', emptyText: 'Write at least one word.', badDate: 'Choose a date.', saved: 'The entry is saved.', failed: 'The entry could not be saved. The text stays here, try again.',
    draft: 'Unfinished entry', pending: 'Unsaved change', remove: 'Delete the entry', dropDraft: 'Delete the draft', removed: 'The entry was deleted.', monthly: 'Monthly page', months: 'Monthly pages', older: 'Older entries'
  },
  monthly: { before: 'Previous month', after: 'Next month', wish: 'The wish of this month', noWish: 'This month has no wish yet. You can write anyway.', action: 'One small thing I did', actionHint: 'Even a very small one', closer: 'What brought you closer to your wish?', remember: 'What will you remember of this month?', optional: 'Optional', calm: 'You do not have to write every day. Come back when you feel like it.', empty: 'Write at least one sentence.', saved: 'Last saved' },
  undo: 'Undo',

  profile: {
    title: 'My space', name: 'My name', nameHint: 'optional', nameWhy: 'Only for the greeting.', nameKept: 'Saved', facts: ['wishes saved', 'came true'], comfort: 'The way I like it', sound: 'Music and sounds', calm: 'Less motion', calmSystem: 'Your device already asks for less motion.', hide: 'Hide the words of my wishes', hideWhy: 'The home page and the list will show only the months.',
    data: 'My data', where: 'Your wishes and notes are kept in your account. Sign in with the same email on another phone and you will find them there. You can also download a copy.', open: 'The copy holds your wishes and notes as plain text. Whoever opens the file can read everything.',
    save: 'Download a copy', load: 'Restore a copy', loadTitle: 'Restore this copy?', loadGo: 'Restore', loaded: 'The copy was restored.', fill: file => `The file holds ${file.wishes} wishes and ${file.entries} notes. Only what your account does not have yet will be added. Nothing already written will change.`,
    bad: 'This file is not a copy of 12 Grapes. Nothing was changed.', newer: 'This copy was made by a newer version. Nothing was changed.', more: 'More', year: 'The story of my year', board: 'Board of dreams', share: 'Share', wall: 'Phone wallpaper', intro: 'See New Year’s Eve again', about: 'About 12 Grapes', account: 'My account', boardLead: 'Look, remember, go on.', boardAll: 'All wishes', wallLines: ['Wish it. See it.', 'Do it.'],
    wallWhy: 'If you choose nothing, the wallpaper is made without any private words. Others may see the wishes you choose on your screen.', wallMax: 'A wallpaper holds up to 4 wishes.', wallMake: 'Make and download the wallpaper',
    test: 'For testing', testWhy: 'This part is visible only on your own computer, not on the website. It fills the empty grapes with sample wishes.', sample: 'Fill with samples', restart: 'Start over', restartWhy: 'The grapes will be emptied. A copy of the current notes is downloaded as a file, so that you can restore it.'
  },
  share: {
    title: 'Share the mood', lead: 'The card does not show your wishes or notes.', which: 'What the card says', cards: { you: ['I have made my wishes.', 'Have you?'], year: ['12 wishes.', '365 days.', `My ${CONFIG.year}.`] },
    withName: 'Add my name', invite: 'Make a wish, too.', send: 'Share', save: 'Download the picture', copy: 'Copy the link', copied: 'The link was copied.', wait: 'The card is being made, try again in a second.', failed: 'The picture could not be made. Try again.'
  },
  year: {
    title: 'The story of my year', before: `${CONFIG.year} has not begun yet. Your story will gather here little by little.`, during: day => `The year goes on. This is your story up to today, ${day}.`, after: `${CONFIG.year} is over. This was your way.`, facts: ['wishes', 'came true', 'steps taken', 'entries'], empty: 'Your story will begin with the first wish.',
    days: 'Days that stayed', firstWish: 'The first wish', sealed: 'The wishes were sealed', firstEntry: 'The first journal entry', came: 'Came true', true: 'What came true', nothing: 'Nothing yet. Everything has its time.', memories: 'What I remember'
  },
  backup: { load: 'Add from a copy', failed: 'The copy could not be read. Check the file and try again.', last: day => `Last copy: ${day}`, never: 'You have not saved a copy yet.' },
  pwa: {
    title: `Keep your ${CONFIG.year} close`, lead: 'Add 12 Grapes to your home screen and come back to your wishes all year long.', add: 'Add to my phone', later: 'Later', browser: 'Go on in the browser', free: 'Adding the app is free.',
    added: 'Your app is on the home screen now.', addedHint: 'Open 12 Grapes from the home screen or go on here.', goOn: 'Go on', iosTitle: 'Add to the home screen',
    ios: ['Open this page in Safari.', 'Tap the share button.', 'Choose Add to Home Screen.', 'If you see Open as Web App, turn it on.', 'Tap Add and open 12 Grapes from your home screen.'], iosHint: 'On newer iPhones the share button may be inside the menu with three dots. If you do not see Add to Home Screen, scroll the list down.',
    android: ['Open the page in Chrome.', 'Tap the menu in the upper right corner.', 'Choose Install app or Add to Home screen.', 'Confirm.'], androidHint: 'In another browser this button may have a slightly different name. Some browsers only make a shortcut that opens the site in the ordinary browser.',
    open: 'To add the app to your phone, open this page in Safari or Chrome.', insideIos: 'Copy the link, open Safari and paste it into the address bar. In some apps the menu also has an item that opens the browser.', insideAndroid: 'Copy the link, open Chrome and paste it into the address bar. In some apps the menu also has an item that opens the browser.',
    chrome: 'Open in Chrome', otherStore: 'Your wishes are in your account. Sign in with the same email in the new browser and everything will be there.', picture: 'Safari: the share button at the bottom of the screen, then Add to Home Screen',
    desk: 'On a computer you can add the app from Chrome or Edge with the install sign in the address bar. To add it to a phone, open this link there.', copyLink: 'Copy the link',
    after: 'When you open the app for the first time you may need to sign in again. Use the same email and your wishes will be there. You will not need the activation code.',
    section: '12 Grapes on my phone', ready: 'The app is ready to be used without internet.', preparing: 'The app is still getting ready to be used without internet.', offline: 'You are working without internet.', needsNet: 'This needs an internet connection.',
    update: 'An update is available.', updateGo: 'Update', check: 'Check for an update', newest: 'You have the latest version.'
  },
  saveFailed: 'Saving did not work. Do not close this page and try again. The storage of the browser may be full or private mode may be on.'
};
window.T = COPY[document.documentElement.lang] || COPY.ka;
