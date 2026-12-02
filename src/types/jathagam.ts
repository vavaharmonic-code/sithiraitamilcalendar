export type SouthIndianHouseKey =
  | 'meenam'
  | 'mesham'
  | 'rishabam'
  | 'mithunam'
  | 'kadagam'
  | 'simmam'
  | 'kanni'
  | 'thulam'
  | 'viruchigam'
  | 'dhanusu'
  | 'makaram'
  | 'kumbam';

export interface JathagamHousePlacement {
  houseKey: SouthIndianHouseKey;
  planetsTa: string[];
  planetsEn: string[];
  isLagnam: boolean;
}

export interface JathagamYogaItem {
  nameTa: string;
  nameEn: string;
  status: 'strong' | 'moderate' | 'mild';
  descriptionTa: string;
  descriptionEn: string;
}

export interface JathagamScanResult {
  id: string;
  scannedAt: string;
  confidencePercent: number;
  paperCondition: 'clean' | 'aged' | 'handwritten' | 'smudged' | 'low-light';
  paperConditionNoteTa: string;
  paperConditionNoteEn: string;
  personNameTa: string;
  personNameEn: string;
  birthDateText: string;
  birthTimeText: string;
  birthPlaceText: string;
  rasiId: string;
  rasiTa: string;
  rasiEn: string;
  nakshatramTa: string;
  nakshatramEn: string;
  padam: string;
  lagnamTa: string;
  lagnamEn: string;
  dasaBalanceTa: string;
  dasaBalanceEn: string;
  rasiChart: JathagamHousePlacement[];
  navamsamDetected: boolean;
  navamsamChart: JathagamHousePlacement[];
  overallSummaryTa: string;
  overallSummaryEn: string;
  personalityTa: string;
  personalityEn: string;
  careerFinanceTa: string;
  careerFinanceEn: string;
  marriageFamilyTa: string;
  marriageFamilyEn: string;
  healthTa: string;
  healthEn: string;
  doshamCheckTa: string;
  doshamCheckEn: string;
  yogas: JathagamYogaItem[];
  remediesTa: string[];
  remediesEn: string[];
  luckyDeityTa: string;
  luckyDeityEn: string;
  luckyDayTa: string;
  luckyDayEn: string;
  luckyColorTa: string;
  luckyColorEn: string;
  luckyNumber: string;
  luckyGemTa: string;
  luckyGemEn: string;
}

export type PanchangamSystem = 'thirukanitham' | 'vakya';

export interface CreatedJathagamData {
  id: string;
  createdAt: string;
  name: string;
  gender: 'male' | 'female' | '';
  dob: string; // YYYY-MM-DD
  tob: string; // HH:MM (24h)
  tobDisplay: string; // formatted 12h AM/PM
  pob: string;
  panchangamType?: PanchangamSystem;
  panchangamLabelTa?: string;
  panchangamLabelEn?: string;
  lagnamTa: string;
  lagnamEn: string;
  rasiNakshatramTa: string;
  rasiNakshatramEn: string;
  tamilDateTa: string;
  tamilDateEn: string;
  pakshamTa: string;
  pakshamEn: string;
  thithiTa: string;
  thithiEn: string;
  yogamTa: string;
  yogamEn: string;
  karanamTa: string;
  karanamEn: string;
  thithiSoonyamTa: string;
  thithiSoonyamEn: string;
  sunrise: string;
  sunset: string;
  yogiNakshatramTa: string;
  yogiNakshatramEn: string;
  yogiTa: string;
  yogiEn: string;
  avayogiNakshatramTa: string;
  avayogiNakshatramEn: string;
  avayogiTa: string;
  avayogiEn: string;
  matchingNakshatramsTa: string;
  matchingNakshatramsEn: string;
  rasiChart: JathagamHousePlacement[];
  navamsamChart: JathagamHousePlacement[];
  dasaBalanceTa: string;
  dasaBalanceEn: string;
  bhavaChangeTa: string;
  bhavaChangeEn: string;
}

export interface JathagamHouseMeta {
  key: SouthIndianHouseKey;
  gridRow: number; // 1-4
  gridCol: number; // 1-4
  nameTa: string;
  nameEn: string;
  lordTa: string;
  lordEn: string;
  symbol: string;
}

export const SOUTH_INDIAN_HOUSES: JathagamHouseMeta[] = [
  { key: 'meenam', gridRow: 1, gridCol: 1, nameTa: 'மீனம்', nameEn: 'Meenam', lordTa: 'குரு', lordEn: 'Jupiter', symbol: '♓' },
  { key: 'mesham', gridRow: 1, gridCol: 2, nameTa: 'மேஷம்', nameEn: 'Mesham', lordTa: 'செவ்வாய்', lordEn: 'Mars', symbol: '♈' },
  { key: 'rishabam', gridRow: 1, gridCol: 3, nameTa: 'ரிஷபம்', nameEn: 'Rishabam', lordTa: 'சுக்கிரன்', lordEn: 'Venus', symbol: '♉' },
  { key: 'mithunam', gridRow: 1, gridCol: 4, nameTa: 'மிதுனம்', nameEn: 'Mithunam', lordTa: 'புதன்', lordEn: 'Mercury', symbol: '♊' },
  { key: 'kadagam', gridRow: 2, gridCol: 4, nameTa: 'கடகம்', nameEn: 'Kadagam', lordTa: 'சந்திரன்', lordEn: 'Moon', symbol: '♋' },
  { key: 'simmam', gridRow: 3, gridCol: 4, nameTa: 'சிம்மம்', nameEn: 'Simmam', lordTa: 'சூரியன்', lordEn: 'Sun', symbol: '♌' },
  { key: 'kanni', gridRow: 4, gridCol: 4, nameTa: 'கன்னி', nameEn: 'Kanni', lordTa: 'புதன்', lordEn: 'Mercury', symbol: '♍' },
  { key: 'thulam', gridRow: 4, gridCol: 3, nameTa: 'துலாம்', nameEn: 'Thulam', lordTa: 'சுக்கிரன்', lordEn: 'Venus', symbol: '♎' },
  { key: 'viruchigam', gridRow: 4, gridCol: 2, nameTa: 'விருச்சிகம்', nameEn: 'Viruchigam', lordTa: 'செவ்வாய்', lordEn: 'Mars', symbol: '♏' },
  { key: 'dhanusu', gridRow: 4, gridCol: 1, nameTa: 'தனுசு', nameEn: 'Dhanusu', lordTa: 'குரு', lordEn: 'Jupiter', symbol: '♐' },
  { key: 'makaram', gridRow: 3, gridCol: 1, nameTa: 'மகரம்', nameEn: 'Makaram', lordTa: 'சனி', lordEn: 'Saturn', symbol: '♑' },
  { key: 'kumbam', gridRow: 2, gridCol: 1, nameTa: 'கும்பம்', nameEn: 'Kumbam', lordTa: 'சனி', lordEn: 'Saturn', symbol: '♒' },
];
