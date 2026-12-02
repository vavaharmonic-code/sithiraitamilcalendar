import { RASI_LIST } from './tamilAstrologyData';

export interface PoruthamStarInfo {
  index: number; // 0..26 (Ashwini = 0, Revathi = 26)
  nameTa: string;
  nameEn: string;
  gana: 'deva' | 'manusha' | 'rakshasa';
  ganaTa: string;
  ganaEn: string;
  yoni: string;
  yoniEn: string;
  yoniGroup: number;
  rajju: 'padha' | 'ooru' | 'nabhi' | 'kanta' | 'siro';
  rajjuTa: string;
  rajjuEn: string;
  nadi: 'vatham' | 'pittham' | 'sleshma';
  nadiTa: string;
  nadiEn: string;
  rasiIds: string[]; // Valid Rasi IDs containing at least 1 pada of this star
}

export interface PoruthamRasiStarOption {
  rasiId: string;
  rasiNameTa: string;
  rasiNameEn: string;
  starIndex: number;
  starNameTa: string;
  starNameEn: string;
  padaNoteTa?: string;
}

export type PoruthamStatus = 'uttamam' | 'mathimam' | 'porunthathu';

export interface PoruthamCriterionResult {
  id: string;
  nameTa: string;
  nameEn: string;
  status: PoruthamStatus;
  statusTa: string;
  statusEn: string;
  score: number; // 1 = uttamam, 0.5 = mathimam, 0 = porunthathu
  isEssential: boolean;
  detailTa: string;
  detailEn: string;
}

export interface ThirumanaPoruthamReport {
  brideName: string;
  brideNameEn: string;
  groomName: string;
  groomNameEn: string;
  brideRasiNameTa: string;
  brideRasiNameEn: string;
  brideRasiLordTa: string;
  brideRasiLordEn: string;
  brideStar: PoruthamStarInfo;
  groomRasiNameTa: string;
  groomRasiNameEn: string;
  groomRasiLordTa: string;
  groomRasiLordEn: string;
  groomStar: PoruthamStarInfo;
  criteria: PoruthamCriterionResult[];
  matchedCount: number; // Out of 10 (uttamam + mathimam count)
  uttamamCount: number;
  scoreOutOf10: number;
  verdictLevel: 'best' | 'good' | 'moderate' | 'caution';
  verdictTa: string;
  verdictEn: string;
  summaryTa: string;
  summaryEn: string;
  rajjuMatched: boolean;
  nadiMatched: boolean;
}

export interface AllMatchItem {
  rasiId: string;
  rasiNameTa: string;
  rasiNameEn: string;
  starIndex: number;
  starNameTa: string;
  starNameEn: string;
  matchedCount: number;
  scoreOutOf10: number;
  rajjuMatched: boolean;
  verdictLevel: ThirumanaPoruthamReport['verdictLevel'];
  verdictTa: string;
  verdictEn: string;
}

