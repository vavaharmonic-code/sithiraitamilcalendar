export interface CreatedPanchangamDayRow {
  day: number;
  isoDate: string;
  weekdayIndex: number; // 0 = Sun ... 6 = Sat
  weekdayTa: string;
  weekdayShortTa: string;
  weekdayEn: string;
  isSunday: boolean;
  tamilDateTa: string;
  tamilDateEn: string;
  pakshamTa: string;
  pakshamEn: string;
  thithiTa: string;
  thithiEn: string;
  nakshatramTa: string;
  nakshatramEn: string;
  yogamTa: string;
  yogamEn: string;
  chandrashtamamTa: string;
  chandrashtamamEn: string;
  nallaNeram: string;
  rahuKalam: string;
  yamagandam: string;
  kuligai: string;
  specialTa: string;
  specialEn: string;
  isMuhurtham: boolean;
  isFestival: boolean;
}

export interface CreatedMonthlyPanchangamData {
  id: string;
  createdAt: string;
  year: number;
  month: number; // 1..12
  monthNameTa: string;
  monthNameEn: string;
  location: string;
  tamilYearTa: string;
  tamilYearEn: string;
  tamilMonthsTa: string;
  tamilMonthsEn: string;
  ayanamTa: string;
  ayanamEn: string;
  ruthuTa: string;
  ruthuEn: string;
  muhurthamDatesTa: string;
  muhurthamDatesEn: string;
  pournamiAmavasaiTa: string;
  pournamiAmavasaiEn: string;
  ekadashiPradoshamTa: string;
  ekadashiPradoshamEn: string;
  majorFestivalsTa: string;
  majorFestivalsEn: string;
  planetaryNoteTa: string;
  planetaryNoteEn: string;
  days: CreatedPanchangamDayRow[];
}
