// Delivery addresses: State → City → College → Hostel/PG.
// Sample list for the prototype; a real app would load this from a places service.
export const PLACES = {
  Delhi: {
    'New Delhi': ['IIT Delhi (Hauz Khas)', 'Delhi University – North Campus', 'Delhi University – South Campus', 'Jamia Millia Islamia', 'JNU', 'IIIT Delhi (Okhla)'],
    Dwarka: ['NSUT (Dwarka)', 'IIIT Delhi – Dwarka Annexe'],
  },
  Maharashtra: {
    Mumbai: ['IIT Bombay (Powai)', 'VJTI (Matunga)', 'NMIMS (Vile Parle)', "St. Xavier's College"],
    Pune: ['COEP Technological University', 'Symbiosis (Lavale)', 'Fergusson College', 'MIT-WPU (Kothrud)'],
  },
  Karnataka: {
    Bengaluru: ['IISc', 'Christ University', 'RV College of Engineering', 'PES University', 'IIIT Bangalore'],
    Manipal: ['MAHE Manipal'],
  },
  'Tamil Nadu': {
    Chennai: ['IIT Madras', 'Anna University (Guindy)', 'SRM (Kattankulathur)', 'Loyola College'],
    Vellore: ['VIT Vellore'],
  },
  Telangana: {
    Hyderabad: ['IIIT Hyderabad', 'University of Hyderabad', 'Osmania University', 'BITS Pilani – Hyderabad Campus'],
  },
  Rajasthan: {
    Pilani: ['BITS Pilani'],
    Jaipur: ['MNIT Jaipur', 'Manipal University Jaipur', 'LNMIIT'],
    Kota: ['Coaching area – Talwandi', 'Coaching area – Landmark City'],
  },
  'Uttar Pradesh': {
    Kanpur: ['IIT Kanpur'],
    Noida: ['Amity University', 'Shiv Nadar University (Greater Noida)', 'JIIT Noida'],
    Varanasi: ['IIT (BHU)', 'Banaras Hindu University'],
    Prayagraj: ['MNNIT Allahabad', 'IIIT Allahabad'],
  },
  'West Bengal': {
    Kolkata: ['Jadavpur University', 'IIM Calcutta', "St. Xavier's College Kolkata"],
    Kharagpur: ['IIT Kharagpur'],
  },
  Gujarat: {
    Ahmedabad: ['IIM Ahmedabad', 'Nirma University', 'CEPT University'],
    Gandhinagar: ['IIT Gandhinagar', 'DA-IICT'],
  },
  Punjab: {
    Patiala: ['Thapar Institute'],
    Mohali: ['IISER Mohali', 'Chandigarh University (Gharuan)'],
  },
  Chandigarh: {
    Chandigarh: ['Panjab University', 'PEC Chandigarh'],
  },
  'Madhya Pradesh': {
    Indore: ['IIT Indore', 'IIM Indore'],
    Bhopal: ['MANIT Bhopal', 'IISER Bhopal'],
  },
  Kerala: {
    Kozhikode: ['NIT Calicut', 'IIM Kozhikode'],
    Thiruvananthapuram: ['College of Engineering Trivandrum', 'IISER Thiruvananthapuram'],
  },
}

// Where on campus. Students can also type their own.
export const HOSTELS = ['Hostel A', 'Hostel B', 'Hostel C', 'Girls Hostel 1', 'Girls Hostel 2', 'Sunrise PG (Block D)', 'Green Park PG', 'Main gate (day scholar)']

export const STATES = Object.keys(PLACES)

/** Every college as a flat, searchable list. */
export const ALL_COLLEGES = STATES.flatMap((state) =>
  Object.entries(PLACES[state]).flatMap(([city, colleges]) => colleges.map((college) => ({ state, city, college }))))

export const DEFAULT_ADDRESS = { state: 'Delhi', city: 'New Delhi', college: 'Delhi University – North Campus', hostel: 'Hostel B' }

export const addressLine = (a) => (a ? [a.college, a.city].filter(Boolean).join(', ') : '')
