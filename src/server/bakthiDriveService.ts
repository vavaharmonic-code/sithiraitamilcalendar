import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { Request, Response } from 'express';

export type BakthiCategoryId =
  | 'vinayagar'
  | 'murugan'
  | 'shiva'
  | 'amman'
  | 'perumal'
  | 'hanuman'
  | 'kaaval'
  | 'nadaswaram';

export interface BakthiSongItem {
  id: string;
  category: BakthiCategoryId;
  trackNumber: number;
  titleTa: string;
  titleEn: string;
  fileName: string;
  streamUrl: string;
}

// Master public Google Drive folder containing deity & nadaswaram audio subfolders
const ROOT_BAKTHI_DRIVE_FOLDER_ID = '1zQMGiFhNmvnd5xHIZtmQCyFHm2Mo_4M5';

// Public Google Drive folder containing deity artwork images mapped by filename
const GOD_IMAGES_DRIVE_FOLDER_ID = '1f6EL4tID7MV96hxuxSA1E7q1oTJTwoKS';

const CATEGORY_ORDER: readonly BakthiCategoryId[] = [
  'vinayagar',
  'murugan',
  'shiva',
  'amman',
  'perumal',
  'hanuman',
  'kaaval',
  'nadaswaram',
];

// Fallback map of known audio subfolder IDs if root folder HTML transiently hiccups
const FALLBACK_DRIVE_FOLDERS: Partial<Record<BakthiCategoryId, string>> = {
  vinayagar: '1tccJUB1IG3rZKsOSIrCcUmKfc7qDS_UO',
  murugan: '141EXxQx1_TnZ7nWp97wWgTPfrSl8fmYb',
  shiva: '1-6HUmaSinoLYcfEgMvWu4szMTk7oYcR_',
  amman: '1JOby4oGpJfgfGtA4qX1w6Nh4BravBe5P',
  perumal: '1UnQ_mpZ3HszVnXp0-RZSEjG8_H4aZzD_',
  kaaval: '1PTQRn2OLl8PSZ5zJo1Iu4FG9J4HAZCgN',
  nadaswaram: '1Pfzh0loplhrv-x4dBxKbc8dwBvOW6Z01',
};

type BakthiGodImageKey = BakthiCategoryId | 'all';

const GOD_IMAGE_KEYS: readonly BakthiGodImageKey[] = ['all', ...CATEGORY_ORDER];

// Fallback map of verified deity image file IDs from the god images Drive folder
const FALLBACK_GOD_IMAGE_FILES: Partial<Record<BakthiGodImageKey, string>> = {
  all: '1LkEcFyYsUqJebEvIU6rg3iJrNVvqrXUS',
  vinayagar: '19S5IOs1vNu4HiGVjNO9I5BgxbSTJ1n0L',
  murugan: '197s_GxqcMD5DjE4MQPDEHj4xqqyI5IHZ',
  shiva: '1QWgu0BJSNn2GA27_8xQnpuutYx6_-Vhw',
  amman: '1mhGMVAieEGxnTt74fD1w1QOkgW3q8zrq',
  perumal: '1dKbdYqzqj_abApBqmOL4An2Fsa0sVKYR',
  hanuman: '1wZaBSDjbeghJQkz7huOayjG0WZmi7ho6',
  kaaval: '1_WQdvdQNulHaYqwYgj0CcVNMqgTT-H79',
  nadaswaram: '1qWXXzmhgRbuUgZ2zauzm6knp8ez5VoSC',
};