// 27 Nakshatrams with classical Tamil Panchangam attributes (Gana, Yoni, Rajju, Nadi, Rasi mapping)
export const PORUTHAM_STARS: PoruthamStarInfo[] = [
  { index: 0, nameTa: 'அஸ்வினி', nameEn: 'Ashwini', gana: 'deva', ganaTa: 'தேவ கணம்', ganaEn: 'Deva Gana', yoni: 'குதிரை', yoniEn: 'Horse', yoniGroup: 0, rajju: 'padha', rajjuTa: 'பாத ரஜ்ஜு', rajjuEn: 'Pada Rajju', nadi: 'vatham', nadiTa: 'வாத நாடி', nadiEn: 'Vatha Nadi', rasiIds: ['mesham'] },
  { index: 1, nameTa: 'பரணி', nameEn: 'Bharani', gana: 'manusha', ganaTa: 'மனித கணம்', ganaEn: 'Manusha Gana', yoni: 'யானை', yoniEn: 'Elephant', yoniGroup: 1, rajju: 'ooru', rajjuTa: 'தொடை ரஜ்ஜு', rajjuEn: 'Ooru Rajju', nadi: 'pittham', nadiTa: 'பித்த நாடி', nadiEn: 'Pitta Nadi', rasiIds: ['mesham'] },
  { index: 2, nameTa: 'கிருத்திகை', nameEn: 'Krittika', gana: 'rakshasa', ganaTa: 'இராட்சத கணம்', ganaEn: 'Rakshasa Gana', yoni: 'ஆடு', yoniEn: 'Sheep', yoniGroup: 2, rajju: 'nabhi', rajjuTa: 'உதர ரஜ்ஜு', rajjuEn: 'Nabhi Rajju', nadi: 'sleshma', nadiTa: 'சிலேத்தும நாடி', nadiEn: 'Sleshma Nadi', rasiIds: ['mesham', 'rishabam'] },
  { index: 3, nameTa: 'ரோகிணி', nameEn: 'Rohini', gana: 'manusha', ganaTa: 'மனித கணம்', ganaEn: 'Manusha Gana', yoni: 'பாம்பு', yoniEn: 'Serpent', yoniGroup: 3, rajju: 'kanta', rajjuTa: 'கழுத்து ரஜ்ஜு', rajjuEn: 'Kanta Rajju', nadi: 'sleshma', nadiTa: 'சிலேத்தும நாடி', nadiEn: 'Sleshma Nadi', rasiIds: ['rishabam'] },
  { index: 4, nameTa: 'மிருகசீரிடம்', nameEn: 'Mrigashira', gana: 'deva', ganaTa: 'தேவ கணம்', ganaEn: 'Deva Gana', yoni: 'பாம்பு', yoniEn: 'Serpent', yoniGroup: 3, rajju: 'siro', rajjuTa: 'தலை ரஜ்ஜு', rajjuEn: 'Siro Rajju', nadi: 'pittham', nadiTa: 'பித்த நாடி', nadiEn: 'Pitta Nadi', rasiIds: ['rishabam', 'mithunam'] },
  { index: 5, nameTa: 'திருவாதிரை', nameEn: 'Thiruvathirai', gana: 'manusha', ganaTa: 'மனித கணம்', ganaEn: 'Manusha Gana', yoni: 'நாய்', yoniEn: 'Dog', yoniGroup: 4, rajju: 'kanta', rajjuTa: 'கழுத்து ரஜ்ஜு', rajjuEn: 'Kanta Rajju', nadi: 'vatham', nadiTa: 'வாத நாடி', nadiEn: 'Vatha Nadi', rasiIds: ['mithunam'] },
  { index: 6, nameTa: 'புனர்பூசம்', nameEn: 'Punarpoosam', gana: 'deva', ganaTa: 'தேவ கணம்', ganaEn: 'Deva Gana', yoni: 'பூனை', yoniEn: 'Cat', yoniGroup: 5, rajju: 'nabhi', rajjuTa: 'உதர ரஜ்ஜு', rajjuEn: 'Nabhi Rajju', nadi: 'vatham', nadiTa: 'வாத நாடி', nadiEn: 'Vatha Nadi', rasiIds: ['mithunam', 'kadagam'] },
  { index: 7, nameTa: 'பூசம்', nameEn: 'Poosam', gana: 'deva', ganaTa: 'தேவ கணம்', ganaEn: 'Deva Gana', yoni: 'ஆடு', yoniEn: 'Sheep', yoniGroup: 2, rajju: 'ooru', rajjuTa: 'தொடை ரஜ்ஜு', rajjuEn: 'Ooru Rajju', nadi: 'pittham', nadiTa: 'பித்த நாடி', nadiEn: 'Pitta Nadi', rasiIds: ['kadagam'] },
  { index: 8, nameTa: 'ஆயில்யம்', nameEn: 'Ayilyam', gana: 'rakshasa', ganaTa: 'இராட்சத கணம்', ganaEn: 'Rakshasa Gana', yoni: 'பூனை', yoniEn: 'Cat', yoniGroup: 5, rajju: 'padha', rajjuTa: 'பாத ரஜ்ஜு', rajjuEn: 'Pada Rajju', nadi: 'sleshma', nadiTa: 'சிலேத்தும நாடி', nadiEn: 'Sleshma Nadi', rasiIds: ['kadagam'] },
  { index: 9, nameTa: 'மகம்', nameEn: 'Magam', gana: 'rakshasa', ganaTa: 'இராட்சத கணம்', ganaEn: 'Rakshasa Gana', yoni: 'எலி', yoniEn: 'Rat', yoniGroup: 6, rajju: 'padha', rajjuTa: 'பாத ரஜ்ஜு', rajjuEn: 'Pada Rajju', nadi: 'sleshma', nadiTa: 'சிலேத்தும நாடி', nadiEn: 'Sleshma Nadi', rasiIds: ['simmam'] },
  { index: 10, nameTa: 'பூரம்', nameEn: 'Pooram', gana: 'manusha', ganaTa: 'மனித கணம்', ganaEn: 'Manusha Gana', yoni: 'எலி', yoniEn: 'Rat', yoniGroup: 6, rajju: 'ooru', rajjuTa: 'தொடை ரஜ்ஜு', rajjuEn: 'Ooru Rajju', nadi: 'pittham', nadiTa: 'பித்த நாடி', nadiEn: 'Pitta Nadi', rasiIds: ['simmam'] },
  { index: 11, nameTa: 'உத்திரம்', nameEn: 'Uthiram', gana: 'manusha', ganaTa: 'மனித கணம்', ganaEn: 'Manusha Gana', yoni: 'பசு', yoniEn: 'Cow', yoniGroup: 7, rajju: 'nabhi', rajjuTa: 'உதர ரஜ்ஜு', rajjuEn: 'Nabhi Rajju', nadi: 'vatham', nadiTa: 'வாத நாடி', nadiEn: 'Vatha Nadi', rasiIds: ['simmam', 'kanni'] },
  { index: 12, nameTa: 'ஹஸ்தம்', nameEn: 'Hastham', gana: 'deva', ganaTa: 'தேவ கணம்', ganaEn: 'Deva Gana', yoni: 'எருமை', yoniEn: 'Buffalo', yoniGroup: 8, rajju: 'kanta', rajjuTa: 'கழுத்து ரஜ்ஜு', rajjuEn: 'Kanta Rajju', nadi: 'vatham', nadiTa: 'வாத நாடி', nadiEn: 'Vatha Nadi', rasiIds: ['kanni'] },
  { index: 13, nameTa: 'சித்திரை', nameEn: 'Chithirai', gana: 'rakshasa', ganaTa: 'இராட்சத கணம்', ganaEn: 'Rakshasa Gana', yoni: 'புலி', yoniEn: 'Tiger', yoniGroup: 9, rajju: 'siro', rajjuTa: 'தலை ரஜ்ஜு', rajjuEn: 'Siro Rajju', nadi: 'pittham', nadiTa: 'பித்த நாடி', nadiEn: 'Pitta Nadi', rasiIds: ['kanni', 'thulam'] },
  { index: 14, nameTa: 'சுவாதி', nameEn: 'Swathi', gana: 'deva', ganaTa: 'தேவ கணம்', ganaEn: 'Deva Gana', yoni: 'எருமை', yoniEn: 'Buffalo', yoniGroup: 8, rajju: 'kanta', rajjuTa: 'கழுத்து ரஜ்ஜு', rajjuEn: 'Kanta Rajju', nadi: 'sleshma', nadiTa: 'சிலேத்தும நாடி', nadiEn: 'Sleshma Nadi', rasiIds: ['thulam'] },
  { index: 15, nameTa: 'விசாகம்', nameEn: 'Visagam', gana: 'rakshasa', ganaTa: 'இராட்சத கணம்', ganaEn: 'Rakshasa Gana', yoni: 'புலி', yoniEn: 'Tiger', yoniGroup: 9, rajju: 'nabhi', rajjuTa: 'உதர ரஜ்ஜு', rajjuEn: 'Nabhi Rajju', nadi: 'sleshma', nadiTa: 'சிலேத்தும நாடி', nadiEn: 'Sleshma Nadi', rasiIds: ['thulam', 'vrischikam'] },
  { index: 16, nameTa: 'அனுஷம்', nameEn: 'Anusham', gana: 'deva', ganaTa: 'தேவ கணம்', ganaEn: 'Deva Gana', yoni: 'மான்', yoniEn: 'Deer', yoniGroup: 10, rajju: 'ooru', rajjuTa: 'தொடை ரஜ்ஜு', rajjuEn: 'Ooru Rajju', nadi: 'pittham', nadiTa: 'பித்த நாடி', nadiEn: 'Pitta Nadi', rasiIds: ['vrischikam'] },
  { index: 17, nameTa: 'கேட்டை', nameEn: 'Kettai', gana: 'rakshasa', ganaTa: 'இராட்சத கணம்', ganaEn: 'Rakshasa Gana', yoni: 'மான்', yoniEn: 'Deer', yoniGroup: 10, rajju: 'padha', rajjuTa: 'பாத ரஜ்ஜு', rajjuEn: 'Pada Rajju', nadi: 'vatham', nadiTa: 'வாத நாடி', nadiEn: 'Vatha Nadi', rasiIds: ['vrischikam'] },
  { index: 18, nameTa: 'மூலம்', nameEn: 'Moolam', gana: 'rakshasa', ganaTa: 'இராட்சத கணம்', ganaEn: 'Rakshasa Gana', yoni: 'நாய்', yoniEn: 'Dog', yoniGroup: 4, rajju: 'padha', rajjuTa: 'பாத ரஜ்ஜு', rajjuEn: 'Pada Rajju', nadi: 'vatham', nadiTa: 'வாத நாடி', nadiEn: 'Vatha Nadi', rasiIds: ['dhanusu'] },
  { index: 19, nameTa: 'பூராடம்', nameEn: 'Pooradam', gana: 'manusha', ganaTa: 'மனித கணம்', ganaEn: 'Manusha Gana', yoni: 'குரங்கு', yoniEn: 'Monkey', yoniGroup: 11, rajju: 'ooru', rajjuTa: 'தொடை ரஜ்ஜு', rajjuEn: 'Ooru Rajju', nadi: 'pittham', nadiTa: 'பித்த நாடி', nadiEn: 'Pitta Nadi', rasiIds: ['dhanusu'] },
  { index: 20, nameTa: 'உத்திராடம்', nameEn: 'Uthiradam', gana: 'manusha', ganaTa: 'மனித கணம்', ganaEn: 'Manusha Gana', yoni: 'கீரி', yoniEn: 'Mongoose', yoniGroup: 12, rajju: 'nabhi', rajjuTa: 'உதர ரஜ்ஜு', rajjuEn: 'Nabhi Rajju', nadi: 'sleshma', nadiTa: 'சிலேத்தும நாடி', nadiEn: 'Sleshma Nadi', rasiIds: ['dhanusu', 'makaram'] },
  { index: 21, nameTa: 'திருவோணம்', nameEn: 'Thiruvonam', gana: 'deva', ganaTa: 'தேவ கணம்', ganaEn: 'Deva Gana', yoni: 'குரங்கு', yoniEn: 'Monkey', yoniGroup: 11, rajju: 'kanta', rajjuTa: 'கழுத்து ரஜ்ஜு', rajjuEn: 'Kanta Rajju', nadi: 'sleshma', nadiTa: 'சிலேத்தும நாடி', nadiEn: 'Sleshma Nadi', rasiIds: ['makaram'] },
  { index: 22, nameTa: 'அவிட்டம்', nameEn: 'Avittam', gana: 'rakshasa', ganaTa: 'இராட்சத கணம்', ganaEn: 'Rakshasa Gana', yoni: 'சிங்கம்', yoniEn: 'Lion', yoniGroup: 13, rajju: 'siro', rajjuTa: 'தலை ரஜ்ஜு', rajjuEn: 'Siro Rajju', nadi: 'pittham', nadiTa: 'பித்த நாடி', nadiEn: 'Pitta Nadi', rasiIds: ['makaram', 'kumbam'] },
  { index: 23, nameTa: 'சதயம்', nameEn: 'Sathayam', gana: 'rakshasa', ganaTa: 'இராட்சத கணம்', ganaEn: 'Rakshasa Gana', yoni: 'குதிரை', yoniEn: 'Horse', yoniGroup: 0, rajju: 'kanta', rajjuTa: 'கழுத்து ரஜ்ஜு', rajjuEn: 'Kanta Rajju', nadi: 'vatham', nadiTa: 'வாத நாடி', nadiEn: 'Vatha Nadi', rasiIds: ['kumbam'] },
  { index: 24, nameTa: 'பூரட்டாதி', nameEn: 'Poorattathi', gana: 'manusha', ganaTa: 'மனித கணம்', ganaEn: 'Manusha Gana', yoni: 'சிங்கம்', yoniEn: 'Lion', yoniGroup: 13, rajju: 'nabhi', rajjuTa: 'உதர ரஜ்ஜு', rajjuEn: 'Nabhi Rajju', nadi: 'vatham', nadiTa: 'வாத நாடி', nadiEn: 'Vatha Nadi', rasiIds: ['kumbam', 'meenam'] },
  { index: 25, nameTa: 'உத்திரட்டாதி', nameEn: 'Uthirattathi', gana: 'manusha', ganaTa: 'மனித கணம்', ganaEn: 'Manusha Gana', yoni: 'பசு', yoniEn: 'Cow', yoniGroup: 7, rajju: 'ooru', rajjuTa: 'தொடை ரஜ்ஜு', rajjuEn: 'Ooru Rajju', nadi: 'pittham', nadiTa: 'பித்த நாடி', nadiEn: 'Pitta Nadi', rasiIds: ['meenam'] },
  { index: 26, nameTa: 'ரேவதி', nameEn: 'Revathi', gana: 'deva', ganaTa: 'தேவ கணம்', ganaEn: 'Deva Gana', yoni: 'யானை', yoniEn: 'Elephant', yoniGroup: 1, rajju: 'padha', rajjuTa: 'பாத ரஜ்ஜு', rajjuEn: 'Pada Rajju', nadi: 'sleshma', nadiTa: 'சிலேத்தும நாடி', nadiEn: 'Sleshma Nadi', rasiIds: ['meenam'] },
];

