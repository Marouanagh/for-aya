// ─────────────────────────────────────────────────────────────
//  Everything Aya reads lives in this file.
//  Lines marked  TODO  are placeholders: replace them with your own words.
// ─────────────────────────────────────────────────────────────

export const content = {
  her: 'Aya',
  me: 'Marouane', // TODO: the name your character goes by

  intro: ['Hi Aya…', 'I made you something.'],

  // Scene 2: one entry per line; the letter writes itself line by line.
  letter: [
    'Dear Aya,', // keep
    'We started in the same city, and somehow ended up with a whole sea between us.', // TODO
    'You never stay in one place for long, and I never really move, so I learned to love you from wherever you happen to be that week.', // TODO
    'Distance has a funny way of showing what is real, and every call with you is the realest part of my day.', // TODO
    'Happy birthday. I hope this year finally puts us in the same place.', // TODO
    '— Marouane', // TODO
  ],

  // Scene 3: one card per tap. icon: tetouan | phone | plane | suitcase | heart
  story: [
    { icon: 'tetouan', date: 'where it started', title: 'Tetouan', text: 'Same city, same streets. We just had not met yet.' }, // TODO
    { icon: 'phone', date: 'that one night', title: 'the call that would not end', text: 'We said "five more minutes" for about six hours.' }, // TODO
    { icon: 'plane', date: 'the first visit', title: 'Paris, finally', text: 'All those screens, and then you were just there.' }, // TODO
    { icon: 'suitcase', date: 'every single week', title: 'Aya, the traveller', text: 'Tetouan, Rabat, Marrakesh, Germany… You never sit still, and I never move. It works somehow.' },
  ],

  game: {
    from: 'Paris',
    to: 'Tetouan',
    // Aya's pin "keeps travelling" on the map bar before it settles on `to`.
    herStops: ['Rabat?', 'Marrakesh?', 'Germany?', 'Tetouan ♡'],
    secret: 'However far you wander, you are always the place I am running to. (secret message, TODO)', // TODO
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
    nextMeeting: '2027-02-14T12:00:00', // TODO: your next meeting date (local time)
    hugText: 'A hug for you, from Aya ♡', // what the "send me a hug" button sends
    whatsapp: '', // TODO optional: your number in international format, digits only (e.g. 33612345678)
  },
};