// Authentic Tamil & clean English display titles for known Drive tracks
const KNOWN_SONG_METADATA: Record<string, { ta: string; en: string }> = {
  '1S8pPs3yGZ4l3No_-xmya60t9yXsiJ4B9': {
    ta: 'சரவணப் பொய்கையில்',
    en: 'Saravana Poikaiyil',
  },
  '1M2BqqVqoOtyCHAwb7D9TbdJ7BjK5vRvZ': {
    ta: 'திருப்பரங்குன்றத்தில் நீ சிரித்தால்',
    en: 'Thiruparamkundrathil Nee Sirithal',
  },
  '1eR6eu6vx9Ix90KdMHJjxr0Z0sCt6D2dV': {
    ta: 'மனமே முருகனின்',
    en: 'Maname Muruganin',
  },
  '1BdqUGac96xToL-kPxpTfFs4OB0oeqGBf': {
    ta: 'வேலோடு விளையாடும்',
    en: 'Velodu Vilayadum',
  },
  '1QAWmlTCOJ6hatEkWIaVGmjwqJ8vVXuTd': {
    ta: 'சொல்லச் சொல்ல இனிக்குதடா',
    en: 'Solla Solla Inikuthada',
  },
  '1Yjijvw0XfvZbNq1gUkRFSQUV_T1XHlxh': {
    ta: 'திருப்புகழைப் பாடப் பாட',
    en: 'Thirupugazhai Padapada',
  },
  '1tMlQWjhLpp_523FWMOxi4CLwuIjBPsiK': {
    ta: 'பழமுதிர் சோலையிலே',
    en: 'Pazhamudhir Solaiyile',
  },
  '1KkJYi23ffucZMfns-ipvW1A2dtPs8UTj': {
    ta: 'அழகன் முருகனிடம் ஆசை வைத்தேன்',
    en: 'Azhagan Muruganidam Asai Vaithen',
  },
  '1pk870ZM9ysws_CvvKyteqBprjKhw4H6B': {
    ta: 'செந்தூர் முருகன்',
    en: 'Senthur Murugan',
  },
  '1AeAYIvaKclBg41mcYny726yjUR8j239t': {
    ta: 'முத்தைத் தரு பத்தித் திருநகை',
    en: 'Muthai Tharu',
  },
  '1i05Kiv6zOJf7v0SHgbX5b548XLyEZpuo': {
    ta: 'தண்டையணி வெண்டயம்',
    en: 'Thandaiyani Vendayam',
  },
  '1emEnZyDAqTKU9oHI2tKF5YH-gW5ZggiV': {
    ta: 'சந்தான புஷ்ப',
    en: 'Santhaana Pushpa',
  },
  '1Ep5GzZumuBP7WHDtO3RNzt7FmpRmCRYc': {
    ta: 'பகரை விசித்திரமணி',
    en: 'Pakarai Visiththiramani',
  },
  '12ajpRRbZsPFvLP8wObOLoekY2eXhpPOf': {
    ta: 'ஆட வேண்டும் மயிலே',
    en: 'Aada Vendum Mayile',
  },
  '1a7RhIS_nU7Raw_87PB9GLkcInZK-jKJs': {
    ta: 'கண்ணிருந்தும்',
    en: 'Kannirunthum',
  },
  '1hr7CcWqo2g81_P6zjZvfHcskdpA-Cvzk': {
    ta: 'முன்னையிட்ட தீ',
    en: 'Munnai Itta Thee',
  },
  '1jgVZtUF2YKv2N7BWxJuU4Ed5vBPP37sJ': {
    ta: 'தாயும் நீ தந்தை நீ',
    en: 'Thayum Nee Thanthai Nee',
  },
  '1i9qTObtx4vQ1UpeOxoVAhBkVPg7yjv-p': {
    ta: 'என் செயலாவது யாதொன்றும் இல்லை',
    en: 'En Seyalavathu Yathondrum Illai',
  },
  '1YRZXW-vse__9IZPKpfeOU825LtHpEQ5p': {
    ta: 'பக்தி கொண்டாடுவோம்',
    en: 'Bakthi Kondaduvom',
  },
  // Amman devotional songs (folder 1JOby4oGpJfgfGtA4qX1w6Nh4BravBe5P)
  '1YjfcOpQr-j1csJHEZA7fbVmSHNKXzfVB': {
    ta: 'ஆடி மாசம் வெள்ளிக்கிழமை',
    en: 'Aadi Masam Velli Kilamai',
  },
  '1PwJc1rT_pXnal-XhYZDHvh8jhSDFc18o': {
    ta: 'ஆடு பாம்பே',
    en: 'Aadu Paambe',
  },
  '1tyDfA78vbB7lSksslNxaPKa41TnDGelV': {
    ta: 'ஆனந்த கான ரதம்',
    en: 'Aanantha Gaana Ratham',
  },
  '1v9wr1OheUZ0XR5Uv6kTclqhwQX8OAvqb': {
    ta: 'அபயம் தருவாய்',
    en: 'Abayam Tharuvaay',
  },
  '1SixDq4tbOdY2Mr31w7TOEhYCEHNgGp7M': {
    ta: 'ஆதி பராசக்தி',
    en: 'Adhi Parasakthi',
  },
  '1NmfuezRB4bLmc26ic41CfN8oCJNfeohh': {
    ta: 'ஆதி பரமேஸ்வரி',
    en: 'Adi Parameswari',
  },
  '16zlyQ41KWD8R_osy8lX49LVkcXeBnn2A': {
    ta: 'ஆடும் கரகம்',
    en: 'Adum Karagam',
  },
  '1QnkKe_22YZdb5MyJ2E4KpZRUN4vztpig': {
    ta: 'ஆயிரம் இதழ்',
    en: 'Ayiram Ezhal',
  },
  '1gDGNAN3m6DMudU4Zr-kBDKa1QLfbEVI-': {
    ta: 'அழகிய மயிலே',
    en: 'Azhagiya Mayile',
  },
  '1esa_GzDwsY0Gz5uDMnb4IB8u4oCgOusz': {
    ta: 'புன்னை நல்லூர் மாரியம்மா',
    en: 'Punnai Nallur Maariammaa',
  },
  '1vei1ZYNaMzG7RVCOG73I5bkUG-XjOua-': {
    ta: 'என் பாட்டு கேக்கலையோ',
    en: 'En Paattu Kekalayo',
  },
  '18he6B9ql635AGz7NyFT4FImNN70AT1Qn': {
    ta: 'ஜெய ஜெய தேவி',
    en: 'Jaya Jaya Devi',
  },
  '1tiVMZWXx-idFiLOWUSuWcfDKv29LZsdx': {
    ta: 'கற்பூர ஜோதியே',
    en: 'Karpoora Jothiye',
  },
  '1NTycrztzBnjuHXZIG2MixCU7oYdjdMzE': {
    ta: 'கற்பூர நாயகியே',
    en: 'Karpoora Nayagiye',
  },
  '1lgDzIDrot93oCOmOCN3uq5im3Y7pB_yv': {
    ta: 'கருணை உள்ளம்',
    en: 'Karunai Ullam',
  },
  '1E_IzmMf83ilsRTZNqsrxvfol91wQbp45': {
    ta: 'மாரியம்மா கோவிலுக்கு',
    en: 'Maariamma Kovilukku',
  },
  '1ZizcHPTx3DErWdAVaqiZM-cirb4yb30A': {
    ta: 'மகிஷாசுர மர்த்தினி',
    en: 'Mahishaasura Marthini',
  },
  '1k9gtd4NhjrWI1Hz4z1OH7zViXhcP4g_M': {
    ta: 'மாணிக்க வீணை',
    en: 'Manickka Veenai',
  },
  '1hbyJw1EfIiTGnTgQbdwzxk2gUnKKNZPR': {
    ta: 'நாகவல்லி ராணி',
    en: 'Naaga Valli Raani',
  },
  '1oNp41loeqvdM-XppaXKLsb1HlsEfUKeQ': {
    ta: 'ஒன்றாகி நூறாகி',
    en: 'Ondragi Nooragi',
  },
  '1gSysW90QuYl_cgaPvjao5FhM45CLRVL5': {
    ta: 'ஓம் காளி மாரியம்மா',
    en: 'Oom Kaali Maariamma',
  },
  '1p3SWcpF_Un1K110BGnObOtT65M8hTJrf': {
    ta: 'ரக்ஷ ரக்ஷ ஜெயமாதா',
    en: 'Raksha Raksha Jayamatha',
  },
  '1aUR5oMdRhSmEDtJ9y3E-f384XfGG7W7Y': {
    ta: 'செவப்பு சேலை',
    en: 'Sevappu Selai',
  },
  '1JSIxfziC07jGGpfDTiJruYW0CJ4olgBG': {
    ta: 'ஸ்ரீ சக்கர பீடத்திலே',
    en: 'Sri Sakkara Bedathile',
  },
  '1C9XOHPC_loAqh3Yd2ojcU3goGYhHuPQs': {
    ta: 'தாயே கருமாரி',
    en: 'Thaye Karumari',
  },
  '1-sXQ2a1pCfZFYe-DRbnRWpYDxqLnviIb': {
    ta: 'திருவாலங்காட்டம்மா',
    en: 'Thiruvaalankattamma',
  },
  '1_6tMekTBb1xwME449DmnVw5t44fcSJwv': {
    ta: 'வேப்பம் பூ மாலை கட்டி',
    en: 'Veepam Poo Maalai Katti',
  },
};