// Enemy Yoni animal group pairs
const YONI_ENEMIES: [number, number][] = [
  [0, 8],
  [1, 13],
  [2, 11],
  [3, 12],
  [4, 10],
  [5, 6],
  [7, 9],
];

// Classical Vedhai opposing pairs
const VEDHAI_PAIRS: [number, number][] = [
  [0, 17],
  [1, 16],
  [2, 15],
  [3, 14],
  [5, 21],
  [6, 20],
  [7, 19],
  [8, 18],
  [9, 26],
  [10, 25],
  [11, 24],
  [12, 23],
  [4, 13],
  [13, 22],
  [4, 22],
];

// Classical Tamil Vasiya Rasi table (Bride Rasi ID -> compatible Groom Rasi IDs)
const VASIYA_MAP: Record<string, string[]> = {
  mesham: ['simmam', 'vrischikam'],
  rishabam: ['kadagam', 'thulam'],
  mithunam: ['kanni'],
  kadagam: ['vrischikam', 'dhanusu'],
  simmam: ['thulam'],
  kanni: ['mithunam', 'meenam'],
  thulam: ['makaram', 'kanni'],
  vrischikam: ['kadagam', 'kanni'],
  dhanusu: ['meenam'],
  makaram: ['mesham', 'kumbam'],
  kumbam: ['mesham'],
  meenam: ['makaram'],
};

