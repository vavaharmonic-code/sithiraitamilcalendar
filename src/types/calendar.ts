export type AppTab =
  | 'today'
  | 'calendar'
  | 'aanmega'
  | 'bakthi-paadal'
  | 'create-panchangam'
  | 'rasi'
  | 'create-jathagam'
  | 'jathagam'
  | 'porutham'
  | 'manaiyadi'
  | 'alaveedu'
  | 'gold'
  | 'currency'
  | 'developer'
  | 'widget'
  | 'profile';

export type LanguageMode = 'ta' | 'en';

export type ThemeMode = 'dark' | 'light';

export type DeviceViewMode = 'auto' | 'android-phone' | 'iphone-tablet';

export type FestivalCategory = 'festival' | 'vratham' | 'muhurtham' | 'vaasthu' | 'holiday';

export interface TimeSlot {
  start24: string; // HH:MM
  end24: string;   // HH:MM
  labelTa: string;
  labelEn: string;
}

export interface PanchangamDay {
  isoDate: string; // YYYY-MM-DD
  gregorianLabelTa: string;
  gregorianLabelEn: string;
  tamilYearTa: string;
  tamilYearEn: string;
  tamilMonthTa: string;
  tamilMonthEn: string;
  tamilDay: number;
  weekdayTa: string;
  weekdayEn: string;
  nallaNeram: TimeSlot[];
  gowriNallaNeram: TimeSlot[];
  rahuKalam: TimeSlot;
  yamagandam: TimeSlot;
  kuligai: TimeSlot;
  soolamTa: string;
  soolamEn: string;
  pariharamTa: string;
  pariharamEn: string;
  chandrashtamamRasiId: string;
  chandrashtamamTa: string;
  chandrashtamamEn: string;
  naalTa: string;
  naalEn: string;
  lagnamTa: string;
  lagnamEn: string;
  thithiTa: string;
  thithiEn: string;
  pakshamTa: string;
  pakshamEn: string;
  nakshatramTa: string;
  nakshatramEn: string;
  yogamTa: string;
  yogamEn: string;
  karanamTa: string;
  karanamEn: string;
  sunrise: string;
  sunset: string;
  isAuspiciousMuhurtham: boolean;
  festivals: TamilFestival[];
}

export interface TamilFestival {
  id: string;
  isoDate: string;
  titleTa: string;
  titleEn: string;
  category: FestivalCategory;
  descriptionTa: string;
  descriptionEn: string;
}

export interface RasiInfo {
  id: string;
  index: number;
  nameTa: string;
  nameEn: string;
  symbol: string;
  elementTa: string;
  elementEn: string;
  lordTa: string;
  lordEn: string;
  nakshatramsTa: string[];
  nakshatramsEn: string[];
}

export interface DailyRasiPrediction {
  rasi: RasiInfo;
  overallTa: string;
  overallEn: string;
  careerTa: string;
  careerEn: string;
  familyTa: string;
  familyEn: string;
  financeTa: string;
  financeEn: string;
  healthTa: string;
  healthEn: string;
  luckyColorTa: string;
  luckyColorEn: string;
  luckyNumber: number;
  luckyDirectionTa: string;
  luckyDirectionEn: string;
  remedyTa: string;
  remedyEn: string;
  isChandrashtamam: boolean;
  rating: number; // 1-5
}

export interface YearlyRasiPrediction {
  rasi: RasiInfo;
  yearLabelTa: string;
  yearLabelEn: string;
  transitNoteTa: string;
  transitNoteEn: string;
  overallTa: string;
  overallEn: string;
  careerTa: string;
  careerEn: string;
  familyTa: string;
  familyEn: string;
  financeTa: string;
  financeEn: string;
  healthTa: string;
  healthEn: string;
  bestMonthsTa: string;
  bestMonthsEn: string;
  cautionMonthsTa: string;
  cautionMonthsEn: string;
  remedyTa: string;
  remedyEn: string;
  scorePercent: number;
  rating: number; // 1-5
}

export interface LiveAppStats {
  activeUsers: number;
  totalUsers: number;
  installedCount: number;
}

export interface NotificationPrefs {
  enabled: boolean;
  nallaNeramAlert: boolean;
  rahuKalamAlert: boolean;
  festivalAlert: boolean;
  muhurthamAlert?: boolean;
  chandrashtamamAlert: boolean;
  criticalUpdatesAlert: boolean;
  leadMinutes: number;
}

export interface WidgetConfig {
  platform: 'ios' | 'android';
  size: 'compact' | 'medium' | 'large';
  style: 'obsidian' | 'saffron' | 'maroon';
  showNallaNeram: boolean;
  showRahuKalam: boolean;
  showPanchangamMeta?: boolean;
  showUpcomingFestivals?: boolean;
  showRasiSnippet: boolean;
}

export interface UserProfileData {
  fullName: string;
  birthDate: string;
  birthTime: string;
  birthPlace: string;
  rasiId: string;
  nakshatramTa: string;
  theme: ThemeMode;
  fontScale?: 'normal' | 'large';
  deviceViewMode?: DeviceViewMode;
  language: LanguageMode;
  lowBandwidthMode: boolean;
  notifications: NotificationPrefs;
  widget: WidgetConfig;
  personalNotes: string;
}

export interface EncryptedProfileDoc {
  ownerId: string;
  encryptionVersion: 'AES-GCM-256-v1';
  keySalt: string;
  iv: string;
  ciphertext: string;
  keyCheckIv: string;
  keyCheckCipher: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomReminderPayload {
  id: string;
  title: string;
  targetDate: string;
  timingLabel: string;
  notifyBeforeMinutes: number;
  notes: string;
}

export interface EncryptedReminderDoc {
  ownerId: string;
  targetDate: string;
  iv: string;
  ciphertext: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ScheduledPlan {
  id: string;
  isoDate: string;
  title: string;
  notes: string;
  alarmTime: string;
  alarmEnabled: boolean;
  alarmFired?: boolean;
  createdAt: string;
}