const FALLBACK_AMMAN_FILES: Array<{ id: string; fileName: string }> = [
  { id: '1YjfcOpQr-j1csJHEZA7fbVmSHNKXzfVB', fileName: 'Aadi Masam Velli Kilamai.mp3' },
  { id: '1PwJc1rT_pXnal-XhYZDHvh8jhSDFc18o', fileName: 'Aadu Paambe.mp3' },
  { id: '1tyDfA78vbB7lSksslNxaPKa41TnDGelV', fileName: 'Aanantha Gaana Ratham.mp3' },
  { id: '1v9wr1OheUZ0XR5Uv6kTclqhwQX8OAvqb', fileName: 'Abayam Tharuvaay.mp3' },
  { id: '1SixDq4tbOdY2Mr31w7TOEhYCEHNgGp7M', fileName: 'Adhi Parasakthi.mp3' },
  { id: '1NmfuezRB4bLmc26ic41CfN8oCJNfeohh', fileName: 'Adi Parameswari.mp3' },
  { id: '16zlyQ41KWD8R_osy8lX49LVkcXeBnn2A', fileName: 'Adum Karagam.mp3' },
  { id: '1QnkKe_22YZdb5MyJ2E4KpZRUN4vztpig', fileName: 'Ayiram Ezhal.mp3' },
  { id: '1gDGNAN3m6DMudU4Zr-kBDKa1QLfbEVI-', fileName: 'Azhagiya Mayile.mp3' },
  { id: '1esa_GzDwsY0Gz5uDMnb4IB8u4oCgOusz', fileName: 'Bunnai Nallur Maariammaa.mp3' },
  { id: '1vei1ZYNaMzG7RVCOG73I5bkUG-XjOua-', fileName: 'En Paattu Kekalayo.mp3' },
  { id: '18he6B9ql635AGz7NyFT4FImNN70AT1Qn', fileName: 'Jaya Jaya Devi.mp3' },
  { id: '1tiVMZWXx-idFiLOWUSuWcfDKv29LZsdx', fileName: 'Karpoora Jothiye.mp3' },
  { id: '1NTycrztzBnjuHXZIG2MixCU7oYdjdMzE', fileName: 'Karpoora Nayagiye.mp3' },
  { id: '1lgDzIDrot93oCOmOCN3uq5im3Y7pB_yv', fileName: 'Karunai Ullam.mp3' },
  { id: '1E_IzmMf83ilsRTZNqsrxvfol91wQbp45', fileName: 'Maariamma Kovilukku.mp3' },
  { id: '1ZizcHPTx3DErWdAVaqiZM-cirb4yb30A', fileName: 'Mahishaasura Marthini.mp3' },
  { id: '1k9gtd4NhjrWI1Hz4z1OH7zViXhcP4g_M', fileName: 'Manickka Veenai.mp3' },
  { id: '1hbyJw1EfIiTGnTgQbdwzxk2gUnKKNZPR', fileName: 'Naaga Valli Raani.mp3' },
  { id: '1oNp41loeqvdM-XppaXKLsb1HlsEfUKeQ', fileName: 'Ondragi Nooragi.mp3' },
  { id: '1gSysW90QuYl_cgaPvjao5FhM45CLRVL5', fileName: 'Oom Kaali Maariamma.mp3' },
  { id: '1p3SWcpF_Un1K110BGnObOtT65M8hTJrf', fileName: 'Raksha Raksha Jayamatha.mp3' },
  { id: '1aUR5oMdRhSmEDtJ9y3E-f384XfGG7W7Y', fileName: 'Sevappu Selai.mp3' },
  { id: '1JSIxfziC07jGGpfDTiJruYW0CJ4olgBG', fileName: 'Sri Sakkara Bedathile.mp3' },
  { id: '1C9XOHPC_loAqh3Yd2ojcU3goGYhHuPQs', fileName: 'Thaye Karumari.mp3' },
  { id: '1-sXQ2a1pCfZFYe-DRbnRWpYDxqLnviIb', fileName: 'Thiruvaalankattamma.mp3' },
  { id: '1_6tMekTBb1xwME449DmnVw5t44fcSJwv', fileName: 'Veepam Poo Maalai Katti.mp3' },
];