// Planetary friendship table for Rasi Athipathi Porutham
type PlanetRelation = 'friend' | 'neutral' | 'enemy';

const PLANET_RELATIONS: Record<string, Record<string, PlanetRelation>> = {
  சூரியன்: { சூரியன்: 'friend', சந்திரன்: 'friend', செவ்வாய்: 'friend', குரு: 'friend', புதன்: 'neutral', சுக்கிரன்: 'enemy', சனி: 'enemy' },
  சந்திரன்: { சூரியன்: 'friend', சந்திரன்: 'friend', புதன்: 'friend', செவ்வாய்: 'neutral', குரு: 'neutral', சுக்கிரன்: 'neutral', சனி: 'neutral' },
  செவ்வாய்: { சூரியன்: 'friend', சந்திரன்: 'friend', செவ்வாய்: 'friend', குரு: 'friend', சுக்கிரன்: 'neutral', சனி: 'neutral', புதன்: 'enemy' },
  புதன்: { சூரியன்: 'friend', புதன்: 'friend', சுக்கிரன்: 'friend', செவ்வாய்: 'neutral', குரு: 'neutral', சனி: 'neutral', சந்திரன்: 'enemy' },
  குரு: { சூரியன்: 'friend', சந்திரன்: 'friend', செவ்வாய்: 'friend', குரு: 'friend', சனி: 'neutral', புதன்: 'enemy', சுக்கிரன்: 'enemy' },
  சுக்கிரன்: { புதன்: 'friend', சுக்கிரன்: 'friend', சனி: 'friend', செவ்வாய்: 'neutral', குரு: 'neutral', சூரியன்: 'enemy', சந்திரன்: 'enemy' },
  சனி: { புதன்: 'friend', சுக்கிரன்: 'friend', சனி: 'friend', குரு: 'neutral', சூரியன்: 'enemy', சந்திரன்: 'enemy', செவ்வாய்: 'enemy' },
};

// Same-star allowed auspicious list
const SAME_STAR_AUSPICIOUS = new Set([3, 5, 9, 12, 15, 21, 20, 25]);

export function getStarsForRasi(rasiId: string): PoruthamStarInfo[] {
  return PORUTHAM_STARS.filter((s) => s.rasiIds.includes(rasiId));
}

export function getAllRasiStarPairs(): PoruthamRasiStarOption[] {
  const pairs: PoruthamRasiStarOption[] = [];
  for (const rasi of RASI_LIST) {
    const stars = getStarsForRasi(rasi.id);
    for (const s of stars) {
      pairs.push({
        rasiId: rasi.id,
        rasiNameTa: rasi.nameTa,
        rasiNameEn: rasi.nameEn,
        starIndex: s.index,
        starNameTa: s.nameTa,
        starNameEn: s.nameEn,
      });
    }
  }
  return pairs;
}

function statusLabelTa(status: PoruthamStatus): string {
  if (status === 'uttamam') return 'உத்தமம்';
  if (status === 'mathimam') return 'மத்திமம்';
  return 'பொருந்தாது';
}

function statusLabelEn(status: PoruthamStatus): string {
  if (status === 'uttamam') return 'Excellent';
  if (status === 'mathimam') return 'Moderate';
  return 'Not Matched';
}

