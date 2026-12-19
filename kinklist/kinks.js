/*
 * Kink Cards - the deck.
 *
 * Categories show in this order, and items in the order listed. `roles` are
 * the two sides of an item (who does it / who receives it); a category's roles
 * apply to every item in it unless the item names its own. An item with
 * `mutual: true` has one side only, rated as "Into it".
 *
 * `code` is the item's slot in share links, and it is permanent. A new item
 * takes `nextCode` (then bump nextCode). Never reuse or renumber a code, even
 * after deleting an item: old share links decode by code, so a reused code
 * would show someone's old answer under a different item.
 *
 * Retired codes: 50, 51, 53-57, 59, 116 - the roleplay pairs while their columns read
 * "Playing it / With a partner playing it", which never said which role you took.
 * Since 2026-11-03 they are rated Dominant / Submissive under 119-127.
 */
window.KINK_DATA = {
  nextCode: 128,
  categories: [
    {
      id: 'intimacy', name: 'Intimacy & Touch', icon: '♡', roles: ['Giving', 'Receiving'],
      items: [
        { code: 0, id: 'kissing', name: 'Kissing', desc: 'Slow, deep, or everywhere.', mutual: true },
        { code: 1, id: 'cuddling', name: 'Cuddling', desc: 'Holding and being held.', mutual: true },
        { code: 2, id: 'massage', name: 'Massage', desc: 'Oils, hands, taking your time.' },
        { code: 3, id: 'neck', name: 'Neck kisses', desc: 'Lips, breath and a little teeth.' },
        { code: 4, id: 'praise', name: 'Praise', desc: '"Good." "Perfect." "Just like that."' },
        { code: 5, id: 'pet-names', name: 'Pet names', desc: 'Baby, darling, kitten, sir...' },
        { code: 6, id: 'dirty-talk', name: 'Dirty talk', desc: 'Saying exactly what you want.' },
        { code: 7, id: 'teasing', name: 'Teasing', desc: 'Making them wait for it.' },
        { code: 8, id: 'eye-contact', name: 'Eye contact', desc: 'Not looking away.', mutual: true },
        { code: 9, id: 'sensual', name: 'Slow and sensual', desc: 'Candles-and-music pace.', mutual: true },
        { code: 10, id: 'rough', name: 'Rough and intense', desc: 'Hard, fast, breathless.', mutual: true },
        { code: 11, id: 'marks', name: 'Hickeys & marks', desc: 'Something to remember it by.' },
      ],
    },
    {
      id: 'power', name: 'Power & Control', icon: '♛', roles: ['Dominant', 'Submissive'],
      items: [
        { code: 12, id: 'dom-sub', name: 'Dominance & submission', desc: 'One leads, one yields.' },
        { code: 13, id: 'orders', name: 'Orders', desc: 'Telling, and doing as told.' },
        { code: 14, id: 'rules', name: 'Rules & protocols', desc: 'How to speak, sit, ask permission.' },
        { code: 15, id: 'begging', name: 'Begging', desc: 'Asking nicely. Then asking again.' },
        { code: 16, id: 'edging', name: 'Edging', desc: 'Brought close, then stopped.' },
        { code: 17, id: 'orgasm-control', name: 'Orgasm control', desc: 'Only when allowed.' },
        { code: 18, id: 'kneeling', name: 'Kneeling', desc: 'At their feet.' },
        { code: 19, id: 'worship', name: 'Body worship', desc: 'Every inch, with devotion.' },
        { code: 20, id: 'service', name: 'Service', desc: 'Drinks, chores, anything asked.' },
        { code: 21, id: 'brat', name: 'Brat & tamer', desc: 'Pushing back on purpose.', roles: ['Tamer', 'Brat'] },
        { code: 22, id: 'collar', name: 'Collars & ownership', desc: 'Wearing who you belong to.', roles: ['Owner', 'Owned'] },
        { code: 23, id: 'punishment', name: 'Punishments', desc: 'Playful consequences for broken rules.' },
        { code: 24, id: 'humiliation', name: 'Light humiliation', desc: 'Blushing, flustered, teased.' },
        { code: 25, id: 'degradation', name: 'Degradation', desc: 'Harsh words, agreed in advance.' },
      ],
    },
    {
      id: 'bondage', name: 'Bondage & Restraint', icon: '⛓', roles: ['Tying', 'Being tied'],
      items: [
        { code: 26, id: 'cuffs', name: 'Cuffs', desc: 'Wrists, ankles, or both.' },
        { code: 27, id: 'rope', name: 'Rope', desc: 'Ties, harnesses, patterns.' },
        { code: 28, id: 'blindfold', name: 'Blindfolds', desc: 'Every touch a surprise.' },
        { code: 29, id: 'gag', name: 'Gags', desc: 'Words taken away.' },
        { code: 30, id: 'spreader', name: 'Spreader bars', desc: 'Held open and on display.' },
        { code: 31, id: 'tied-bed', name: 'Tied to the bed', desc: 'Spread to the four corners.' },
        { code: 32, id: 'suspension', name: 'Suspension', desc: 'Lifted off the ground in rope.' },
        { code: 33, id: 'wrapping', name: 'Wrapping', desc: 'Cocooned in tape or film.' },
        { code: 34, id: 'held-down', name: 'Being held down', desc: 'Pinned by hands and weight.', roles: ['Holding', 'Held'] },
      ],
    },
    {
      id: 'sensation', name: 'Impact & Sensation', icon: '✶', roles: ['Giving', 'Receiving'],
      items: [
        { code: 35, id: 'spanking', name: 'Spanking', desc: 'By hand, over the knee or bent over.' },
        { code: 36, id: 'paddles', name: 'Paddles', desc: 'Wide, loud, and stinging.' },
        { code: 37, id: 'floggers', name: 'Floggers', desc: 'Many tails, thud or sting.' },
        { code: 38, id: 'crops', name: 'Crops & canes', desc: 'Precise and sharp.' },
        { code: 39, id: 'hair-pulling', name: 'Hair pulling', desc: 'A fistful, a firm tug.' },
        { code: 40, id: 'biting', name: 'Biting', desc: 'Nips to real teeth.' },
        { code: 41, id: 'scratching', name: 'Scratching', desc: 'Nails down the back.' },
        { code: 42, id: 'throat', name: 'Hand on the throat', desc: 'Pressure and possession, not breath control. Talk first.' },
        { code: 43, id: 'wax', name: 'Wax play', desc: 'Warm drips from a low-heat candle.' },
        { code: 44, id: 'temperature', name: 'Ice & temperature', desc: 'Cold, then warm.' },
        { code: 45, id: 'tickling', name: 'Tickling', desc: 'Squirming and laughing.' },
        { code: 46, id: 'nipples', name: 'Nipple play', desc: 'Fingers, mouth, pinches.' },
        { code: 47, id: 'clamps', name: 'Clamps', desc: 'A steady bite that builds.' },
        { code: 48, id: 'sensory', name: 'Sensory deprivation', desc: 'No sight, no sound, just touch.' },
      ],
    },
    {
      id: 'roleplay', name: 'Roleplay & Fantasy', icon: '☾', roles: ['Dominant', 'Submissive'],
      items: [
        { code: 119, id: 'boss', name: 'Boss & assistant', desc: 'Staying late at the office.', roles: ['Boss', 'Assistant'] },
        { code: 120, id: 'doctor', name: 'Doctor & patient', desc: 'A very thorough check-up.', roles: ['Doctor', 'Patient'] },
        { code: 121, id: 'captor', name: 'Captor & captive', desc: 'Caught, kept, and interrogated.', roles: ['Captor', 'Captive'] },
        { code: 122, id: 'pet-play', name: 'Pet play', desc: 'Kittens, pups, ears and tails.', roles: ['Owner', 'Pet'] },
        { code: 123, id: 'primal', name: 'Primal play', desc: 'Chasing, wrestling, instinct.', roles: ['Hunter', 'Prey'] },
        { code: 124, id: 'monsters', name: 'Monsters & creatures', desc: 'Demons, vampires, werewolves.', roles: ['The creature', 'Their human'] },
        { code: 125, id: 'royalty', name: 'Royalty & servant', desc: 'Throne rooms and bowed heads.', roles: ['Royal', 'Servant'] },
        { code: 126, id: 'race-play', name: 'Race play', desc: 'Race as part of a scene or power dynamic, agreed in advance.' },
        { code: 127, id: 'cnc', name: 'Consensual non-consent', desc: 'Negotiated in full ahead of time, with a safeword.', roles: ['Taking', 'Taken'] },
      ],
    },
    {
      id: 'looks', name: 'Looks & Outfits', icon: '✧', roles: ['On me', 'On my partner'],
      items: [
        { code: 61, id: 'lingerie', name: 'Lingerie', desc: 'Lace, sheer, straps.' },
        { code: 62, id: 'latex', name: 'Latex', desc: 'Glossy and skin-tight.' },
        { code: 63, id: 'leather', name: 'Leather', desc: 'Harnesses, jackets, boots.' },
        { code: 64, id: 'heels', name: 'Heels', desc: 'The higher the better.' },
        { code: 65, id: 'stockings', name: 'Stockings', desc: 'Thigh-highs and garters.' },
        { code: 66, id: 'uniforms', name: 'Uniforms', desc: 'Dressed for the part.' },
        { code: 67, id: 'cosplay', name: 'Cosplay', desc: 'Characters brought to life.' },
        { code: 68, id: 'tattoos', name: 'Tattoos', desc: 'Ink on show.' },
        { code: 69, id: 'piercings', name: 'Piercings', desc: 'Metal in surprising places.' },
        { code: 70, id: 'makeup', name: 'Bold makeup', desc: 'Dark lips, sharp liner.' },
        { code: 71, id: 'clothes-on', name: 'Clothes half on', desc: 'No time to undress.' },
        { code: 72, id: 'nude', name: 'Fully nude', desc: 'Nothing at all.' },
      ],
    },
    {
      id: 'group', name: 'Groups & Watching', icon: '◎', roles: ['Me', 'My partner'],
      items: [
        { code: 73, id: 'threesome', name: 'Threesomes', desc: 'One more makes three.', mutual: true },
        { code: 74, id: 'group-play', name: 'Group play', desc: 'Four, five, more.', mutual: true },
        { code: 75, id: 'swapping', name: 'Partner swapping', desc: 'Two couples, trading.', mutual: true },
        { code: 76, id: 'sharing', name: 'Sharing', desc: 'Offered to someone else, with blessing.', roles: ['Sharing my partner', 'Being shared'] },
        { code: 77, id: 'cuckolding', name: 'Cuckolding', desc: 'Watching a partner with someone else.', roles: ['Watching', 'Being watched'] },
        { code: 78, id: 'voyeurism', name: 'Watching others', desc: 'Voyeurism.', mutual: true },
        { code: 79, id: 'exhibitionism', name: 'Being watched', desc: 'Exhibitionism.', mutual: true },
        { code: 80, id: 'public', name: 'Public rooms', desc: 'Where anyone might walk in.', mutual: true },
        { code: 81, id: 'orgies', name: 'Orgies', desc: 'Everyone, everywhere.', mutual: true },
        { code: 82, id: 'gangbang', name: 'Gangbangs', desc: 'Many on one.', roles: ['One of the many', 'The one'] },
      ],
    },
    {
      id: 'acts', name: 'Acts & Toys', icon: '❦', roles: ['Giving', 'Receiving'],
      items: [
        { code: 83, id: 'oral', name: 'Oral', desc: 'Mouth on them.' },
        { code: 84, id: 'fingering', name: 'Fingers', desc: 'Hands that know what they are doing.' },
        { code: 85, id: 'anal', name: 'Anal', desc: 'Slow, plenty of prep.' },
        { code: 86, id: 'rimming', name: 'Rimming', desc: 'Oral, from behind.' },
        { code: 87, id: 'facesitting', name: 'Facesitting', desc: 'Sitting on a face.', roles: ['Sitting', 'Underneath'] },
        { code: 88, id: 'sixty-nine', name: '69', desc: 'At the same time.', mutual: true },
        { code: 89, id: 'deepthroat', name: 'Deepthroat', desc: 'All the way.' },
        { code: 90, id: 'vibrators', name: 'Vibrators', desc: 'Buzzing, wands, remotes.' },
        { code: 91, id: 'plugs', name: 'Plugs', desc: 'Worn in, or worn out for the night.' },
        { code: 92, id: 'strap-on', name: 'Strap-ons', desc: 'Harness and toy.', roles: ['Wearing', 'Receiving'] },
        { code: 93, id: 'double', name: 'Double penetration', desc: 'Two at once.' },
        { code: 94, id: 'facials', name: 'Facials', desc: 'Finishing on the face.' },
        { code: 95, id: 'swallowing', name: 'Swallowing', desc: 'Every drop.' },
        { code: 96, id: 'creampie', name: 'Finishing inside', desc: 'No pulling out.' },
        { code: 117, id: 'cumplay', name: 'Cumplay', desc: 'Playing with it after: on skin, shared, licked clean.' },
        { code: 118, id: 'impregnation', name: 'Impregnation', desc: 'Breeding fantasy: the thrill of trying.', roles: ['Breeding', 'Being bred'] },
        { code: 97, id: 'squirting', name: 'Squirting', desc: 'Making it happen, or making a mess.' },
        { code: 98, id: 'spitting', name: 'Spitting', desc: 'Messy and rude.' },
        { code: 99, id: 'watersports', name: 'Watersports', desc: 'Golden showers.' },
      ],
    },
    {
      id: 'scenes', name: 'Scenes & Settings', icon: '✦', roles: ['Into it'],
      items: [
        { code: 100, id: 'voice', name: 'Voice chat', desc: 'Hearing each other live.', mutual: true },
        { code: 101, id: 'text-rp', name: 'Text roleplay', desc: 'Writing the scene together.', mutual: true },
        { code: 102, id: 'long-scenes', name: 'Long scenes', desc: 'An hour or more, story and all.', mutual: true },
        { code: 103, id: 'quickies', name: 'Quick fun', desc: 'Straight to it.', mutual: true },
        { code: 49, id: 'strangers', name: 'Strangers meeting', desc: 'Pretending you have never met.', mutual: true },
        { code: 52, id: 'uniform-rp', name: 'Uniform scenes', desc: 'Officer, pilot, nurse, guard.', mutual: true },
        { code: 58, id: 'fantasy-races', name: 'Fantasy races', desc: 'Elves, orcs, succubi.', mutual: true },
        { code: 60, id: 'cheating', name: 'Cheating fantasy', desc: 'The thrill of the forbidden.', mutual: true },
        { code: 104, id: 'clubs', name: 'Clubs & parties', desc: 'Music, a crowd, a dark corner.', mutual: true },
        { code: 105, id: 'apartment', name: 'Private apartments', desc: 'Just the two of you.', mutual: true },
        { code: 106, id: 'outdoors', name: 'Outdoors & beaches', desc: 'Sand, pools, open sky.', mutual: true },
        { code: 107, id: 'screenshots', name: 'Photos & screenshots', desc: 'Capturing the moment.', mutual: true },
        { code: 108, id: 'recording', name: 'Recording & streaming', desc: 'On camera, with everyone agreeing.', mutual: true },
        { code: 109, id: 'new-poses', name: 'Trying new poses', desc: 'Every pose in the room.', mutual: true },
      ],
    },
    {
      id: 'care', name: 'Aftercare & Talk', icon: '☁', roles: ['Into it'],
      items: [
        { code: 110, id: 'safewords', name: 'Safewords', desc: 'One word that stops everything.', mutual: true },
        { code: 111, id: 'traffic-light', name: 'Traffic-light check-ins', desc: 'Green, yellow, red.', mutual: true },
        { code: 112, id: 'aftercare', name: 'Aftercare', desc: 'Blankets, water, soft words.', mutual: true },
        { code: 113, id: 'debrief', name: 'Talking it over after', desc: 'What worked, what to try next.', mutual: true },
        { code: 114, id: 'planning', name: 'Planning scenes together', desc: 'Building the fantasy before playing it.', mutual: true },
        { code: 115, id: 'reassurance', name: 'Reassurance', desc: '"You were amazing. I have got you."', mutual: true },
      ],
    },
  ],
};