const FALLBACK_MURUGAN_FILES: Array<{ id: string; fileName: string }> = [
  { id: '1S8pPs3yGZ4l3No_-xmya60t9yXsiJ4B9', fileName: '001-Saravana Poikaiyil.mp3' },
  { id: '1M2BqqVqoOtyCHAwb7D9TbdJ7BjK5vRvZ', fileName: '002-Thiruparamkundrathil Nee Sirithal.mp3' },
  { id: '1eR6eu6vx9Ix90KdMHJjxr0Z0sCt6D2dV', fileName: '003-Maname Muruganin.mp3' },
  { id: '1BdqUGac96xToL-kPxpTfFs4OB0oeqGBf', fileName: '004-Velodu vilayadum.mp3' },
  { id: '1QAWmlTCOJ6hatEkWIaVGmjwqJ8vVXuTd', fileName: '005-Solla Solla inikuthada.mp3' },
  { id: '1Yjijvw0XfvZbNq1gUkRFSQUV_T1XHlxh', fileName: '006-Thirupugazhai Padapada.mp3' },
  { id: '1tMlQWjhLpp_523FWMOxi4CLwuIjBPsiK', fileName: '007-Pazhamudhir Solaiyile.mp3' },
  { id: '1KkJYi23ffucZMfns-ipvW1A2dtPs8UTj', fileName: '008-Azhagan Muruganidam Asai Vaithen.mp3' },
  { id: '1pk870ZM9ysws_CvvKyteqBprjKhw4H6B', fileName: '009-Senthur Murugan.mp3' },
  { id: '1AeAYIvaKclBg41mcYny726yjUR8j239t', fileName: '010-Muthai Tharu.mp3' },
  { id: '1i05Kiv6zOJf7v0SHgbX5b548XLyEZpuo', fileName: '011-Thandaiyani Vendayam.mp3' },
  { id: '1emEnZyDAqTKU9oHI2tKF5YH-gW5ZggiV', fileName: '012-Santhaana Pushpa.mp3' },
  { id: '1Ep5GzZumuBP7WHDtO3RNzt7FmpRmCRYc', fileName: '013-Pakarai Visiththiramani.mp3' },
  { id: '12ajpRRbZsPFvLP8wObOLoekY2eXhpPOf', fileName: '014-Aada Vendum Mayile.mp3' },
  { id: '1a7RhIS_nU7Raw_87PB9GLkcInZK-jKJs', fileName: '015-Kannirunthum.mp3' },
  { id: '1hr7CcWqo2g81_P6zjZvfHcskdpA-Cvzk', fileName: '016-Munnai Itta Thee.mp3' },
  { id: '1jgVZtUF2YKv2N7BWxJuU4Ed5vBPP37sJ', fileName: '017-Thayum Nee Thanthai Nee.mp3' },
  { id: '1i9qTObtx4vQ1UpeOxoVAhBkVPg7yjv-p', fileName: '018-En Seyalavathu Yathondrum Illai .mp3' },
  { id: '1YRZXW-vse__9IZPKpfeOU825LtHpEQ5p', fileName: '019-Bakthi Kondaduvom.mp3' },
];

const FOLDER_CACHE_TTL_MS = 60 * 1000;
const ROOT_CACHE_TTL_MS = 2 * 60 * 1000;
const GOD_IMAGE_LIST_TTL_MS = 5 * 60 * 1000;
const GOD_IMAGE_BYTES_TTL_MS = 15 * 60 * 1000;

const DRIVE_ID_PATTERN = /^[A-Za-z0-9_-]{10,128}$/;
const AUDIO_EXT_PATTERN = /\.(mp3|m4a|wav|ogg|aac|flac)$/i;
const IMAGE_EXT_PATTERN = /\.(png|jpe?g|webp|gif)$/i;
const SAFE_RANGE_PATTERN = /^bytes=(\d*)-(\d*)$/;

// Ultra-fast low-bandwidth MP3 streaming (40kbps CBR mono -> ~5 KB/s) with automatic disk cache
const AUDIO_CACHE_DIR = path.join(os.tmpdir(), 'sithirai-bakthi-audio-v2');
const MAX_DISK_CACHE_FILES = 50;
const MAX_DISK_CACHE_BYTES = 180 * 1024 * 1024;
const MAX_CONCURRENT_LIVE_STREAMS = 6;
const TRANSCODE_TIMEOUT_MS = 120 * 1000;
// Keep every direct-proxied audio chunk well below Vercel Serverless's 4.5 MB response payload cap
const MAX_PROXY_CHUNK_BYTES = 1536 * 1024; // 1.5 MB per HTTP 206 chunk
const MAX_GOD_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_GOD_IMAGE_CACHE_ENTRIES = 16;

let rootFoldersCache: {
  expiresAt: number;
  folders: Partial<Record<BakthiCategoryId, string>>;
} | null = null;

let godImageMapCache: {
  expiresAt: number;
  images: Partial<Record<BakthiGodImageKey, string>>;
} | null = null;

const godImageBytesCache = new Map<
  string,
  { expiresAt: number; mime: string; data: Buffer }
>();

const folderCache = new Map<
  BakthiCategoryId,
  { expiresAt: number; songs: BakthiSongItem[] }
>();

// Tracks verified audio file IDs & filenames discovered ONLY from our master Google Drive folder tree
const INITIAL_FALLBACK_FILES = [...FALLBACK_MURUGAN_FILES, ...FALLBACK_AMMAN_FILES];
const allowedAudioFileIds = new Set<string>(INITIAL_FALLBACK_FILES.map((f) => f.id));
const discoveredFileNames = new Map<string, string>(
  INITIAL_FALLBACK_FILES.map((f) => [f.id, f.fileName])
);

// Deduplicates in-flight ffmpeg compression jobs by fileId so mobile Range probes share one job
const activeCompressJobs = new Map<string, Promise<boolean>>();

function ensureAudioCacheDir(): void {
  try {
    fs.mkdirSync(AUDIO_CACHE_DIR, { recursive: true });
  } catch {
    // Ignore if already created
  }
}

function getCachedAudioPath(fileId: string): string {
  // fileId is strictly validated against DRIVE_ID_PATTERN before calling
  return path.join(AUDIO_CACHE_DIR, `${fileId}.mp3`);
}

function pruneAudioDiskCache(): void {
  try {
    ensureAudioCacheDir();
    const names = fs.readdirSync(AUDIO_CACHE_DIR);
    const entries: Array<{ fullPath: string; size: number; mtimeMs: number }> = [];
    let totalBytes = 0;

    for (const name of names) {
      if (!name.endsWith('.mp3')) continue;
      const fullPath = path.join(AUDIO_CACHE_DIR, name);
      try {
        const stat = fs.statSync(fullPath);
        if (stat.isFile()) {
          totalBytes += stat.size;
          entries.push({ fullPath, size: stat.size, mtimeMs: stat.mtimeMs });
        }
      } catch {
        // Ignore transient stat error
      }
    }

    if (entries.length <= MAX_DISK_CACHE_FILES && totalBytes <= MAX_DISK_CACHE_BYTES) {
      return;
    }

    entries.sort((a, b) => a.mtimeMs - b.mtimeMs);
    while (
      entries.length > 0 &&
      (entries.length > MAX_DISK_CACHE_FILES || totalBytes > MAX_DISK_CACHE_BYTES)
    ) {
      const oldest = entries.shift();
      if (!oldest) break;
      try {
        fs.unlinkSync(oldest.fullPath);
        totalBytes -= oldest.size;
      } catch {
        // Ignore unlink errors
      }
    }
  } catch {
    // Ignore disk cache pruning errors
  }
}

function decodeBasicHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function cleanFileNameToTitle(fileName: string): string {
  return fileName
    .replace(AUDIO_EXT_PATTERN, '')
    .replace(/^\d+\s*[-_.]\s*/, '')
    .replace(
      /\s*[-–|]\s*(?:tamilwire\.com|masstamilan\.[a-z]+|starmusiq\.[a-z]+|isaimini\.[a-z]+)/gi,
      ''
    )
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function mapNameToCategory(name: string): BakthiCategoryId | null {
  const s = name.trim().toLowerCase();
  if (/vinayag|ganesh|ganapath|pillaiyar|விநாயக/.test(s)) return 'vinayagar';
  if (/murug|kanda|shanmug|karthik|முருக/.test(s)) return 'murugan';
  if (/siva|shiva|shivan|sivan|சிவ/.test(s)) return 'shiva';
  if (/amman|mariamman|devi|abhirami|durga|parvati|shakthi|அம்மன்/.test(s)) return 'amman';
  if (/perumal|vishnu|krishna|narayana|venkates|balaji|tirupati|பெருமாள்/.test(s)) return 'perumal';
  if (/hanuman|anjaney|ஆஞ்சநே/.test(s)) return 'hanuman';
  if (/kaval|kaaval|ayyanar|karupp|muniswar|sudala|காவல்/.test(s)) return 'kaaval';
  if (/nadaswar|nadhaswar|nadaswarm|நாதஸ்வர/.test(s)) return 'nadaswaram';
  return null;
}

function mapImageNameToKey(name: string): BakthiGodImageKey | null {
  const s = name.trim().toLowerCase();
  if (/anaith|all|அனைத்தும்/.test(s)) return 'all';
  return mapNameToCategory(name);
}

function detectValidImageMime(data: Buffer): string | null {
  if (data.length < 16) return null;
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'image/jpeg';
  if (data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47) {
    return 'image/png';
  }
  if (
    data.subarray(0, 4).toString('ascii') === 'RIFF' &&
    data.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  if (data.subarray(0, 4).toString('ascii') === 'GIF8') {
    return 'image/gif';
  }
  return null;
}

async function resolveCategoryFolders(
  forceRefresh = false
): Promise<Partial<Record<BakthiCategoryId, string>>> {
  if (!forceRefresh && rootFoldersCache && rootFoldersCache.expiresAt > Date.now()) {
    return rootFoldersCache.folders;
  }

  const resolved: Partial<Record<BakthiCategoryId, string>> = { ...FALLBACK_DRIVE_FOLDERS };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const rootUrl = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(
        ROOT_BAKTHI_DRIVE_FOLDER_ID
      )}#list`;
      const resp = await fetch(rootUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0',
          Accept: 'text/html',
          'Cache-Control': 'no-cache',
        },
        signal: controller.signal,
      });

      if (resp.ok) {
        const html = await resp.text();
        const entryRe =
          /id="entry-([A-Za-z0-9_-]{10,128})"[\s\S]*?<a[^>]+href="([^"]+)"[\s\S]*?flip-entry-title">([^<]+)</gi;
        let match: RegExpExecArray | null;
        while ((match = entryRe.exec(html)) !== null) {
          const id = match[1];
          const href = match[2];
          const title = decodeBasicHtmlEntities(match[3]);
          if (!href.includes('/folders/') || !DRIVE_ID_PATTERN.test(id)) continue;
          const mappedCategory = mapNameToCategory(title);
          if (mappedCategory) {
            resolved[mappedCategory] = id;
          }
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Keep fallback subfolder map on transient Drive fetch failure
  }

  rootFoldersCache = {
    expiresAt: Date.now() + ROOT_CACHE_TTL_MS,
    folders: resolved,
  };
  return resolved;
}

async function resolveGodImages(
  forceRefresh = false
): Promise<Partial<Record<BakthiGodImageKey, string>>> {
  if (!forceRefresh && godImageMapCache && godImageMapCache.expiresAt > Date.now()) {
    return godImageMapCache.images;
  }

  const resolved: Partial<Record<BakthiGodImageKey, string>> = { ...FALLBACK_GOD_IMAGE_FILES };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const folderUrl = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(
        GOD_IMAGES_DRIVE_FOLDER_ID
      )}#list`;
      const resp = await fetch(folderUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0',
          Accept: 'text/html',
          'Cache-Control': 'no-cache',
        },
        signal: controller.signal,
      });

      if (resp.ok) {
        const html = await resp.text();
        const blocks = html.split(/<div class="flip-entry"\s+/);
        for (let i = 1; i < blocks.length; i++) {
          const block = blocks[i];
          const idMatch = block.match(/id="entry-([A-Za-z0-9_-]{10,128})"/);
          const titleMatch = block.match(/<div class="flip-entry-title">([^<]+)<\/div>/);
          if (!idMatch || !titleMatch) continue;

          const id = idMatch[1];
          const fileName = decodeBasicHtmlEntities(titleMatch[1]);
          const isImageByExt = IMAGE_EXT_PATTERN.test(fileName);
          const isImageByIcon = /type\/image\//i.test(block);
          if (!DRIVE_ID_PATTERN.test(id) || (!isImageByExt && !isImageByIcon)) continue;

          const mappedKey = mapImageNameToKey(fileName);
          if (mappedKey) {
            resolved[mappedKey] = id;
          }
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Keep fallback god image map on transient Drive fetch failure
  }

  godImageMapCache = {
    expiresAt: Date.now() + GOD_IMAGE_LIST_TTL_MS,
    images: resolved,
  };
  return resolved;
}