export function evaluateThirumanaPorutham(params: {
  brideName: string;
  brideRasiId: string;
  brideStarIndex: number;
  groomName: string;
  groomRasiId: string;
  groomStarIndex: number;
}): ThirumanaPoruthamReport {
  const brideRasi = RASI_LIST.find((r) => r.id === params.brideRasiId) ?? RASI_LIST[0];
  const groomRasi = RASI_LIST.find((r) => r.id === params.groomRasiId) ?? RASI_LIST[0];
  const brideStar = PORUTHAM_STARS[params.brideStarIndex] ?? PORUTHAM_STARS[0];
  const groomStar = PORUTHAM_STARS[params.groomStarIndex] ?? PORUTHAM_STARS[0];

  // Count from Bride to Groom (1..27 for star, 1..12 for Rasi)
  const starCount = ((groomStar.index - brideStar.index + 27) % 27) + 1;
  const rasiCount = ((groomRasi.index - brideRasi.index + 12) % 12) + 1;

  // 1. Dina Porutham
  const dinaMod = starCount % 9 === 0 ? 9 : starCount % 9;
  let dinaStatus: PoruthamStatus = 'porunthathu';
  let dinaDetail = `பெண் நட்சத்திரத்திலிருந்து ${starCount}-வது நட்சத்திரம் — சாதாரண நிலை.`;
  let dinaDetailEn = `Star #${starCount} from bride's star — ordinary alignment.`;
  if (starCount === 1 && SAME_STAR_AUSPICIOUS.has(brideStar.index)) {
    dinaStatus = 'mathimam';
    dinaDetail = 'ஏக நட்சத்திரம் — சிறப்பு விதிப்படி மத்திம பொருத்தம் உண்டு.';
    dinaDetailEn = 'Same Nakshatram — acceptable moderate match under classical exception.';
  } else if ([2, 4, 6, 8, 9].includes(dinaMod) && starCount !== 27) {
    dinaStatus = 'uttamam';
    dinaDetail = `பெண் நட்சத்திரத்திலிருந்து ${starCount}-வது நட்சத்திரம் — ஆயுள் மற்றும் ஆரோக்கியத்திற்கு உத்தமம்.`;
    dinaDetailEn = `Star #${starCount} from bride's star — excellent for longevity and good health.`;
  } else if (starCount === 27) {
    dinaStatus = brideRasi.id === groomRasi.id ? 'mathimam' : 'uttamam';
    dinaDetail = '27-வது நட்சத்திரம் — குடும்ப நலத்திற்கு உகந்த பொருத்தம்.';
    dinaDetailEn = '27th star position — favorable alignment for family well-being.';
  }

  // 2. Gana Porutham
  let ganaStatus: PoruthamStatus = 'porunthathu';
  let ganaDetail = `${brideStar.ganaTa} (மணமகள்) · ${groomStar.ganaTa} (மணமகன்)`;
  let ganaDetailEn = `${brideStar.ganaEn} (Bride) · ${groomStar.ganaEn} (Groom)`;
  if (brideStar.gana === groomStar.gana) {
    ganaStatus = 'uttamam';
    ganaDetail = `இருவரும் ${brideStar.ganaTa} — மன ஒற்றுமைக்கு மிக உத்தமம்.`;
    ganaDetailEn = `Both belong to ${brideStar.ganaEn} — excellent for emotional harmony.`;
  } else if (
    (brideStar.gana === 'deva' && groomStar.gana === 'manusha') ||
    (brideStar.gana === 'manusha' && groomStar.gana === 'deva')
  ) {
    ganaStatus = 'uttamam';
    ganaDetail = `${brideStar.ganaTa} மற்றும் ${groomStar.ganaTa} — இணக்கமான உத்தம பொருத்தம்.`;
    ganaDetailEn = `${brideStar.ganaEn} & ${groomStar.ganaEn} — highly compatible temperaments.`;
  } else if (brideStar.gana === 'deva' && groomStar.gana === 'rakshasa') {
    ganaStatus = 'mathimam';
    ganaDetail = 'தேவ கணம் (மணமகள்) · இராட்சத கணம் (மணமகன்) — மத்திம பொருத்தம்.';
    ganaDetailEn = 'Deva Gana (Bride) · Rakshasa Gana (Groom) — moderate compatibility.';
  } else if (brideStar.gana === 'manusha' && groomStar.gana === 'rakshasa' && starCount >= 14) {
    ganaStatus = 'mathimam';
    ganaDetail = '14 நட்சத்திரங்களுக்கு மேல் உள்ளதால் மத்திம பொருத்தம் உண்டு.';
    ganaDetailEn = 'Star distance is 14+ — acceptable moderate compatibility.';
  } else {
    ganaStatus = 'porunthathu';
    ganaDetail = `${brideStar.ganaTa} · ${groomStar.ganaTa} — கணப் பொருத்தம் இல்லை.`;
    ganaDetailEn = `${brideStar.ganaEn} · ${groomStar.ganaEn} — Gana temperaments do not align.`;
  }

  // 3. Mahendra Porutham
  const mahendraSet = new Set([4, 7, 10, 13, 16, 19, 22, 25]);
  const mahendraStatus: PoruthamStatus = mahendraSet.has(starCount) ? 'uttamam' : 'porunthathu';
  const mahendraDetail =
    mahendraStatus === 'uttamam'
      ? `${starCount}-வது நட்சத்திரம் — செல்வ வளம் மற்றும் சந்ததி விருத்திக்கு உத்தமம்.`
      : `${starCount}-வது நட்சத்திரம் — மகேந்திரப் பொருத்தம் இல்லை (ஏனைய பொருத்தங்கள் பலமாக இருந்தால் ஏற்கலாம்).`;
  const mahendraDetailEn =
    mahendraStatus === 'uttamam'
      ? `Star #${starCount} — auspicious for prosperity, growth, and progeny.`
      : `Star #${starCount} — no Mahendra match (acceptable when core Poruthams are strong).`;

  // 4. Stree Deerga Porutham
  let streeStatus: PoruthamStatus = 'porunthathu';
  let streeDetail = '';
  let streeDetailEn = '';
  if (starCount >= 13) {
    streeStatus = 'uttamam';
    streeDetail = `${starCount} நட்சத்திர இடைவெளி (13-க்கு மேல்) — சுபிக்ஷத்திற்கு மிக உத்தமம்.`;
    streeDetailEn = `Star distance ${starCount} (13+) — excellent for lasting prosperity.`;
  } else if (starCount >= 7) {
    streeStatus = 'mathimam';
    streeDetail = `${starCount} நட்சத்திர இடைவெளி (7 முதல் 12 வரை) — மத்திம பொருத்தம்.`;
    streeDetailEn = `Star distance ${starCount} (7–12) — moderate match.`;
  } else {
    streeStatus = 'porunthathu';
    streeDetail = `${starCount} நட்சத்திர இடைவெளி — ஸ்திரீ தீர்க்கம் குறைவு.`;
    streeDetailEn = `Star distance ${starCount} — short interval (below 7).`;
  }

  // 5. Yoni Porutham
  const isEnemyYoni = YONI_ENEMIES.some(
    ([a, b]) =>
      (brideStar.yoniGroup === a && groomStar.yoniGroup === b) ||
      (brideStar.yoniGroup === b && groomStar.yoniGroup === a)
  );
  let yoniStatus: PoruthamStatus = 'mathimam';
  let yoniDetail = '';
  let yoniDetailEn = '';
  if (brideStar.yoniGroup === groomStar.yoniGroup) {
    yoniStatus = 'uttamam';
    yoniDetail = `இருவருக்கும் ${brideStar.yoni} யோனி — தாம்பத்திய அன்பிற்கு மிக உத்தமம்.`;
    yoniDetailEn = `Both share ${brideStar.yoniEn} Yoni — excellent marital affection and bonding.`;
  } else if (isEnemyYoni) {
    yoniStatus = 'porunthathu';
    yoniDetail = `${brideStar.yoni} · ${groomStar.yoni} பகை யோனிகள் — பொருந்தாது.`;
    yoniDetailEn = `${brideStar.yoniEn} · ${groomStar.yoniEn} opposing Yonis — not compatible.`;
  } else {
    yoniStatus = 'uttamam';
    yoniDetail = `${brideStar.yoni} · ${groomStar.yoni} — பகையில்லாத நல்ல யோனிப் பொருத்தம்.`;
    yoniDetailEn = `${brideStar.yoniEn} · ${groomStar.yoniEn} — friendly, non-conflicting Yoni pairing.`;
  }

  // 6. Rasi Porutham
  let rasiStatus: PoruthamStatus = 'porunthathu';
  let rasiDetail = '';
  let rasiDetailEn = '';
  if (rasiCount === 1) {
    rasiStatus = 'uttamam';
    rasiDetail = `இருவரும் ${brideRasi.nameTa} ராசி (ஏக ராசி) — கருத்து ஒற்றுமைக்கு உத்தமம்.`;
    rasiDetailEn = `Same Rasi (${brideRasi.nameEn}) — strong alignment of mindset and goals.`;
  } else if ([7, 9, 10, 11, 12].includes(rasiCount)) {
    rasiStatus = 'uttamam';
    rasiDetail = `பெண் ராசியிலிருந்து ${rasiCount}-வது ராசி — குடும்ப விருத்திக்கு மிக உத்தமம்.`;
    rasiDetailEn = `Rasi #${rasiCount} from bride's Rasi — highly auspicious for family growth.`;
  } else if ([3, 4].includes(rasiCount)) {
    rasiStatus = 'mathimam';
    rasiDetail = `பெண் ராசியிலிருந்து ${rasiCount}-வது ராசி — மத்திம பொருத்தம்.`;
    rasiDetailEn = `Rasi #${rasiCount} from bride's Rasi — moderate compatibility.`;
  } else {
    rasiStatus = 'porunthathu';
    rasiDetail = `பெண் ராசியிலிருந்து ${rasiCount}-வது ராசி — சஷ்டாஷ்டக / இரு-பன்னிரண்டு அமைப்பு.`;
    rasiDetailEn = `Rasi #${rasiCount} from bride's Rasi — Shashtashtaka / challenging spacing.`;
  }

  // 7. Rasi Athipathi Porutham
  const rel1 = PLANET_RELATIONS[brideRasi.lordTa]?.[groomRasi.lordTa] ?? 'neutral';
  const rel2 = PLANET_RELATIONS[groomRasi.lordTa]?.[brideRasi.lordTa] ?? 'neutral';
  let athipathiStatus: PoruthamStatus = 'mathimam';
  let athipathiDetail = '';
  let athipathiDetailEn = '';
  if (brideRasi.lordTa === groomRasi.lordTa || (rel1 === 'friend' && rel2 === 'friend')) {
    athipathiStatus = 'uttamam';
    athipathiDetail = `${brideRasi.lordTa} · ${groomRasi.lordTa} நட்பு கிரகங்கள் — மிக உத்தமம்.`;
    athipathiDetailEn = `${brideRasi.lordEn} & ${groomRasi.lordEn} are friendly lords — excellent match.`;
  } else if (rel1 !== 'enemy' && rel2 !== 'enemy') {
    athipathiStatus = 'uttamam';
    athipathiDetail = `${brideRasi.lordTa} · ${groomRasi.lordTa} சம/நட்பு உறவு — நல்ல பொருத்தம்.`;
    athipathiDetailEn = `${brideRasi.lordEn} & ${groomRasi.lordEn} share neutral/friendly harmony — good match.`;
  } else if (rel1 === 'friend' || rel2 === 'friend') {
    athipathiStatus = 'mathimam';
    athipathiDetail = `${brideRasi.lordTa} · ${groomRasi.lordTa} — ஒருவழி நட்பு (மத்திமம்).`;
    athipathiDetailEn = `${brideRasi.lordEn} & ${groomRasi.lordEn} — one-way planetary friendship (moderate).`;
  } else {
    athipathiStatus = 'porunthathu';
    athipathiDetail = `${brideRasi.lordTa} · ${groomRasi.lordTa} பகை கிரகங்கள் — அதிபதிப் பொருத்தம் இல்லை.`;
    athipathiDetailEn = `${brideRasi.lordEn} & ${groomRasi.lordEn} are opposing lords — not matched.`;
  }

  // 8. Vasiya Porutham
  const vasiya1 = (VASIYA_MAP[brideRasi.id] ?? []).includes(groomRasi.id);
  const vasiya2 = (VASIYA_MAP[groomRasi.id] ?? []).includes(brideRasi.id);
  const vasiyaStatus: PoruthamStatus = vasiya1 || vasiya2 ? 'uttamam' : 'porunthathu';
  const vasiyaDetail =
    vasiyaStatus === 'uttamam'
      ? `${brideRasi.nameTa} · ${groomRasi.nameTa} இடையே வசிய ஈர்ப்பு உண்டு — உத்தமம்.`
      : 'வசியப் பொருத்தம் இல்லை (கட்டாயப் பொருத்தமல்ல; மற்ற பொருத்தங்கள் போதுமானது).';
  const vasiyaDetailEn =
    vasiyaStatus === 'uttamam'
      ? `Natural magnetic attraction between ${brideRasi.nameEn} & ${groomRasi.nameEn} — excellent.`
      : 'No Vasiya match (optional criterion; other core Poruthams carry higher weight).';

  // 9. Rajju Porutham (Essential)
  const rajjuMatched = brideStar.rajju !== groomStar.rajju;
  const rajjuStatus: PoruthamStatus = rajjuMatched ? 'uttamam' : 'porunthathu';
  const rajjuDetail = rajjuMatched
    ? `${brideStar.rajjuTa} (மணமகள்) · ${groomStar.rajjuTa} (மணமகன்) — வெவ்வேறு ரஜ்ஜு என்பதால் மாங்கல்ய பலத்திற்கு மிக உத்தமம்.`
    : `இருவருக்கும் ஒரே ரஜ்ஜு (${brideStar.rajjuTa}) — ஏக ரஜ்ஜு தவிர்ப்பது பாரம்பரிய மரபு.`;
  const rajjuDetailEn = rajjuMatched
    ? `${brideStar.rajjuEn} (Bride) · ${groomStar.rajjuEn} (Groom) — distinct Rajju groups ensure strong marital longevity.`
    : `Both fall under ${brideStar.rajjuEn} — same Rajju is traditionally avoided.`;

  // 10. Vedhai Porutham
  const hasVedhai = VEDHAI_PAIRS.some(
    ([a, b]) =>
      (brideStar.index === a && groomStar.index === b) ||
      (brideStar.index === b && groomStar.index === a)
  );
  const vedhaiStatus: PoruthamStatus = !hasVedhai ? 'uttamam' : 'porunthathu';
  const vedhaiDetail = !hasVedhai
    ? 'வேதை தோஷம் இல்லை — தடைகளற்ற சுப வாழ்க்கைக்கு உத்தமம்.'
    : `${brideStar.nameTa} · ${groomStar.nameTa} வேதை நட்சத்திரங்கள் — தவிர்ப்பது நலம்.`;
  const vedhaiDetailEn = !hasVedhai
    ? 'No Vedhai affliction — auspicious for an obstacle-free married life.'
    : `${brideStar.nameEn} & ${groomStar.nameEn} form a Vedhai pair — best avoided.`;

  const criteria: PoruthamCriterionResult[] = [
    {
      id: 'dina',
      nameTa: '1. தினப் பொருத்தம்',
      nameEn: '1. Dina Porutham',
      status: dinaStatus,
      statusTa: statusLabelTa(dinaStatus),
      statusEn: statusLabelEn(dinaStatus),
      score: dinaStatus === 'uttamam' ? 1 : dinaStatus === 'mathimam' ? 0.5 : 0,
      isEssential: true,
      detailTa: dinaDetail,
      detailEn: dinaDetailEn,
    },
    {
      id: 'gana',
      nameTa: '2. கணப் பொருத்தம்',
      nameEn: '2. Gana Porutham',
      status: ganaStatus,
      statusTa: statusLabelTa(ganaStatus),
      statusEn: statusLabelEn(ganaStatus),
      score: ganaStatus === 'uttamam' ? 1 : ganaStatus === 'mathimam' ? 0.5 : 0,
      isEssential: true,
      detailTa: ganaDetail,
      detailEn: ganaDetailEn,
    },
    {
      id: 'mahendra',
      nameTa: '3. மகேந்திரப் பொருத்தம்',
      nameEn: '3. Mahendra Porutham',
      status: mahendraStatus,
      statusTa: statusLabelTa(mahendraStatus),
      statusEn: statusLabelEn(mahendraStatus),
      score: mahendraStatus === 'uttamam' ? 1 : 0,
      isEssential: false,
      detailTa: mahendraDetail,
      detailEn: mahendraDetailEn,
    },
    {
      id: 'stree',
      nameTa: '4. ஸ்திரீ தீர்க்கப் பொருத்தம்',
      nameEn: '4. Stree Deerga Porutham',
      status: streeStatus,
      statusTa: statusLabelTa(streeStatus),
      statusEn: statusLabelEn(streeStatus),
      score: streeStatus === 'uttamam' ? 1 : streeStatus === 'mathimam' ? 0.5 : 0,
      isEssential: false,
      detailTa: streeDetail,
      detailEn: streeDetailEn,
    },
    {
      id: 'yoni',
      nameTa: '5. யோனிப் பொருத்தம்',
      nameEn: '5. Yoni Porutham',
      status: yoniStatus,
      statusTa: statusLabelTa(yoniStatus),
      statusEn: statusLabelEn(yoniStatus),
      score: yoniStatus === 'uttamam' ? 1 : 0,
      isEssential: true,
      detailTa: yoniDetail,
      detailEn: yoniDetailEn,
    },
    {
      id: 'rasi',
      nameTa: '6. ராசிப் பொருத்தம்',
      nameEn: '6. Rasi Porutham',
      status: rasiStatus,
      statusTa: statusLabelTa(rasiStatus),
      statusEn: statusLabelEn(rasiStatus),
      score: rasiStatus === 'uttamam' ? 1 : rasiStatus === 'mathimam' ? 0.5 : 0,
      isEssential: true,
      detailTa: rasiDetail,
      detailEn: rasiDetailEn,
    },
    {
      id: 'athipathi',
      nameTa: '7. ராசி அதிபதிப் பொருத்தம்',
      nameEn: '7. Rasi Athipathi Porutham',
      status: athipathiStatus,
      statusTa: statusLabelTa(athipathiStatus),
      statusEn: statusLabelEn(athipathiStatus),
      score: athipathiStatus === 'uttamam' ? 1 : athipathiStatus === 'mathimam' ? 0.5 : 0,
      isEssential: false,
      detailTa: athipathiDetail,
      detailEn: athipathiDetailEn,
    },
    {
      id: 'vasiya',
      nameTa: '8. வசியப் பொருத்தம்',
      nameEn: '8. Vasiya Porutham',
      status: vasiyaStatus,
      statusTa: statusLabelTa(vasiyaStatus),
      statusEn: statusLabelEn(vasiyaStatus),
      score: vasiyaStatus === 'uttamam' ? 1 : 0,
      isEssential: false,
      detailTa: vasiyaDetail,
      detailEn: vasiyaDetailEn,
    },
    {
      id: 'rajju',
      nameTa: '9. ரஜ்ஜுப் பொருத்தம்',
      nameEn: '9. Rajju Porutham',
      status: rajjuStatus,
      statusTa: statusLabelTa(rajjuStatus),
      statusEn: statusLabelEn(rajjuStatus),
      score: rajjuStatus === 'uttamam' ? 1 : 0,
      isEssential: true,
      detailTa: rajjuDetail,
      detailEn: rajjuDetailEn,
    },
    {
      id: 'vedhai',
      nameTa: '10. வேதைப் பொருத்தம்',
      nameEn: '10. Vedhai Porutham',
      status: vedhaiStatus,
      statusTa: statusLabelTa(vedhaiStatus),
      statusEn: statusLabelEn(vedhaiStatus),
      score: vedhaiStatus === 'uttamam' ? 1 : 0,
      isEssential: false,
      detailTa: vedhaiDetail,
      detailEn: vedhaiDetailEn,
    },
  ];

  const matchedCount = criteria.filter((c) => c.status !== 'porunthathu').length;
  const uttamamCount = criteria.filter((c) => c.status === 'uttamam').length;
  const scoreOutOf10 = Number(criteria.reduce((sum, c) => sum + c.score, 0).toFixed(1));
  const nadiMatched = brideStar.nadi !== groomStar.nadi;

  let verdictLevel: ThirumanaPoruthamReport['verdictLevel'] = 'moderate';
  let verdictTa = 'மத்திம பொருத்தம்';
  let verdictEn = 'Moderate Match';
  let summaryTa = 'நடுத்தர பொருத்தம் உள்ளது. ஜாதக கட்ட ஆய்வுடன் முடிவெடுப்பது சிறப்பு.';
  let summaryEn = 'Moderate star compatibility. Reviewing the full birth chart before finalizing is advised.';

  if (!rajjuMatched || hasVedhai) {
    verdictLevel = 'caution';
    verdictTa = !rajjuMatched ? 'ரஜ்ஜு பொருத்தம் இல்லை' : 'வேதை தோஷம் உள்ளது';
    verdictEn = !rajjuMatched ? 'Rajju Not Matched' : 'Vedhai Dosham Present';
    summaryTa =
      'ரஜ்ஜு மற்றும் வேதை பொருத்தங்கள் திருமணத்தில் மிக முக்கியமானவை. அனுபவம் வாய்ந்த ஜோதிடரிடம் முழு ஜாதக பரிசீலனை செய்வது நலம்.';
    summaryEn =
      'Rajju and Vedhai are vital considerations in Tamil marriage matching. Please consult an experienced astrologer for full horoscope verification.';
  } else if (matchedCount >= 8 && yoniStatus !== 'porunthathu') {
    verdictLevel = 'best';
    verdictTa = 'மிக உத்தமமான பொருத்தம்';
    verdictEn = 'Highly Auspicious Match';
    summaryTa =
      'ரஜ்ஜு உட்பட முக்கிய நட்சத்திர & ராசிப் பொருத்தங்கள் சிறப்பாக அமைந்துள்ளன. திருமணத்திற்கு மிக உகந்த ஜோடி.';
    summaryEn =
      'Essential Rasi and Nakshatram factors including Rajju align splendidly. A highly compatible pair for marriage.';
  } else if (matchedCount >= 6) {
    verdictLevel = 'good';
    verdictTa = 'உத்தமமான பொருத்தம்';
    verdictEn = 'Good Match';
    summaryTa =
      'ரஜ்ஜு பொருத்தத்துடன் 6-க்கும் மேற்பட்ட முக்கியப் பொருத்தங்கள் பொருந்துகின்றன. சுப திருமணத்திற்கு ஏற்றது.';
    summaryEn =
      'Rajju matches along with 6+ key criteria. Well-suited and favorable for marriage.';
  } else if (matchedCount >= 5) {
    verdictLevel = 'moderate';
    verdictTa = 'மத்திம பொருத்தம்';
    verdictEn = 'Moderate Match';
    summaryTa =
      'ரஜ்ஜு பொருத்தம் உண்டு; எனினும் நட்சத்திரப் பொருத்தங்கள் மிதமாக உள்ளதால் ஜாதக தசா-சந்தி மற்றும் கிரக நிலையைப் பார்ப்பது நலம்.';
    summaryEn =
      'Rajju is matched, though star score is moderate. Check Dasa-Sandhi and planetary positions in the full horoscope.';
  } else {
    verdictLevel = 'caution';
    verdictTa = 'குறைந்த பொருத்தம்';
    verdictEn = 'Low Compatibility';
    summaryTa =
      'பொருத்தங்களின் எண்ணிக்கை குறைவாக உள்ளது. வேறு பொருத்தமான ராசி / நட்சத்திரங்களைப் பரிசீலிக்கலாம்.';
    summaryEn =
      'Overall Porutham count is low. Consider exploring other compatible Rasi & Nakshatram pairings.';
  }

  return {
    brideName: params.brideName.trim() || 'மணமகள்',
    brideNameEn: params.brideName.trim() || 'Bride',
    groomName: params.groomName.trim() || 'மணமகன்',
    groomNameEn: params.groomName.trim() || 'Groom',
    brideRasiNameTa: brideRasi.nameTa,
    brideRasiNameEn: brideRasi.nameEn,
    brideRasiLordTa: brideRasi.lordTa,
    brideRasiLordEn: brideRasi.lordEn,
    brideStar,
    groomRasiNameTa: groomRasi.nameTa,
    groomRasiNameEn: groomRasi.nameEn,
    groomRasiLordTa: groomRasi.lordTa,
    groomRasiLordEn: groomRasi.lordEn,
    groomStar,
    criteria,
    matchedCount,
    uttamamCount,
    scoreOutOf10,
    verdictLevel,
    verdictTa,
    verdictEn,
    summaryTa,
    summaryEn,
    rajjuMatched,
    nadiMatched,
  };
}

