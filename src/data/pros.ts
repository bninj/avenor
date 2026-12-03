import type { ProType } from './stages'

// Demo profiles. These firms and people are invented for the prototype.
export interface Pro {
  id: string
  type: ProType
  firm: string
  person: string
  role: string
  kinds: string[] // what they do, in plain words. Used for the second row of filters
  area: string
  district: string
  lat: number
  lng: number
  rating: number
  reviews: number
  replies: string
  fee: string
  ftb: boolean
  languages: string[]
  register: string
  registerNo: string
  since: number
  about: string
  review: { text: string; by: string }
  tone: string
}

export const proTypeLabel: Record<ProType, { one: string; many: string; register: string; visit: string; short: string }> = {
  adviser: { one: 'Mortgage adviser', many: 'Mortgage advisers', register: 'FCA', visit: 'Video call', short: 'Mortgage' },
  solicitor: { one: 'Property solicitor', many: 'Solicitors', register: 'SRA', visit: 'Phone call', short: 'Solicitors' },
  surveyor: { one: 'Chartered surveyor', many: 'Surveyors', register: 'RICS', visit: 'Survey visit', short: 'Surveyors' },
  agent: { one: 'Estate agent', many: 'Agents', register: 'Propertymark', visit: 'Viewing', short: 'Agents' },
  trades: { one: 'Trusted trade', many: 'Handymen and trades', register: 'TrustMark', visit: 'Home visit', short: 'Handymen' },
}

/** The second row of filters: what each kind means, in one line */
export const kindInfo: Partial<Record<ProType, { kind: string; line: string }[]>> = {
  surveyor: [
    { kind: 'Condition Report', line: 'Level 1. A quick check for newer homes in good shape.' },
    { kind: 'HomeBuyer Report', line: 'Level 2. Right for most homes.' },
    { kind: 'Building Survey', line: 'Level 3. Every room in detail. Best for older homes.' },
    { kind: 'New build snagging', line: 'Finds unfinished or faulty work in a new build.' },
  ],
  agent: [
    { kind: 'Estate agent', line: 'Sells homes for the owner. Free for you.' },
    { kind: 'Buying agent', line: 'Works only for you, to find and win a home. You pay them.' },
    { kind: 'New builds', line: 'Sells new homes for the builder.' },
  ],
  trades: [
    { kind: 'Handyman', line: 'Shelves, doors, small repairs and flat-pack.' },
    { kind: 'Plumber', line: 'Boilers, leaks and heating checks.' },
    { kind: 'Electrician', line: 'Wiring safety checks and new sockets.' },
    { kind: 'Locksmith', line: 'New locks on the day you move in.' },
  ],
}

