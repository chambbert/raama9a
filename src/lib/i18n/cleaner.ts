// Texts of the cleaner app (/cleaner/*). `et: typeof en` makes a missing translation a type error.
const en = {
  nav: {
    tasks: 'Tasks',
    keyCodes: 'Key Codes',
    instructions: 'Instructions',
    portal: 'Cleaner Portal',
    logout: 'Logout',
    sections: 'Cleaner sections',
  },

  // Assignment list
  listTitle: 'My Assignments',
  listSubtitle: 'Apartments assigned for cleaning',
  listEmptyTitle: 'No Assignments Yet',
  listEmptyText: 'You have no cleaning assignments at the moment.',
  progress: 'Progress',
  noTasksForApartment: 'No tasks defined for this apartment',
  allDone: 'All done!',
  inProgress: 'In progress',

  // Visit page
  backToAssignments: 'Back to assignments',
  loadFailed: 'Failed to load visit data',
  visitNotFound: 'Visit not found or not assigned to you',
  genericError: 'An error occurred',
  allTasksComplete: 'All tasks complete!',
  tasksDone: '{done} of {total} tasks done',
  checklistTitle: 'Cleaning Checklist',
  checklistEmpty: 'No cleaning tasks defined for this apartment yet.',
  frequency: {
    EVERY_VISIT: 'Every visit',
    WEEKLY: 'Weekly',
    MONTHLY: 'Monthly',
    QUARTERLY: 'Quarterly',
  } as Record<string, string>,
  video: 'Video',
  proof: 'Proof',
  proofAlt: 'Proof',
  removeMedia: 'Remove this photo or video',
  proofHint: 'Tap the camera to add a photo or video as proof',
  cleaningComplete: 'Cleaning complete — great work!',

  // Incident reports
  incidentsTitle: 'Incident Reports',
  reportIssue: 'Report Issue',
  incidentsEmpty: 'No incidents reported for this visit.',
  incidentBadge: {
    broken: 'Broken',
    stolen: 'Stolen',
    other: 'Other',
  } as Record<string, string>,
  incidentAlt: 'Incident',
  incidentModalTitle: 'Report an Issue',
  issueType: 'Issue Type',
  incidentType: {
    broken: 'Something is broken',
    stolen: 'Something is missing/stolen',
    other: 'Other issue',
  } as Record<string, string>,
  description: 'Description',
  descriptionPlaceholder: 'Describe the issue in detail...',
  descriptionRequired: 'Please describe the issue',
  mediaOptional: 'Photo / Video (Optional)',
  previewAlt: 'Preview',
  remove: 'Remove',
  addMedia: 'Tap to add photo or video',
  cancel: 'Cancel',
  submitReport: 'Submit Report',
  submitFailed: 'Failed to submit report',
  mediaAlt: 'Media',

  // Key codes
  keyCodesTitle: 'Key Codes',
  keyCodesSubtitle: 'Door and lock codes for the apartment',
  keyCodesConfidential: 'These codes are confidential. Please do not share them.',
  keyCodesEmptyTitle: 'No codes available',
  keyCodesEmptyText: 'No key codes are set up right now. Contact the host.',

  // Instructions
  instructionsTitle: 'Instructions',
  instructionsSubtitle: 'How to get into the apartment',
  instructionsEmpty: 'No entry instructions yet.',

  // English API message -> translation. Empty for English: the message is shown as sent.
  errors: {} as Record<string, string>,
}

