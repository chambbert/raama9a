// Texts used by both the guest and the cleaner app.
const en = {
  language: 'Language',
  keyCode: {
    hide: 'Hide code',
    reveal: 'Reveal code',
    copy: 'Copy code to clipboard',
    copied: 'Copied',
    tapToCopy: 'Tap to copy',
  },
  instructions: {
    viewImage: 'View {title} image full size',
    close: 'Close',
  },
  tutorial: {
    skip: 'Skip',
    stepOf: 'Step {n} of {total}',
    back: 'Back',
    next: 'Next',
    done: 'Done',
  },
  // English API message -> translation. Empty for English: the message is shown as sent.
  errors: {} as Record<string, string>,
}

const et: typeof en = {
  language: 'Keel',
  keyCode: {
    hide: 'Peida kood',
    reveal: 'Näita koodi',
    copy: 'Kopeeri kood',
    copied: 'Kopeeritud',
    tapToCopy: 'Kopeerimiseks vajuta',
  },
  instructions: {
    viewImage: 'Ava pilt „{title}” täissuuruses',
    close: 'Sulge',
  },
  tutorial: {
    skip: 'Jäta vahele',
    stepOf: 'Samm {n}/{total}',
    back: 'Tagasi',
    next: 'Edasi',
    done: 'Valmis',
  },
  errors: {
    'An error occurred': 'Midagi läks valesti',
    Unauthorized: 'Palun logi uuesti sisse',
    Forbidden: 'Sul pole selleks õigust',
  },
}

export const shared = { en, et }