export function getAllMatchesForPerson(params: {
  role: 'bride' | 'groom';
  rasiId: string;
  starIndex: number;
}): AllMatchItem[] {
  const allPairs = getAllRasiStarPairs();
  return allPairs
    .map((pair) => {
      const report =
        params.role === 'bride'
          ? evaluateThirumanaPorutham({
              brideName: 'மணமகள்',
              brideRasiId: params.rasiId,
              brideStarIndex: params.starIndex,
              groomName: 'மணமகன்',
              groomRasiId: pair.rasiId,
              groomStarIndex: pair.starIndex,
            })
          : evaluateThirumanaPorutham({
              brideName: 'மணமகள்',
              brideRasiId: pair.rasiId,
              brideStarIndex: pair.starIndex,
              groomName: 'மணமகன்',
              groomRasiId: params.rasiId,
              groomStarIndex: params.starIndex,
            });
      return {
        rasiId: pair.rasiId,
        rasiNameTa: pair.rasiNameTa,
        rasiNameEn: pair.rasiNameEn,
        starIndex: pair.starIndex,
        starNameTa: pair.starNameTa,
        starNameEn: pair.starNameEn,
        matchedCount: report.matchedCount,
        scoreOutOf10: report.scoreOutOf10,
        rajjuMatched: report.rajjuMatched,
        verdictLevel: report.verdictLevel,
        verdictTa: report.verdictTa,
        verdictEn: report.verdictEn,
      };
    })
    .sort((a, b) => {
      if (a.rajjuMatched !== b.rajjuMatched) return a.rajjuMatched ? -1 : 1;
      if (b.matchedCount !== a.matchedCount) return b.matchedCount - a.matchedCount;
      return b.scoreOutOf10 - a.scoreOutOf10;
    });
}