export async function serveBakthiGodImage(req: Request, res: Response): Promise<void> {
  const rawCategory = String(req.params.category || '').trim().toLowerCase();
  if (!GOD_IMAGE_KEYS.includes(rawCategory as BakthiGodImageKey)) {
    res.status(404).end();
    return;
  }

  const category = rawCategory as BakthiGodImageKey;
  const imageMap = await resolveGodImages(false);
  const fileId = imageMap[category];
  if (!fileId || !DRIVE_ID_PATTERN.test(fileId)) {
    res.status(404).end();
    return;
  }

  const cached = godImageBytesCache.get(fileId);
  if (cached && cached.expiresAt > Date.now()) {
    res.status(200);
    res.setHeader('Content-Type', cached.mime);
    res.setHeader('Content-Length', String(cached.data.length));
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(cached.data);
    return;
  }

  try {
    const upstreamUrl = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(
      fileId
    )}&export=download&confirm=t`;
    const upstreamResp = await fetch(upstreamUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
    });

    if (!upstreamResp.ok) {
      res.status(404).end();
      return;
    }

    const declaredLen = Number(upstreamResp.headers.get('content-length') || '0');
    if (declaredLen > MAX_GOD_IMAGE_BYTES) {
      res.status(413).end();
      return;
    }

    const data = Buffer.from(await upstreamResp.arrayBuffer());
    if (data.length > MAX_GOD_IMAGE_BYTES) {
      res.status(413).end();
      return;
    }

    const validMime = detectValidImageMime(data);
    if (!validMime) {
      res.status(404).end();
      return;
    }

    if (godImageBytesCache.size >= MAX_GOD_IMAGE_CACHE_ENTRIES) {
      const oldestKey = godImageBytesCache.keys().next().value;
      if (oldestKey) godImageBytesCache.delete(oldestKey);
    }
    godImageBytesCache.set(fileId, {
      expiresAt: Date.now() + GOD_IMAGE_BYTES_TTL_MS,
      mime: validMime,
      data,
    });

    res.status(200);
    res.setHeader('Content-Type', validMime);
    res.setHeader('Content-Length', String(data.length));
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(data);
  } catch {
    res.status(502).end();
  }
}

function toBakthiSongItem(
  category: BakthiCategoryId,
  id: string,
  rawFileName: string,
  index: number
): BakthiSongItem {
  const fileName = decodeBasicHtmlEntities(rawFileName);
  const cleanedEn = cleanFileNameToTitle(fileName) || `Track ${index + 1}`;
  const known = KNOWN_SONG_METADATA[id];
  const encodedId = encodeURIComponent(id);
  return {
    id,
    category,
    trackNumber: index + 1,
    titleTa: known?.ta ?? cleanedEn,
    titleEn: known?.en ?? cleanedEn,
    fileName,
    streamUrl: `/api/bakthi/stream/${encodedId}`,
  };
}

async function fetchDriveFolderSongs(
  category: BakthiCategoryId,
  folderId: string | undefined,
  forceRefresh = false
): Promise<BakthiSongItem[]> {
  if (!folderId || !DRIVE_ID_PATTERN.test(folderId)) return [];

  const cached = folderCache.get(category);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return cached.songs;
  }

  let parsedEntries: Array<{ id: string; fileName: string }> = [];
  const seenIds = new Set<string>();
  let fetchSucceeded = false;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const folderUrl = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(
        folderId
      )}#list`;
      const resp = await fetch(folderUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0',
          Accept: 'text/html',
          'Cache-Control': 'no-cache',
        },
        signal: controller.signal,
      });

      if (resp.ok) {
        fetchSucceeded = true;
        const html = await resp.text();
        const blocks = html.split(/<div class="flip-entry"\s+/);
        for (let i = 1; i < blocks.length; i++) {
          const block = blocks[i];
          const idMatch = block.match(/id="entry-([A-Za-z0-9_-]{10,128})"/);
          const titleMatch = block.match(/<div class="flip-entry-title">([^<]+)<\/div>/);
          if (!idMatch || !titleMatch) continue;

          const id = idMatch[1];
          const fileName = decodeBasicHtmlEntities(titleMatch[1]);
          const isAudioByExt = AUDIO_EXT_PATTERN.test(fileName);
          const isAudioByDriveIcon = /type\/audio\//i.test(block);

          if (
            DRIVE_ID_PATTERN.test(id) &&
            (isAudioByExt || isAudioByDriveIcon) &&
            !seenIds.has(id)
          ) {
            seenIds.add(id);
            parsedEntries.push({ id, fileName });
          }
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Fall back to last good cached list or verified seed if Google Drive is temporarily unreachable
  }

  if (!fetchSucceeded && parsedEntries.length === 0) {
    if (cached && cached.songs.length > 0) {
      return cached.songs;
    }
    if (category === 'murugan') {
      parsedEntries = [...FALLBACK_MURUGAN_FILES];
    } else if (category === 'amman') {
      parsedEntries = [...FALLBACK_AMMAN_FILES];
    }
  }

  parsedEntries.sort((a, b) =>
    a.fileName.localeCompare(b.fileName, undefined, { numeric: true, sensitivity: 'base' })
  );

  const songs = parsedEntries.map((entry, idx) => {
    allowedAudioFileIds.add(entry.id);
    discoveredFileNames.set(entry.id, entry.fileName);
    return toBakthiSongItem(category, entry.id, entry.fileName, idx);
  });

  folderCache.set(category, {
    expiresAt: Date.now() + FOLDER_CACHE_TTL_MS,
    songs,
  });

  return songs;
}

export async function listBakthiSongs(
  categoryParam?: string,
  options?: { forceRefresh?: boolean }
): Promise<BakthiSongItem[]> {
  const normalized = (categoryParam || 'all').trim().toLowerCase();
  const forceRefresh = Boolean(options?.forceRefresh);
  const folderMap = await resolveCategoryFolders(forceRefresh);

  if (normalized === 'all') {
    const lists = await Promise.all(
      CATEGORY_ORDER.map((cat) => fetchDriveFolderSongs(cat, folderMap[cat], forceRefresh))
    );
    return lists.flat().map((song, idx) => ({
      ...song,
      trackNumber: idx + 1,
    }));
  }

  if (CATEGORY_ORDER.includes(normalized as BakthiCategoryId)) {
    const cat = normalized as BakthiCategoryId;
    return fetchDriveFolderSongs(cat, folderMap[cat], forceRefresh);
  }

  return [];
}

export async function isAllowedBakthiFileId(fileId: string): Promise<boolean> {
  if (!DRIVE_ID_PATTERN.test(fileId)) return false;
  if (allowedAudioFileIds.has(fileId)) return true;

  const folderMap = await resolveCategoryFolders(true);
  await Promise.all(
    CATEGORY_ORDER.map((cat) => {
      folderCache.delete(cat);
      return fetchDriveFolderSongs(cat, folderMap[cat], true);
    })
  );

  return allowedAudioFileIds.has(fileId);
}

