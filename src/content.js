// ─────────────────────────────────────────────────────────────
//  Everything Aya reads lives in this file.
//  Lines marked  TODO  are placeholders: replace them with your own words.
// ─────────────────────────────────────────────────────────────

export const content = {
  her: 'Aya',
  me: 'Marouane', // TODO: the name your character goes by

  intro: ['Hi Aya…', 'I made you something.'],

  // Scene 2: one entry per line; the letter writes itself line by line.
  // Write **bold** for bold. Emojis are fine. Each entry is one paragraph,
  // written word by word on screen.
  letter: [
    'My dear **Aya** 💌,',
    'We grew up in the same city, **Tetouan** 🏔️, walked the same streets, and somehow we have still never met. Life put a whole sea 🌊 between us, and yet not one day passes without you in my heart.',
    'You are always somewhere new: Rabat, Marrakesh, and that week in **Witzenhausen** 🇩🇪, only a few hundred kilometres from me. So close, and yet so far. Wherever you are, that is where my thoughts go.',
    'You sent me a bracelet that says **دل‌آرا** 💫, and that is exactly what you are to me: the one who makes my heart beautiful.',
    'One day soon the screens will disappear ✈️, and I will finally get to hold your hand for the very first time. Then it will just be **us**, married, in **Paris** 🗼, living the wonderful life that is waiting for us. 💍',
    'Happy birthday, my love 🎂❤️',
    '— Marouane',
  ],
 // TODO: tweak the wording, keep the **bold** and emojis you like


  // Scene 3: one card per tap. icon: tetouan | bracelet | phone | plane | suitcase | heart
  story: [
    { icon: 'tetouan', date: 'where it started', title: 'Tetouan', text: 'Same city, same streets, and we still have not met. One day we will, I promise.' },
    { icon: 'bracelet', date: 'my birthday', title: 'دل‌آرا', text: 'Your bracelet, "del-ārā": the one who adorns the heart. It has not left my wrist.' }, // spelling confirmed
    { icon: 'plane', date: 'that week in Germany', title: 'Witzenhausen', text: 'About 600 km from Paris. So close, and yet so far.' },
    { icon: 'suitcase', date: 'every single week', title: 'Aya, the traveller', text: 'Tetouan, Rabat, Marrakesh, Witzenhausen… You never sit still, and I never move. It works somehow.' },
  ],

  game: {
    from: 'Paris',
    to: 'Tetouan',
    // Aya's pin "keeps travelling" on the map bar before it settles on `to`.
    herStops: ['Rabat?', 'Marrakesh?', 'Witzenhausen?', 'Tetouan ♡'],
    // the proposal at the end of the game
    question: 'Aya, will you marry me? 💍',
    secret: 'However far you wander, you are always the place I am running to. Let\'s make Paris our home, together, forever.',
    yes: ['yes ♡', 'yes, obviously ♡'],
    afterYes: 'Then Paris is waiting for us ♡',
  },

  cake: { title: 'Happy birthday, Aya', candles: 5 },

  // Scene 6: one note per tap.
  reasons: [
    'You make a train station sound like an adventure.', // TODO, all of these
    'You send me photos of every city so I can travel with you.',
    'You laugh at my jokes before I even finish them.',
    'You still sound like home, even from Germany.',
    'You remember the small things I say once and forget about.',
    'You are brave about new places in a way I am not.',
    'You make long calls feel short.',
    'You are the first person I want to tell everything to.',
    'You are kind to people who will never know it.',
    'You somehow make Tetouan, Rabat and Marrakesh all feel like the same home.',
    'You put up with my stationary life.',
    'You are you, which is honestly the main reason.',
  ],

  finale: {
    route: 'Paris → wherever you are this week',
    km: 'about 1,600 km apart', // Paris to Tetouan, straight line; Rabat ~1,800, Marrakesh ~2,100
    line: '0 km in my heart.',
    nextMeeting: '2027-02-14T12:00:00', // TODO: the day you finally meet (local time)
    countdownLabel: 'until we finally meet',
    hugText: 'A hug for you, from Aya ♡', // what the "send me a hug" button sends
    whatsapp: '', // TODO optional: your number in international format, digits only (e.g. 33612345678)
  },
};
