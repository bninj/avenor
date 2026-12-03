// Premium content: documents checklist, homes to compare, and a sample survey summary.
export const docTypes = [
  { id: 'id', name: 'Photo ID and proof of address', stage: 'Mortgage' },
  { id: 'payslips', name: 'Last three payslips', stage: 'Mortgage' },
  { id: 'statements', name: 'Three months of bank statements', stage: 'Mortgage' },
  { id: 'aip', name: 'Agreement in principle', stage: 'Mortgage' },
  { id: 'memo', name: 'Memorandum of sale', stage: 'Offer' },
  { id: 'offer', name: 'Mortgage offer', stage: 'Legal' },
  { id: 'searches', name: 'Searches summary', stage: 'Legal' },
  { id: 'survey', name: 'Survey report', stage: 'Survey' },
  { id: 'contract', name: 'Signed contract', stage: 'Keys' },
  { id: 'insurance', name: 'Buildings insurance', stage: 'Keys' },
]

// Example shortlist (illustrative homes for the demo, not real listings)
export interface Home {
  id: string; name: string; area: string; img?: string; price: number; beds: number; baths: number; sqm: number
  type: string; tenure: 'Freehold' | 'Leasehold'; leaseYears?: number; serviceCharge?: number
  epc: string; councilBand: string; commute: number; garden: boolean; parking: boolean; chainFree: boolean; mine?: boolean
}
export const shortlist: Home[] = [
  { id: 'h1', name: 'Valentine Road', area: 'Moseley, B13', img: 'img/moseley-valentine.webp', price: 235_000, beds: 2, baths: 1, sqm: 71, type: 'Victorian terrace', tenure: 'Freehold', epc: 'D', councilBand: 'B', commute: 15, garden: true, parking: false, chainFree: false },
  { id: 'h2', name: 'College Road', area: 'Moseley, B13', img: 'img/moseley-college.webp', price: 249_950, beds: 3, baths: 1, sqm: 86, type: 'Edwardian terrace', tenure: 'Freehold', epc: 'D', councilBand: 'C', commute: 18, garden: true, parking: false, chainFree: true },
  { id: 'h3', name: 'Brindley Wharf', area: 'Brindleyplace, B1', img: 'img/brindley-pan.webp', price: 215_000, beds: 2, baths: 2, sqm: 64, type: 'Canal-side flat', tenure: 'Leasehold', leaseYears: 112, serviceCharge: 1_850, epc: 'B', councilBand: 'C', commute: 8, garden: false, parking: true, chainFree: true },
  { id: 'h4', name: 'Wake Green Road', area: 'Moseley, B13', img: 'img/moseley-wakegreen.webp', price: 229_500, beds: 2, baths: 1, sqm: 68, type: 'Semi-detached', tenure: 'Freehold', epc: 'C', councilBand: 'B', commute: 20, garden: true, parking: true, chainFree: false },
  { id: 'h5', name: 'Mary Vale Road', area: 'Bournville, B30', img: 'img/bournville.webp', price: 222_000, beds: 2, baths: 1, sqm: 66, type: 'Cottage terrace', tenure: 'Freehold', epc: 'D', councilBand: 'B', commute: 22, garden: true, parking: false, chainFree: true },
]

// Rough Birmingham running costs, for comparing like with like
export const councilTaxYear: Record<string, number> = { A: 1_510, B: 1_765, C: 2_015, D: 2_270, E: 2_775 }
export const energyMonth: Record<string, number> = { A: 70, B: 85, C: 110, D: 140, E: 175, F: 215, G: 260 }

// Concierge: a plain-English summary of the main structure (sample)
export const reportSample = [
  { part: 'Roof and chimney', rating: 'amber', note: 'Some slipped slates at the back. Worth a roofer’s quote, around £400 to £800.' },
  { part: 'Walls and damp', rating: 'red', note: 'Damp coming up the front room wall. Ask the seller to treat it or reduce the price.' },
  { part: 'Foundations and movement', rating: 'green', note: 'No cracks and no sign of the ground sinking.' },
  { part: 'Electrics', rating: 'amber', note: 'Old electrics box. An electrician’s check is recommended before you move in.' },
  { part: 'Windows and doors', rating: 'green', note: 'Double glazed and in good condition.' },
] as const