// --- Ultra-Fast Low-Bitrate (40kbps CBR) Audio Streaming + Automatic Disk Cache ---

function getSafeDownloadFileName(fileId: string): string {
  const known = KNOWN_SONG_METADATA[fileId];
  const rawName =
    known?.en || cleanFileNameToTitle(discoveredFileNames.get(fileId) || '') || 'bakthi-song';
  const safeName = rawName
    .replace(/[^A-Za-z0-9 _-]+/g, '')
    .trim()
    .replace(/\s+/g, '-');
  return `${safeName || 'bakthi-song'}.mp3`;
}

function serveLocalAudioFile(
  req: Request,
  res: Response,
  filePath: string,
  fileId: string,
  isDownload: boolean
): void {
  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range.trim() : '';

  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (isDownload) {
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${getSafeDownloadFileName(fileId)}"`
    );
  }

  let start = 0;
  let end = fileSize - 1;
  let statusCode = 200;

  if (!isDownload && rangeHeader && SAFE_RANGE_PATTERN.test(rangeHeader)) {
    const match = rangeHeader.match(SAFE_RANGE_PATTERN);
    if (match) {
      const rawStart = match[1];
      const rawEnd = match[2];
      if (rawStart === '' && rawEnd !== '') {
        const suffixLen = Number(rawEnd);
        start = Math.max(0, fileSize - suffixLen);
        end = fileSize - 1;
      } else {
        start = rawStart ? Number(rawStart) : 0;
        end = rawEnd ? Math.min(fileSize - 1, Number(rawEnd)) : fileSize - 1;
      }

      if (start >= fileSize || start < 0 || start > end) {
        res.status(416);
        res.setHeader('Content-Range', `bytes */${fileSize}`);
        res.end();
        return;
      }

      statusCode = 206;
      res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    }
  }

  const chunkSize = end - start + 1;
  res.status(statusCode);
  res.setHeader('Content-Length', String(chunkSize));

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  const stream = fs.createReadStream(filePath, { start, end });
  res.on('close', () => {
    if (!stream.destroyed) stream.destroy();
  });
  stream.on('error', () => {
    if (!res.headersSent) {
      res.status(500).end();
    } else if (!res.writableEnded) {
      res.end();
    }
  });
  stream.pipe(res);
}

function ensureCompressedAudioFile(
  fileId: string,
  upstreamUrl: string,
  finalPath: string
): Promise<boolean> {
  try {
    if (fs.existsSync(finalPath) && fs.statSync(finalPath).size > 2048) {
      return Promise.resolve(true);
    }
  } catch {
    // Proceed to compress
  }

  const existing = activeCompressJobs.get(fileId);
  if (existing) return existing;

  if (activeCompressJobs.size >= MAX_CONCURRENT_LIVE_STREAMS) {
    return Promise.resolve(false);
  }

  ensureAudioCacheDir();
  const partPath = path.join(
    AUDIO_CACHE_DIR,
    `${fileId}.${process.pid}.${Date.now()}.${Math.floor(Math.random() * 10000)}.part`
  );

  // Compress to clean 40kbps CBR mono MP3 with valid Xing header so mobile browsers
  // (iOS Safari Range: bytes=0-1 and Android Chrome) get full HTTP 206 byte-range seeking
  // and tiny file sizes (~1.1 MB per 4-min track).
  const ffArgs = [
    '-v',
    'error',
    '-y',
    '-reconnect',
    '1',
    '-reconnect_streamed',
    '1',
    '-reconnect_delay_max',
    '2',
    '-probesize',
    '256k',
    '-analyzeduration',
    '500000',
    '-i',
    upstreamUrl,
    '-vn',
    '-map_metadata',
    '-1',
    '-id3v2_version',
    '0',
    '-write_xing',
    '1',
    '-c:a',
    'libmp3lame',
    '-ac',
    '1',
    '-ar',
    '22050',
    '-b:a',
    '40k',
    '-compression_level',
    '7',
    '-f',
    'mp3',
    partPath,
  ];

  const jobPromise = new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      activeCompressJobs.delete(fileId);
      resolve(ok);
    };

    const cleanupPart = () => {
      try {
        if (fs.existsSync(partPath)) fs.unlinkSync(partPath);
      } catch {
        // Ignore cleanup errors
      }
    };

    const proc = spawn('ffmpeg', ffArgs, {
      shell: false,
      stdio: ['ignore', 'ignore', 'pipe'],
    });

    const killTimer = setTimeout(() => {
      try {
        proc.kill('SIGKILL');
      } catch {
        // Ignore kill error
      }
    }, TRANSCODE_TIMEOUT_MS);

    proc.on('error', () => {
      clearTimeout(killTimer);
      cleanupPart();
      finish(false);
    });

    proc.on('close', (code) => {
      clearTimeout(killTimer);
      if (code === 0 && fs.existsSync(partPath)) {
        try {
          const stat = fs.statSync(partPath);
          if (stat.size > 2048) {
            pruneAudioDiskCache();
            fs.renameSync(partPath, finalPath);
            finish(true);
            return;
          }
        } catch {
          // Clean up below
        }
      }
      cleanupPart();
      finish(false);
    });
  });

  activeCompressJobs.set(fileId, jobPromise);
  return jobPromise;
}

function buildClampedRangeHeader(rawRange: string | undefined): string {
  const defaultRange = `bytes=0-${MAX_PROXY_CHUNK_BYTES - 1}`;
  if (typeof rawRange !== 'string') return defaultRange;
  const trimmed = rawRange.trim();
  const match = trimmed.match(SAFE_RANGE_PATTERN);
  if (!match) return defaultRange;

  const rawStart = match[1];
  const rawEnd = match[2];

  // Suffix range (e.g. bytes=-65536 for ID3v1 footer tags)
  if (rawStart === '' && rawEnd !== '') {
    const suffixLen = Math.max(1, Math.min(Number(rawEnd) || MAX_PROXY_CHUNK_BYTES, MAX_PROXY_CHUNK_BYTES));
    return `bytes=-${suffixLen}`;
  }

  const start = Math.max(0, Number(rawStart) || 0);
  if (rawEnd === '') {
    // Open-ended range (e.g. Chrome's "bytes=0-"): cap to 1.5 MB chunk so serverless responses never exceed 4.5 MB
    return `bytes=${start}-${start + MAX_PROXY_CHUNK_BYTES - 1}`;
  }

  const requestedEnd = Math.max(start, Number(rawEnd) || start);
  const clampedEnd = Math.min(requestedEnd, start + MAX_PROXY_CHUNK_BYTES - 1);
  return `bytes=${start}-${clampedEnd}`;
}