const et: typeof en = {
  nav: {
    tasks: 'Tööd',
    keyCodes: 'Koodid',
    instructions: 'Juhendid',
    portal: 'Koristaja vaade',
    logout: 'Logi välja',
    sections: 'Koristaja jaotised',
  },

  listTitle: 'Minu tööd',
  listSubtitle: 'Sulle määratud korterid',
  listEmptyTitle: 'Töid veel pole',
  listEmptyText: 'Sul ei ole praegu ühtegi koristustööd.',
  progress: 'Tehtud',
  noTasksForApartment: 'Sellele korterile pole ülesandeid lisatud',
  allDone: 'Kõik tehtud!',
  inProgress: 'Pooleli',

  backToAssignments: 'Tagasi tööde juurde',
  loadFailed: 'Töö andmete laadimine ebaõnnestus',
  visitNotFound: 'Tööd ei leitud või see pole sulle määratud',
  genericError: 'Midagi läks valesti',
  allTasksComplete: 'Kõik ülesanded tehtud!',
  tasksDone: 'Tehtud {done}/{total}',
  checklistTitle: 'Koristuse nimekiri',
  checklistEmpty: 'Sellele korterile pole veel koristusülesandeid lisatud.',
  frequency: {
    EVERY_VISIT: 'Iga kord',
    WEEKLY: 'Kord nädalas',
    MONTHLY: 'Kord kuus',
    QUARTERLY: 'Kord kvartalis',
  },
  video: 'Video',
  proof: 'Tõend',
  proofAlt: 'Tõend',
  removeMedia: 'Eemalda see foto või video',
  proofHint: 'Vajuta kaamerale, et lisada tõendiks foto või video',
  cleaningComplete: 'Koristus tehtud — suurepärane töö!',

  incidentsTitle: 'Probleemid',
  reportIssue: 'Teata probleemist',
  incidentsEmpty: 'Selle töö kohta pole probleemidest teatatud.',
  incidentBadge: {
    broken: 'Katki',
    stolen: 'Kadunud',
    other: 'Muu',
  },
  incidentAlt: 'Probleemi foto',
  incidentModalTitle: 'Teata probleemist',
  issueType: 'Probleemi liik',
  incidentType: {
    broken: 'Midagi on katki',
    stolen: 'Midagi on kadunud või varastatud',
    other: 'Muu probleem',
  },
  description: 'Kirjeldus',
  descriptionPlaceholder: 'Kirjelda probleemi täpsemalt...',
  descriptionRequired: 'Palun kirjelda probleemi',
  mediaOptional: 'Foto / video (soovi korral)',
  previewAlt: 'Eelvaade',
  remove: 'Eemalda',
  addMedia: 'Vajuta, et lisada foto või video',
  cancel: 'Tühista',
  submitReport: 'Saada teade',
  submitFailed: 'Teate saatmine ebaõnnestus',
  mediaAlt: 'Foto',

  keyCodesTitle: 'Uksekoodid',
  keyCodesSubtitle: 'Korteri ukse- ja lukukoodid',
  keyCodesConfidential: 'Need koodid on salajased. Palun ära jaga neid kellegagi.',
  keyCodesEmptyTitle: 'Koode pole',
  keyCodesEmptyText: 'Praegu pole ühtegi koodi lisatud. Võta ühendust majutajaga.',

  instructionsTitle: 'Juhendid',
  instructionsSubtitle: 'Kuidas korterisse sisse saada',
  instructionsEmpty: 'Sisenemise juhendit veel pole.',

  // Messages POST /api/cleaner/incidents can return (its own and those of saveMediaUpload).
  // 'An error occurred', 'Unauthorized' and 'Forbidden' are in shared.ts.
  errors: {
    'visitId, type, and description are required': 'Probleemi liik ja kirjeldus on kohustuslikud',
    'type must be broken, stolen, or other': 'Vali probleemi liik: katki, kadunud või muu',
    'Invalid file type. Allowed: JPEG, PNG, WebP, GIF, MP4, MOV, WebM':
      'See failitüüp ei sobi. Lubatud: JPEG, PNG, WebP, GIF, MP4, MOV, WebM',
    'File size must be less than 50MB': 'Fail peab olema väiksem kui 50 MB',
    'That file could not be read as an image': 'Seda faili ei õnnestunud pildina avada',
  },
}

export const cleaner = { en, et }
