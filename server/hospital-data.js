// Cure Bliss Nursing Home: departments and doctors.
// Source: OPD SCHEDULE brochure. Edit this file to change doctors or timings,
// then restart the server; the database is updated automatically.
//
// opd: OPD time ranges in 24-hour format, e.g. [['10:00', '14:00'], ['20:00', '22:00']].
//      Leave it empty ([]) for doctors who are on call only. Patients cannot book
//      a time slot with them online, and the site asks them to call instead.
// alsoIn: optional list of other departments the doctor is also shown in,
//      e.g. alsoIn: ['maternity']. Their OPD timings are the same in every department.

// Length of one appointment slot, in minutes.
export const SLOT_MINUTES = 15;

export const departments = [
  { slug: 'physician-cardiologist', name: 'Physician & Cardiologist', icon: '🩺',
    description: 'Consultation for fever, diabetes, blood pressure, heart health and other medical conditions.' },
  { slug: 'general-medicine', name: 'General Medicine', icon: '💊',
    description: 'Outpatient and inpatient care for common illnesses, infections and long-term conditions.' },
  { slug: 'general-surgery', name: 'General Surgery', icon: '🏥',
    description: 'Planned and emergency surgical care in our in-house operation theatre.' },
  { slug: 'pediatrics', name: 'Pediatrics', icon: '🧸',
    description: 'Care and surgery for newborns, infants, children and teenagers.' },
  { slug: 'maternity', name: 'Maternity Care', icon: '🤰',
    description: 'Pregnancy care with a dedicated labour room, 24/7 normal delivery and C-section facilities.' },
  { slug: 'ent', name: 'ENT', icon: '👂',
    description: 'Treatment for ear, nose and throat problems.' },
  { slug: 'neurosurgery', name: 'Neurosurgery', icon: '🧠',
    description: 'Specialist care for brain, spine and nerve conditions.' },
  { slug: 'cardiology', name: 'Cardiology', icon: '❤️',
    description: 'Specialist heart care and cardiac consultation.' },
  { slug: 'orthopaedics', name: 'Orthopaedics', icon: '🦴',
    description: 'Bones, joints, fractures and sports injuries.' },
  { slug: 'diagnostics', name: 'Pathology & Diagnostics', icon: '🔬',
    description: 'In-house pathology lab, diagnostics and routine health check-ups.' },
  { slug: 'emergency', name: '24x7 Emergency', icon: '🆘',
    description: 'Round-the-clock emergency care. Call us or come straight to the hospital.' },
];

export const doctors = [
  { name: 'Dr. Meghana Unavane', department: 'physician-cardiologist', alsoIn: ['maternity'],
    opd: [['10:00', '14:00'], ['20:00', '22:00']] },
  { name: 'Dr. Lalit Patil', department: 'physician-cardiologist', opd: [] },

  { name: 'Dr. Isa Shaikh', department: 'general-medicine', opd: [['11:00', '12:00']] },
  { name: 'Dr. Nayan Brahme', department: 'general-medicine', opd: [['14:00', '15:00']] },

  { name: 'Dr. Parvati R. Falegaonkar', department: 'general-surgery', opd: [['18:00', '19:00']] },
  { name: 'Dr. Siddharth Nachne', department: 'general-surgery', opd: [] },
  { name: 'Dr. Agraza Tripathi', department: 'general-surgery', opd: [['11:00', '12:00']] },

  { name: 'Dr. Ayushi Agarwal', department: 'pediatrics', opd: [['10:00', '12:00']] },
  { name: 'Dr. Amit Mhatre', department: 'pediatrics', opd: [['18:30', '19:30']] },
  { name: 'Dr. Bhavesh Oswal', department: 'pediatrics', opd: [] },

  { name: 'Dr. Udit Shah', department: 'ent', opd: [['13:00', '14:00']] },

  { name: 'Dr. Yashwant Shelke', department: 'neurosurgery', opd: [] },

  { name: 'Dr. Ravindra Ghule', department: 'cardiology', opd: [] },

  { name: 'Dr. Amar Tosawara', department: 'orthopaedics', opd: [['11:00', '13:00']] },
];