async function proxyDirectDriveAudio(
  req: Request,
  res: Response,
  fileId: string,
  upstreamUrl: string,
  isDownload: boolean
): Promise<void> {
  // On Vercel serverless, full MP3 downloads often exceed the 4.5 MB function payload limit;
  // redirect allowlisted file downloads directly to Google Drive's attachment endpoint.
  if (isDownload && process.env.VERCEL) {
    res.redirect(302, upstreamUrl);
    return;
  }

  const upstreamHeaders: Record<string, string> = {
    'User-Agent': 'Mozilla/5.0',
  };

  if (!isDownload) {
    upstreamHeaders.Range = buildClampedRangeHeader(
      typeof req.headers.range === 'string' ? req.headers.range : undefined
    );
  }

  const controller = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) {
      controller.abort();
    }
  });

  try {
    const upstreamResp = await fetch(upstreamUrl, {
      method: req.method === 'HEAD' ? 'HEAD' : 'GET',
      headers: upstreamHeaders,
      redirect: 'follow',
      signal: controller.signal,
    });

    if (upstreamResp.status === 416) {
      res.status(416);
      const cr = upstreamResp.headers.get('content-range');
      if (cr) res.setHeader('Content-Range', cr);
      res.end();
      return;
    }

    if (!upstreamResp.ok && upstreamResp.status !== 206) {
      res.status(502).json({ error: 'Audio track is temporarily unavailable.' });
      return;
    }

    const rawContentType = (upstreamResp.headers.get('content-type') || 'audio/mpeg').toLowerCase();
    const isAudioContent =
      rawContentType.startsWith('audio/') ||
      rawContentType.startsWith('application/octet-stream');

    if (!isAudioContent) {
      res.status(502).json({ error: 'Upstream file could not be streamed as audio.' });
      return;
    }

    const contentType = rawContentType.startsWith('audio/') ? rawContentType : 'audio/mpeg';
    const contentLength = upstreamResp.headers.get('content-length');
    const contentRange = upstreamResp.headers.get('content-range');

    res.status(upstreamResp.status === 206 ? 206 : 200);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (contentRange) res.setHeader('Content-Range', contentRange);

    if (isDownload) {
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${getSafeDownloadFileName(fileId)}"`
      );
    }

    if (req.method === 'HEAD' || !upstreamResp.body) {
      if (contentLength) res.setHeader('Content-Length', contentLength);
      res.end();
      return;
    }

    // For clamped <= 1.5 MB playback chunks, buffer & send cleanly so serverless functions
    // (Vercel) always flush exact Content-Length without premature stream termination.
    if (!isDownload) {
      const chunk = Buffer.from(await upstreamResp.arrayBuffer());
      if (res.writableEnded || res.destroyed) return;
      res.setHeader('Content-Length', String(chunk.length));
      res.send(chunk);
      return;
    }

    if (contentLength) res.setHeader('Content-Length', contentLength);

    const nodeStream = Readable.fromWeb(
      upstreamResp.body as unknown as import('node:stream/web').ReadableStream
    );

    await new Promise<void>((resolve) => {
      nodeStream.on('error', () => {
        if (!res.headersSent) {
          res.status(502).end();
        } else if (!res.writableEnded) {
          res.end();
        }
        resolve();
      });
      res.on('finish', resolve);
      res.on('close', resolve);
      nodeStream.pipe(res);
    });
  } catch (err) {
    if ((err as Error)?.name === 'AbortError' || res.writableEnded) {
      return;
    }
    if (!res.headersSent) {
      res.status(502).json({ error: 'Unable to stream devotional song right now.' });
    }
  }
}

export async function streamBakthiSong(req: Request, res: Response): Promise<void> {
  const fileId = String(req.params.fileId || '').trim();
  const allowed = await isAllowedBakthiFileId(fileId);
  if (!allowed) {
    res.status(404).json({ error: 'Requested devotional track was not found.' });
    return;
  }

  const isDownload = req.query.download === '1';
  const upstreamUrl = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(
    fileId
  )}&export=download&confirm=t`;

  // On Vercel Serverless Functions, ffmpeg is unavailable and responses are capped at 4.5 MB:
  // stream directly in fast 1.5 MB HTTP 206 byte-range chunks for instant playback & seeking.
  if (process.env.VERCEL) {
    await proxyDirectDriveAudio(req, res, fileId, upstreamUrl, isDownload);
    return;
  }

  const cachedPath = getCachedAudioPath(fileId);

  // 1. Cached 40kbps file on disk: instant playback + full HTTP 206 byte-range seeking (iOS & Android)
  try {
    if (fs.existsSync(cachedPath) && fs.statSync(cachedPath).size > 2048) {
      serveLocalAudioFile(req, res, cachedPath, fileId, isDownload);
      return;
    }
  } catch {
    // Fall through to compress
  }

  // 2. Compress cleanly to 40kbps seekable MP3 so iOS Safari (Range: bytes=0-1) & Android Chrome play reliably
  const ok = await ensureCompressedAudioFile(fileId, upstreamUrl, cachedPath);
  if (ok && fs.existsSync(cachedPath)) {
    if (!res.writableEnded && !res.destroyed) {
      serveLocalAudioFile(req, res, cachedPath, fileId, isDownload);
    }
    return;
  }

  // 3. Fallback to direct Range-enabled Google Drive stream if transcoder is unavailable
  if (!res.writableEnded && !res.destroyed) {
    await proxyDirectDriveAudio(req, res, fileId, upstreamUrl, isDownload);
  }
}