export const pros: Pro[] = [
  {
    id: 'lantern', type: 'adviser', firm: 'Lantern Mortgage Studio', person: 'Imran Qureshi', role: 'Mortgage adviser', kinds: ['First-time buyers'],
    area: 'Moseley', district: 'B13', lat: 52.4452, lng: -1.8889, rating: 4.9, reviews: 212, replies: 'Usually replies in 1 hour',
    fee: 'No fee to you. Paid by the lender', ftb: true, languages: ['English', 'Urdu', 'Punjabi'], register: 'FCA', registerNo: 'FRN 9•••42', since: 2014,
    about: 'Imran has helped over 600 first-time buyers in south Birmingham. He explains every option on one page and never pushes a product.',
    review: { text: 'He drew our whole mortgage on a napkin and suddenly it made sense.', by: 'Leah and Sam, bought in Kings Heath' }, tone: '#E9D9B4',
  },
  {
    id: 'northlight', type: 'adviser', firm: 'Northlight Home Finance', person: 'Bethany Cole', role: 'Mortgage adviser', kinds: ['Small deposits', 'Lifetime ISA'],
    area: 'Sutton Coldfield', district: 'B72', lat: 52.5631, lng: -1.8232, rating: 4.8, reviews: 147, replies: 'Usually replies in 3 hours',
    fee: '£295 when you get the keys', ftb: true, languages: ['English'], register: 'FCA', registerNo: 'FRN 8•••10', since: 2017,
    about: 'Bethany specialises in low-deposit and Lifetime ISA buyers, with evening appointments for people who work shifts.',
    review: { text: 'Answered my questions at 9pm on a Sunday. Honestly a lifesaver.', by: 'Kyle, bought in Erdington' }, tone: '#CFE2DD',
  },
  {
    id: 'caskkey', type: 'adviser', firm: 'Cask & Key Mortgages', person: 'Marcus Oyelaran', role: 'Mortgage adviser', kinds: ['Self-employed'],
    area: 'Digbeth', district: 'B5', lat: 52.4747, lng: -1.8829, rating: 4.7, reviews: 96, replies: 'Usually replies same day',
    fee: 'No fee to you', ftb: true, languages: ['English', 'Yoruba'], register: 'FCA', registerNo: 'FRN 9•••77', since: 2019,
    about: 'Self-employed or on a contract? Marcus works with lenders who understand creative and freelance income.',
    review: { text: 'Three banks said no. Marcus found the one that said yes.', by: 'Jade, bought in Digbeth' }, tone: '#F1D8CB',
  },
  {
    id: 'okonjo', type: 'solicitor', firm: 'Okonjo Hartley Conveyancing', person: 'Adaeze Okonjo', role: 'Property solicitor', kinds: ['Houses', 'Flats'],
    area: 'Jewellery Quarter', district: 'B3', lat: 52.4887, lng: -1.9108, rating: 4.9, reviews: 318, replies: 'Usually replies in 2 hours',
    fee: 'Fixed fee from £1,150 + VAT', ftb: true, languages: ['English', 'Igbo'], register: 'SRA', registerNo: 'SRA 6•••31', since: 2011,
    about: 'A fixed fee, one named lawyer, and a weekly update every Friday, even when there is no news.',
    review: { text: 'The Friday update emails kept me sane. I always knew where we were.', by: 'Priya, bought in Harborne' }, tone: '#D9E4D2',
  },
  {
    id: 'ravel', type: 'solicitor', firm: 'Ravel & Finch Property Law', person: 'Tom Ravel', role: 'Property law specialist', kinds: ['Flats'],
    area: 'Harborne', district: 'B17', lat: 52.4597, lng: -1.9531, rating: 4.8, reviews: 189, replies: 'Usually replies in 4 hours',
    fee: 'Fixed fee from £995 + VAT', ftb: true, languages: ['English', 'Polish'], register: 'CLC', registerNo: 'CLC 4•••08', since: 2016,
    about: 'Leasehold flats are Tom’s speciality. He reads the lease so you don’t have to, and flags anything unusual.',
    review: { text: 'Spotted a yearly land fee that would have doubled every ten years.', by: 'Owen, bought in Edgbaston' }, tone: '#E5DDF0',
  },
  {
    id: 'sandhu', type: 'solicitor', firm: 'Sandhu Whitlock Solicitors', person: 'Harleen Sandhu', role: 'Property solicitor', kinds: ['Houses', 'Flats'],
    area: 'Handsworth', district: 'B21', lat: 52.5043, lng: -1.9289, rating: 4.9, reviews: 241, replies: 'Usually replies in 1 hour',
    fee: 'Fixed fee from £1,050 + VAT', ftb: true, languages: ['English', 'Punjabi', 'Hindi'], register: 'SRA', registerNo: 'SRA 5•••64', since: 2009,
    about: 'Family-run for 15 years. Harleen explains every document in English or Punjabi, and parents are welcome at meetings.',
    review: { text: 'My mum came to every meeting and understood everything. That meant a lot.', by: 'Arjun, bought in Great Barr' }, tone: '#F3E3B8',
  },
  {
    id: 'gable', type: 'surveyor', firm: 'Gable & Line Surveyors', person: 'Priya Raman', role: 'Qualified surveyor', kinds: ['HomeBuyer Report', 'Building Survey'],
    area: 'Kings Heath', district: 'B14', lat: 52.4336, lng: -1.8932, rating: 5.0, reviews: 133, replies: 'Usually replies in 2 hours',
    fee: 'Level 2 from £495, Level 3 from £795', ftb: true, languages: ['English', 'Tamil'], register: 'RICS', registerNo: 'RICS 1•••92', since: 2013,
    about: 'Victorian and Edwardian terraces are most of Priya’s work. She calls you after every survey to talk it through.',
    review: { text: 'Found damp the seller didn’t mention. We got £4,000 off.', by: 'Tom and Aisha, bought in Moseley' }, tone: '#D6E6EA',
  },
  {
    id: 'fernhill', type: 'surveyor', firm: 'Fernhill Chartered Surveyors', person: 'Owen Pryce', role: 'Senior qualified surveyor', kinds: ['HomeBuyer Report', 'Building Survey'],
    area: 'Edgbaston', district: 'B15', lat: 52.4627, lng: -1.9221, rating: 4.8, reviews: 88, replies: 'Usually replies same day',
    fee: 'Level 2 from £550', ftb: false, languages: ['English', 'Welsh'], register: 'RICS', registerNo: 'RICS 0•••45', since: 2002,
    about: 'Owen checks older homes and houses split into flats across the city, with clear photos of every issue in his reports.',
    review: { text: 'The report had photos of everything. Easy to show the seller.', by: 'Rachel, bought in Selly Oak' }, tone: '#E7E1D3',
  },
  {
    id: 'wren', type: 'agent', firm: 'Wren Lane Homes', person: 'Sophie Atwal', role: 'Sales manager', kinds: ['Estate agent'],
    area: 'Bournville', district: 'B30', lat: 52.4283, lng: -1.9327, rating: 4.7, reviews: 164, replies: 'Usually replies in 1 hour',
    fee: 'Free for buyers', ftb: true, languages: ['English', 'Punjabi'], register: 'Propertymark', registerNo: 'PM 2•••19', since: 2015,
    about: 'Independent agent for Bournville and Stirchley. Sophie runs Saturday viewings just for first-time buyers.',
    review: { text: 'She told us honestly which house would need work. Rare for an agent.', by: 'Megan, bought in Stirchley' }, tone: '#F0DCCB',
  },
  {
    id: 'tallow', type: 'agent', firm: 'Tallow Estates', person: 'Danny Kowalski', role: 'Branch director', kinds: ['Estate agent'],
    area: 'Stirchley', district: 'B30', lat: 52.4302, lng: -1.9183, rating: 4.6, reviews: 102, replies: 'Usually replies in 2 hours',
    fee: 'Free for buyers', ftb: true, languages: ['English', 'Polish'], register: 'Propertymark', registerNo: 'PM 3•••56', since: 2018,
    about: 'Small team, lots of flats and two-bed terraces under £230k. Good for a first home.',
    review: { text: 'Called us before the house went online. We were first through the door.', by: 'Chris, bought in Cotteridge' }, tone: '#DCE7D6',
  },
  {
    id: 'mews', type: 'agent', firm: 'Mews & Mortar', person: 'Grace Adeyemi', role: 'Senior negotiator', kinds: ['Estate agent', 'New builds'],
    area: 'Jewellery Quarter', district: 'B1', lat: 52.4841, lng: -1.9087, rating: 4.8, reviews: 77, replies: 'Usually replies in 3 hours',
    fee: 'Free for buyers', ftb: true, languages: ['English', 'French'], register: 'Propertymark', registerNo: 'PM 4•••21', since: 2020,
    about: 'City-centre apartments and canal-side conversions. Grace explains every leasehold cost before you view.',
    review: { text: 'Gave us the service charge history for five years without us asking.', by: 'Dev, bought in the JQ' }, tone: '#E1E3EE',
  },
  {
    id: 'cotteridge', type: 'surveyor', firm: 'Cotteridge Home Surveys', person: 'Ayesha Malik', role: 'Qualified surveyor', kinds: ['Condition Report', 'HomeBuyer Report'],
    area: 'Cotteridge', district: 'B30', lat: 52.4180, lng: -1.9280, rating: 4.8, reviews: 71, replies: 'Usually replies in 2 hours',
    fee: 'Level 1 from £325, Level 2 from £450', ftb: true, languages: ['English', 'Urdu'], register: 'RICS', registerNo: 'RICS 2•••18', since: 2016,
    about: 'Flats and newer homes across south Birmingham. Ayesha sends a short voice note with the main points the same evening.',
    review: { text: 'The voice note explained more than the whole report.', by: 'Hamza, bought in Kings Norton' }, tone: '#E2EADF',
  },
  {
    id: 'plumbline', type: 'surveyor', firm: 'Plumbline Snagging', person: 'Kieran Doyle', role: 'Snagging inspector', kinds: ['New build snagging'],
    area: 'Longbridge', district: 'B31', lat: 52.3960, lng: -1.9800, rating: 4.9, reviews: 58, replies: 'Usually replies same day',
    fee: 'From £395 for a two-bed', ftb: true, languages: ['English'], register: 'RICS', registerNo: 'RICS 3•••07', since: 2019,
    about: 'Kieran checks new builds before you move in and sends the builder a list of what to fix, so you don’t have to chase.',
    review: { text: 'Found 64 small faults. The builder fixed every one.', by: 'Laura, bought in Longbridge' }, tone: '#DDE5EE',
  },
  {
    id: 'homeward', type: 'agent', firm: 'Homeward Buying Agents', person: 'Natalie Brooks', role: 'Buying agent', kinds: ['Buying agent'],
    area: 'Edgbaston', district: 'B15', lat: 52.4650, lng: -1.9160, rating: 4.8, reviews: 49, replies: 'Usually replies in 1 hour',
    fee: '1% of the price, paid by you', ftb: true, languages: ['English', 'Hindi'], register: 'Propertymark', registerNo: 'PM 5•••33', since: 2017,
    about: 'Natalie works for you, not the seller. She finds homes before they go online and handles the offer for you.',
    review: { text: 'Got us a house that never went on Rightmove.', by: 'Ben and Shaz, bought in Harborne' }, tone: '#EADFD6',
  },
  {
    id: 'fixwell', type: 'trades', firm: 'Fixwell Home Repairs', person: 'Dean Mortimer', role: 'Handyman', kinds: ['Handyman'],
    area: 'Kings Heath', district: 'B14', lat: 52.4365, lng: -1.8990, rating: 4.9, reviews: 284, replies: 'Usually replies in 1 hour',
    fee: '£40 an hour, first hour £35', ftb: true, languages: ['English'], register: 'TrustMark', registerNo: 'TM 7•••12', since: 2012,
    about: 'Shelves, curtain poles, sticking doors and flat-pack. Dean brings his own tools and tidies up before he leaves.',
    review: { text: 'Did eleven jobs in one morning. Our new flat finally felt like ours.', by: 'Nadia, bought in Kings Heath' }, tone: '#EFE0C8',
  },
  {
    id: 'osei', type: 'trades', firm: 'Osei Handy Services', person: 'Mabel Osei', role: 'Handywoman', kinds: ['Handyman'],
    area: 'Selly Oak', district: 'B29', lat: 52.4371, lng: -1.9363, rating: 4.8, reviews: 163, replies: 'Usually replies in 2 hours',
    fee: '£38 an hour, no call-out fee', ftb: true, languages: ['English', 'Twi'], register: 'TrustMark', registerNo: 'TM 6•••40', since: 2015,
    about: 'Painting, small repairs and moving-in jobs. Mabel sends a fixed price for the whole list before she starts.',
    review: { text: 'Fixed price, on time, and better than we hoped.', by: 'Josh, bought in Selly Oak' }, tone: '#E6DCEB',
  },
  {
    id: 'brassflow', type: 'trades', firm: 'Brassflow Plumbing and Heating', person: 'Ravi Bains', role: 'Plumber, Gas Safe', kinds: ['Plumber'],
    area: 'Harborne', district: 'B17', lat: 52.4620, lng: -1.9470, rating: 4.9, reviews: 201, replies: 'Usually replies in 1 hour',
    fee: 'Boiler check £85', ftb: true, languages: ['English', 'Punjabi'], register: 'Gas Safe', registerNo: 'GS 5•••88', since: 2010,
    about: 'Ravi checks the boiler before you buy, so you know if it needs replacing. Emergency slots most days.',
    review: { text: 'Told us the boiler had a year left. We knocked £2,500 off.', by: 'Ellie, bought in Quinton' }, tone: '#D7E7E4',
  },
  {
    id: 'copperline', type: 'trades', firm: 'Copperline Electrical', person: 'Hannah Price', role: 'Electrician, NICEIC', kinds: ['Electrician'],
    area: 'Moseley', district: 'B13', lat: 52.4480, lng: -1.8840, rating: 4.9, reviews: 118, replies: 'Usually replies same day',
    fee: 'Safety check from £150', ftb: true, languages: ['English'], register: 'NICEIC', registerNo: 'NIC 4•••26', since: 2014,
    about: 'Wiring safety checks for older homes, plus new sockets and lights. Hannah explains what is urgent and what can wait.',
    review: { text: 'Clear, calm and no upselling. Rare.', by: 'Marcus, bought in Moseley' }, tone: '#F2E4C9',
  },
  {
    id: 'turnkey', type: 'trades', firm: 'Turnkey Locksmiths', person: 'Liam Fitzgerald', role: 'Locksmith', kinds: ['Locksmith'],
    area: 'Digbeth', district: 'B5', lat: 52.4760, lng: -1.8790, rating: 4.7, reviews: 95, replies: 'Usually replies in 30 minutes',
    fee: 'New locks from £120', ftb: true, languages: ['English', 'Irish'], register: 'MLA', registerNo: 'MLA 1•••64', since: 2016,
    about: 'Nobody knows who still has a key. Liam changes the locks on moving day, usually within two hours of your call.',
    review: { text: 'Came the same afternoon we got the keys.', by: 'Sophie, bought in the JQ' }, tone: '#DDE3EA',
  },
]

export const prosByType = (t?: ProType) => (t ? pros.filter((p) => p.type === t) : pros)

/** Straight-line distance in km, for "near you" sorting */
export const kmBetween = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r), y = (b.lat - a.lat) * r
  return Math.sqrt(x * x + y * y) * 6371
}
export const byDistance = <T extends { lat: number; lng: number }>(list: T[], from: { lat: number; lng: number }) =>
  [...list].sort((a, b) => kmBetween(from, a) - kmBetween(from, b))
