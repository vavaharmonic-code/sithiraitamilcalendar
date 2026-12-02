import * as Astronomy from 'astronomy-engine';

export const SOUTH_INDIAN_HOUSE_KEYS = [
  'meenam',
  'mesham',
  'rishabam',
  'mithunam',
  'kadagam',
  'simmam',
  'kanni',
  'thulam',
  'viruchigam',
  'dhanusu',
  'makaram',
  'kumbam',
] as const;

export type SouthIndianHouseKey = (typeof SOUTH_INDIAN_HOUSE_KEYS)[number];

// Rasi order starting from Mesham = 0 .. Meenam = 11
const RASI_KEYS_FROM_MESHAM: SouthIndianHouseKey[] = [
  'mesham',
  'rishabam',
  'mithunam',
  'kadagam',
  'simmam',
  'kanni',
  'thulam',
  'viruchigam',
  'dhanusu',
  'makaram',
  'kumbam',
  'meenam',
];

export const RASI_TA = [
  'மேஷம்', 'ரிஷபம்', 'மிதுனம்', 'கடகம்', 'சிம்மம்', 'கன்னி',
  'துலாம்', 'விருச்சிகம்', 'தனுசு', 'மகரம்', 'கும்பம்', 'மீனம்',
];
export const RASI_EN = [
  'Mesham', 'Rishabam', 'Mithunam', 'Kadagam', 'Simmam', 'Kanni',
  'Thulam', 'Viruchigam', 'Dhanusu', 'Makaram', 'Kumbam', 'Meenam',
];

export const TAMIL_MONTHS_TA = [
  'சித்திரை', 'வைகாசி', 'ஆனி', 'ஆடி', 'ஆவணி', 'புரட்டாசி',
  'ஐப்பசி', 'கார்த்திகை', 'மார்கழி', 'தை', 'மாசி', 'பங்குனி',
];
export const TAMIL_MONTHS_EN = [
  'Chithirai', 'Vaikasi', 'Aani', 'Aadi', 'Aavani', 'Purattasi',
  'Aippasi', 'Karthigai', 'Margazhi', 'Thai', 'Maasi', 'Panguni',
];

export const NAKSHATRAM_TA = [
  'அஸ்வினி', 'பரணி', 'கிருத்திகை', 'ரோகிணி', 'மிருகசீரிஷம்', 'திருவாதிரை',
  'புனர்பூசம்', 'பூசம்', 'ஆயில்யம்', 'மகம்', 'பூரம்', 'உத்திரம்',
  'ஹஸ்தம்', 'சித்திரை', 'சுவாதி', 'விசாகம்', 'அனுஷம்', 'கேட்டை',
  'மூலம்', 'பூராடம்', 'உத்திராடம்', 'திருவோணம்', 'அவிட்டம்', 'சதயம்',
  'பூரட்டாதி', 'உத்திரட்டாதி', 'ரேவதி',
];
export const NAKSHATRAM_EN = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashirsha', 'Thiruvathirai',
  'Punarpoosam', 'Poosam', 'Ayilyam', 'Magam', 'Pooram', 'Uthiram',
  'Hastham', 'Chithirai', 'Swathi', 'Visagam', 'Anusham', 'Kettai',
  'Moolam', 'Pooradam', 'Uthiradam', 'Thiruvonam', 'Avittam', 'Sathayam',
  'Poorattathi', 'Uthirattathi', 'Revathi',
];

export const THITHI_15_TA = [
  'பிரதமை', 'துவிதியை', 'திருதியை', 'சதுர்த்தி', 'பஞ்சமி',
  'சஷ்டி', 'சப்தமி', 'அஷ்டமி', 'நவமி', 'தசமி',
  'ஏகாதசி', 'துவாதசி', 'திரயோதசி', 'சதுர்தசி', 'பௌர்ணமி',
];
export const THITHI_15_EN = [
  'Prathamai', 'Dwithiyai', 'Thrithiyai', 'Chaturthi', 'Panchami',
  'Sashti', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Pournami',
];

const NITHYA_YOGAM_TA = [
  'விஷ்கம்பம்', 'ப்ரீதி', 'ஆயுஷ்மான்', 'சௌபாக்கியம்', 'சோபனம்', 'அதிகண்டம்',
  'சுகர்மம்', 'திருதி', 'சூலம்', 'கண்டம்', 'விருத்தி', 'துருவம்',
  'வியாகாதம்', 'ஹர்ஷணம்', 'வஜ்ரம்', 'சித்தி', 'வியதீபாதம்', 'வரீயான்',
  'பரிகம்', 'சிவம்', 'சித்தம்', 'சாத்தியம்', 'சுபம்', 'சுப்ரம்',
  'பிராம்யம்', 'ஐந்திரம்', 'வைதிருதி',
];
const NITHYA_YOGAM_EN = [
  'Vishkambam', 'Preeti', 'Ayushman', 'Saubhagyam', 'Sobhanam', 'Atigandam',
  'Sukarmam', 'Dhriti', 'Soolam', 'Gandam', 'Vriddhi', 'Dhruvam',
  'Vyaghatham', 'Harshanam', 'Vajram', 'Siddhi', 'Vyatipatham', 'Variyan',
  'Parigham', 'Sivam', 'Siddham', 'Sadhyam', 'Subham', 'Shubram',
  'Brahmam', 'Indram', 'Vaidhriti',
];

const KARANAM_MOVABLE_TA = ['பவம்', 'பாலவம்', 'கௌலவம்', 'தைதூலை', 'கரசை', 'வணிசை', 'விஷ்டி'];
const KARANAM_MOVABLE_EN = ['Bava', 'Balava', 'Kaulava', 'Taitula', 'Garaja', 'Vanija', 'Vishti'];

// Traditional Tamil 60-year cycle (1987 Apr 14 = Prabhava index 0)
export const TAMIL_YEARS_TA = [
  'பிரபவ', 'விபவ', 'சுக்ல', 'பிரமோதூத', 'பிரஜோத்பத்தி', 'ஆங்கீரச',
  'ஸ்ரீமுக', 'பவ', 'யுவ', 'தாது', 'ஈஸ்வர', 'வெகுதான்ய',
  'பிரமாதி', 'விக்ரம', 'விஷு', 'சித்ரபானு', 'சுபானு', 'தாரண',
  'பார்த்திப', 'விய', 'சர்வஜித்', 'சர்வதாரி', 'விரோதி', 'விக்ருதி',
  'கர', 'நந்தன', 'விஜய', 'ஜய', 'மன்மத', 'துன்முகி',
  'ஹேவிளம்பி', 'விளம்பி', 'விகாரி', 'சார்வரி', 'பிலவ', 'சுபகிருது',
  'சோபகிருது', 'குரோதி', 'விசுவாவசு', 'பரபவ', 'பிலவங்க', 'கீலக',
  'சௌமிய', 'சாதாரண', 'விரோதிகிருது', 'பரிதாபி', 'பிரமாதீச', 'ஆனந்த',
  'ராக்ஷச', 'நள', 'பிங்கள', 'காளயுக்தி', 'சித்தார்த்தி', 'ரௌத்ரி',
  'துன்மதி', 'துந்துபி', 'ருத்ரோத்காரி', 'ரக்தாக்ஷி', 'குரோதன', 'அக்ஷய',
];
export const TAMIL_YEARS_EN = [
  'Prabhava', 'Vibhava', 'Shukla', 'Pramodoota', 'Prajothpatti', 'Angirasa',
  'Srimukha', 'Bhava', 'Yuva', 'Dhatu', 'Eeshwara', 'Bahudhanya',
  'Pramathi', 'Vikrama', 'Vishu', 'Chitrabhanu', 'Subhanu', 'Tharana',
  'Parthiba', 'Viya', 'Sarvajith', 'Sarvadhari', 'Virodhi', 'Vikruthi',
  'Kara', 'Nandhana', 'Vijaya', 'Jaya', 'Manmatha', 'Dhunmukhi',
  'Hevilambi', 'Vilambi', 'Vikari', 'Sarvari', 'Plava', 'Subhakrith',
  'Shobhakrith', 'Krodhi', 'Vishvavasu', 'Parabhava', 'Plavanga', 'Keelaka',
  'Saumya', 'Sadharana', 'Virodhikrith', 'Paridhabi', 'Pramadheecha', 'Anandha',
  'Rakshasa', 'Nala', 'Pingala', 'Kalayukthi', 'Siddharthi', 'Raudri',
  'Dunmathi', 'Dhundhubhi', 'Rudhrodhgari', 'Raktakshi', 'Krodhana', 'Akshaya',
];

// Vimshottari Mahadasa Lords (order starting from Ashwini = Ketu)
const VIMSHOTTARI_LORDS = [
  { ta: 'கேது', en: 'Ketu', years: 7 },
  { ta: 'சுக்கிரன்', en: 'Venus', years: 20 },
  { ta: 'சூரியன்', en: 'Sun', years: 6 },
  { ta: 'சந்திரன்', en: 'Moon', years: 10 },
  { ta: 'செவ்வாய்', en: 'Mars', years: 7 },
  { ta: 'ராகு', en: 'Rahu', years: 18 },
  { ta: 'குரு', en: 'Jupiter', years: 16 },
  { ta: 'சனி', en: 'Saturn', years: 19 },
  { ta: 'புதன்', en: 'Mercury', years: 17 },
];

// Traditional South Indian Thithi Soonyam (Dagdha Rasi) table indexed by thithiPos (0..14)
const THITHI_SOONYAM_BY_POS: Array<{ ta: string; en: string }> = [
  { ta: 'துலாம், மகரம்', en: 'Thulam, Makaram' }, // 0 Prathamai
  { ta: 'தனுசு, மீனம்', en: 'Dhanusu, Meenam' }, // 1 Dwithiyai
  { ta: 'சிம்மம், மகரம்', en: 'Simmam, Makaram' }, // 2 Thrithiyai
  { ta: 'ரிஷபம், கும்பம்', en: 'Rishabam, Kumbam' }, // 3 Chaturthi
  { ta: 'மிதுனம், கன்னி', en: 'Mithunam, Kanni' }, // 4 Panchami
  { ta: 'மேஷம், சிம்மம்', en: 'Mesham, Simmam' }, // 5 Sashti
  { ta: 'கடகம், தனுசு', en: 'Kadagam, Dhanusu' }, // 6 Saptami
  { ta: 'மிதுனம், கன்னி', en: 'Mithunam, Kanni' }, // 7 Ashtami
  { ta: 'சிம்மம், விருச்சிகம்', en: 'Simmam, Viruchigam' }, // 8 Navami
  { ta: 'சிம்மம், விருச்சிகம்', en: 'Simmam, Viruchigam' }, // 9 Dashami
  { ta: 'தனுசு, மீனம்', en: 'Dhanusu, Meenam' }, // 10 Ekadashi
  { ta: 'துலாம், மகரம்', en: 'Thulam, Makaram' }, // 11 Dwadashi
  { ta: 'ரிஷபம், சிம்மம்', en: 'Rishabam, Simmam' }, // 12 Trayodashi
  { ta: 'மிதுனம், கன்னி, தனுசு, மீனம்', en: 'Mithunam, Kanni, Dhanusu, Meenam' }, // 13 Chaturdashi
  { ta: 'இல்லை', en: 'None' }, // 14 Pournami / Amavasai
];

// Traditional Rajju groups (for matching Tamil Nakshatrams)
// 0=Paadha, 1=Kati, 2=Nabhi, 3=Kantha, 4=Siro
const STAR_RAJJU = [
  0, 1, 2, 3, 4, 3, 2, 1, 0, // 0..8
  0, 1, 2, 3, 4, 3, 2, 1, 0, // 9..17
  0, 1, 2, 3, 4, 3, 2, 1, 0, // 18..26
];

// Built-in gazetteer of Tamil Nadu, Puducherry, India, and diaspora locations
export interface GeoLocation {
  lat: number;
  lon: number;
  tzOffsetMinutes: number; // +330 for IST
  resolvedName: string;
}

const KNOWN_LOCATIONS: Array<{ aliases: string[]; lat: number; lon: number; tz: number; name: string }> = [
  { aliases: ['chennai', 'madras', 'சென்னை'], lat: 13.0827, lon: 80.2707, tz: 330, name: 'Chennai' },
  { aliases: ['karaikal', 'காரைக்கால்'], lat: 10.9254, lon: 79.8380, tz: 330, name: 'Karaikal' },
  { aliases: ['puducherry', 'pondicherry', 'pondy', 'புதுச்சேரி', 'பாண்டிச்சேரி'], lat: 11.9416, lon: 79.8083, tz: 330, name: 'Puducherry' },
  { aliases: ['thirupathur', 'tirupathur', 'tirupattur', 'thirupattur', 'திருப்பத்தூர்'], lat: 12.4950, lon: 78.5678, tz: 330, name: 'Tirupathur' },
  { aliases: ['madurai', 'மதுரை'], lat: 9.9252, lon: 78.1198, tz: 330, name: 'Madurai' },
  { aliases: ['coimbatore', 'kovai', 'கோயம்புத்தூர்', 'கோவை'], lat: 11.0168, lon: 76.9558, tz: 330, name: 'Coimbatore' },
  { aliases: ['trichy', 'tiruchirappalli', 'tiruchirapalli', 'திருச்சி', 'திருச்சிராப்பள்ளி'], lat: 10.7905, lon: 78.7047, tz: 330, name: 'Tiruchirappalli' },
  { aliases: ['salem', 'சேலம்'], lat: 11.6643, lon: 78.1460, tz: 330, name: 'Salem' },
  { aliases: ['tirunelveli', 'nellai', 'திருநெல்வேலி', 'நெல்லை'], lat: 8.7139, lon: 77.7567, tz: 330, name: 'Tirunelveli' },
  { aliases: ['erode', 'ஈரோடு'], lat: 11.3410, lon: 77.7172, tz: 330, name: 'Erode' },
  { aliases: ['vellore', 'வேலூர்'], lat: 12.9165, lon: 79.1325, tz: 330, name: 'Vellore' },
  { aliases: ['thanjavur', 'tanjore', 'தஞ்சாவூர்'], lat: 10.7870, lon: 79.1378, tz: 330, name: 'Thanjavur' },
  { aliases: ['kumbakonam', 'கும்பகோணம்'], lat: 10.9602, lon: 79.3845, tz: 330, name: 'Kumbakonam' },
  { aliases: ['mayiladuthurai', 'மயிலாடுதுறை'], lat: 11.1018, lon: 79.6520, tz: 330, name: 'Mayiladuthurai' },
  { aliases: ['nagapattinam', 'நாகப்பட்டினம்'], lat: 10.7672, lon: 79.8449, tz: 330, name: 'Nagapattinam' },
  { aliases: ['thiruvarur', 'tiruvarur', 'திருவாரூர்'], lat: 10.7725, lon: 79.6368, tz: 330, name: 'Thiruvarur' },
  { aliases: ['cuddalore', 'கடலூர்'], lat: 11.7480, lon: 79.7714, tz: 330, name: 'Cuddalore' },
  { aliases: ['chidambaram', 'சிதம்பரம்'], lat: 11.3992, lon: 79.6935, tz: 330, name: 'Chidambaram' },
  { aliases: ['villupuram', 'viluppuram', 'விழுப்புரம்'], lat: 11.9401, lon: 79.4861, tz: 330, name: 'Villupuram' },
  { aliases: ['kanchipuram', 'kancheepuram', 'காஞ்சிபுரம்'], lat: 12.8342, lon: 79.7036, tz: 330, name: 'Kanchipuram' },
  { aliases: ['tiruvannamalai', 'thiruvannamalai', 'திருவண்ணாமலை'], lat: 12.2253, lon: 79.0747, tz: 330, name: 'Tiruvannamalai' },
  { aliases: ['dharmapuri', 'தர்மபுரி'], lat: 12.1211, lon: 78.1582, tz: 330, name: 'Dharmapuri' },
  { aliases: ['krishnagiri', 'கிருஷ்ணகிரி'], lat: 12.5186, lon: 78.2137, tz: 330, name: 'Krishnagiri' },
  { aliases: ['hosur', 'ஓசூர்'], lat: 12.7409, lon: 77.8253, tz: 330, name: 'Hosur' },
  { aliases: ['namakkal', 'நாமக்கல்'], lat: 11.2189, lon: 78.1674, tz: 330, name: 'Namakkal' },
  { aliases: ['karur', 'கரூர்'], lat: 10.9601, lon: 78.0766, tz: 330, name: 'Karur' },
  { aliases: ['dindigul', 'திண்டுக்கல்'], lat: 10.3673, lon: 77.9803, tz: 330, name: 'Dindigul' },
  { aliases: ['palani', 'பழனி'], lat: 10.4500, lon: 77.5209, tz: 330, name: 'Palani' },
  { aliases: ['theni', 'தேனி'], lat: 10.0104, lon: 77.4768, tz: 330, name: 'Theni' },
  { aliases: ['virudhunagar', 'விருதுநகர்'], lat: 9.5680, lon: 77.9624, tz: 330, name: 'Virudhunagar' },
  { aliases: ['sivakasi', 'சிவகாசி'], lat: 9.4533, lon: 77.8024, tz: 330, name: 'Sivakasi' },
  { aliases: ['sivaganga', 'sivagangai', 'சிவகங்கை'], lat: 9.8433, lon: 78.4809, tz: 330, name: 'Sivaganga' },
  { aliases: ['karaikudi', 'காரைக்குடி'], lat: 10.0735, lon: 78.7732, tz: 330, name: 'Karaikudi' },
  { aliases: ['pudukkottai', 'புதுக்கோட்டை'], lat: 10.3797, lon: 78.8208, tz: 330, name: 'Pudukkottai' },
  { aliases: ['ramanathapuram', 'ramnad', 'ராமநாதபுரம்'], lat: 9.3639, lon: 78.8395, tz: 330, name: 'Ramanathapuram' },
  { aliases: ['rameswaram', 'ராமேஸ்வரம்'], lat: 9.2876, lon: 79.3129, tz: 330, name: 'Rameswaram' },
  { aliases: ['thoothukudi', 'tuticorin', 'தூத்துக்குடி'], lat: 8.7642, lon: 78.1348, tz: 330, name: 'Thoothukudi' },
  { aliases: ['nagercoil', 'நாகர்கோவில்'], lat: 8.1833, lon: 77.4119, tz: 330, name: 'Nagercoil' },
  { aliases: ['kanyakumari', 'kanniyakumari', 'கன்னியாகுமரி'], lat: 8.0883, lon: 77.5385, tz: 330, name: 'Kanyakumari' },
  { aliases: ['tenkasi', 'தென்காசி'], lat: 8.9591, lon: 77.3161, tz: 330, name: 'Tenkasi' },
  { aliases: ['tiruppur', 'tirupur', 'திருப்பூர்'], lat: 11.1085, lon: 77.3411, tz: 330, name: 'Tiruppur' },
  { aliases: ['pollachi', 'பொள்ளாச்சி'], lat: 10.6583, lon: 77.0087, tz: 330, name: 'Pollachi' },
  { aliases: ['ooty', 'udhagamandalam', 'ஊட்டி'], lat: 11.4102, lon: 76.6950, tz: 330, name: 'Ooty' },
  { aliases: ['ariyalur', 'அரியலூர்'], lat: 11.1401, lon: 79.0786, tz: 330, name: 'Ariyalur' },
  { aliases: ['perambalur', 'பெரம்பலூர்'], lat: 11.2342, lon: 78.8807, tz: 330, name: 'Perambalur' },
  { aliases: ['kallakurichi', 'கள்ளக்குறிச்சி'], lat: 11.7384, lon: 78.9639, tz: 330, name: 'Kallakurichi' },
  { aliases: ['ranipet', 'ராணிப்பேட்டை'], lat: 12.9222, lon: 79.3333, tz: 330, name: 'Ranipet' },
  { aliases: ['chengalpattu', 'செங்கல்பட்டு'], lat: 12.6921, lon: 79.9756, tz: 330, name: 'Chengalpattu' },
  { aliases: ['tiruvallur', 'திருவள்ளூர்'], lat: 13.1431, lon: 79.9089, tz: 330, name: 'Tiruvallur' },
  { aliases: ['bengaluru', 'bangalore', 'பெங்களூரு', 'பெங்களூர்'], lat: 12.9716, lon: 77.5946, tz: 330, name: 'Bengaluru' },
  { aliases: ['hyderabad', 'ஹைதராபாத்'], lat: 17.3850, lon: 78.4867, tz: 330, name: 'Hyderabad' },
  { aliases: ['mumbai', 'bombay', 'மும்பை'], lat: 19.0760, lon: 72.8777, tz: 330, name: 'Mumbai' },
  { aliases: ['delhi', 'new delhi', 'டெல்லி'], lat: 28.6139, lon: 77.2090, tz: 330, name: 'New Delhi' },
  { aliases: ['kolkata', 'calcutta', 'கொல்கத்தா'], lat: 22.5726, lon: 88.3639, tz: 330, name: 'Kolkata' },
  { aliases: ['kochi', 'cochin', 'கொச்சி'], lat: 9.9312, lon: 76.2673, tz: 330, name: 'Kochi' },
  { aliases: ['trivandrum', 'thiruvananthapuram', 'திருவனந்தபுரம்'], lat: 8.5241, lon: 76.9366, tz: 330, name: 'Thiruvananthapuram' },
  { aliases: ['singapore', 'சிங்கப்பூர்'], lat: 1.3521, lon: 103.8198, tz: 480, name: 'Singapore' },
  { aliases: ['kuala lumpur', 'malaysia', 'மலேசியா', 'கோலாலம்பூர்'], lat: 3.1390, lon: 101.6869, tz: 480, name: 'Kuala Lumpur' },
  { aliases: ['colombo', 'jaffna', 'sri lanka', 'கொழும்பு', 'யாழ்ப்பாணம்', 'இலங்கை'], lat: 6.9271, lon: 79.8612, tz: 330, name: 'Colombo' },
  { aliases: ['dubai', 'abu dhabi', 'uae', 'துபாய்'], lat: 25.2048, lon: 55.2708, tz: 240, name: 'Dubai' },
  { aliases: ['london', 'uk', 'லண்டன்'], lat: 51.5072, lon: -0.1276, tz: 0, name: 'London' },
  { aliases: ['new york', 'usa', 'நியூயார்க்'], lat: 40.7128, lon: -74.0060, tz: -300, name: 'New York' },
  { aliases: ['toronto', 'canada', 'டொராண்டோ'], lat: 43.6532, lon: -79.3832, tz: -300, name: 'Toronto' },
  { aliases: ['sydney', 'australia', 'சிட்னி'], lat: -33.8688, lon: 151.2093, tz: 600, name: 'Sydney' },
];

export function lookupKnownLocation(placeText: string): GeoLocation | null {
  const norm = placeText.toLowerCase().trim();
  if (!norm) return null;
  for (const loc of KNOWN_LOCATIONS) {
    if (loc.aliases.some((alias) => norm.includes(alias))) {
      return {
        lat: loc.lat,
        lon: loc.lon,
        tzOffsetMinutes: loc.tz,
        resolvedName: loc.name,
      };
    }
  }
  return null;
}

export function norm360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export type PanchangamSystem = 'thirukanitham' | 'vakya';

/**
 * Computes True Lahiri (Chitra Paksha / SE_SIDM_LAHIRI) Ayanamsa in degrees
 * for any AstroTime using IAU precession + nutation in longitude from astronomy-engine.
 */
export function getLahiriAyanamsa(time: Astronomy.AstroTime): number {
  // time.tt is days since J2000.0 (TT)
  const T = time.tt / 36525.0;
  const tilt = Astronomy.e_tilt(time);
  // SE_SIDM_LAHIRI mean value at J2000.0 = 23° 51' 25.5324" = 23.85709233 deg
  // Note: tilt.dpsi from astronomy-engine is in arcseconds, so divide by 3600 for degrees.
  const meanLahiri = 23.85709233 + 1.3968878 * T + 0.0003086 * T * T;
  return meanLahiri + tilt.dpsi / 3600;
}

/**
 * Computes traditional South Indian Vakya Panchangam (Surya Siddhanta / Vakyam) Ayanamsa.
 * Traditional Tamil Vakya Panchangam uses the classical 54"/year rate from the Surya Siddhanta
 * epoch (~22° 27' 38" at J2000.0, ~1.4° less than modern Lahiri in the contemporary era).
 */
export function getVakyaAyanamsa(time: Astronomy.AstroTime): number {
  const T = time.tt / 36525.0;
  return 22.4605556 + 1.5 * T;
}

export function getAyanamsaForSystem(
  time: Astronomy.AstroTime,
  panchangamType: PanchangamSystem = 'thirukanitham'
): number {
  return panchangamType === 'vakya' ? getVakyaAyanamsa(time) : getLahiriAyanamsa(time);
}

/**
 * Computes Mean Lunar North Node (Rahu) tropical longitude in degrees (Meeus Ch. 47)
 */
export function getRahuTropicalLongitude(time: Astronomy.AstroTime): number {
  const T = time.tt / 36525.0;
  const T2 = T * T;
  const T3 = T2 * T;
  const omega =
    125.0445479 -
    1934.1362891 * T +
    0.0020754 * T2 +
    T3 / 467441 -
    (T3 * T) / 60616000;
  return norm360(omega);
}

/**
 * Computes Apparent Geocentric Tropical Ecliptic Longitude using astronomy-engine
 */
export function getTropicalPlanetLongitude(
  body: Astronomy.Body,
  time: Astronomy.AstroTime
): number {
  if (body === Astronomy.Body.Sun) {
    return norm360(Astronomy.SunPosition(time).elon);
  }
  if (body === Astronomy.Body.Moon) {
    return norm360(Astronomy.EclipticGeoMoon(time).lon);
  }
  // Convert J2000 geocentric equatorial vector to True Ecliptic of Date (matches SunPosition & EclipticGeoMoon)
  const geoVec = Astronomy.GeoVector(body, time, true);
  const rot = Astronomy.Rotation_EQJ_ECT(time);
  const ectVec = Astronomy.RotateVector(rot, geoVec);
  return norm360((Math.atan2(ectVec.y, ectVec.x) * 180) / Math.PI);
}

/**
 * Computes Tropical Ascendant (Eastern Horizon Ecliptic Longitude) using
 * Greenwich Apparent Sidereal Time & True Obliquity from astronomy-engine.
 */
export function getTropicalAscendant(
  time: Astronomy.AstroTime,
  latDeg: number,
  lonDeg: number
): number {
  const gastHours = Astronomy.SiderealTime(time); // Greenwich Apparent Sidereal Time (0..24h)
  const lstDeg = norm360(gastHours * 15 + lonDeg);
  const theta = (lstDeg * Math.PI) / 180;
  const eps = (Astronomy.e_tilt(time).tobl * Math.PI) / 180;
  const phi = (latDeg * Math.PI) / 180;

  const y = Math.cos(theta);
  const x = -(Math.sin(theta) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps));
  return norm360((Math.atan2(y, x) * 180) / Math.PI);
}

/**
 * Exact South Indian Tamil Solar Date (Tamil Month 0..11 & Day 1..32)
 * using astronomy-engine SunPosition + Lahiri Ayanamsa.
 * Rule: The solar month on civil date D is the Sun's sidereal sign at local sunset (~18:00 local time).
 */
export function computeTamilSolarDateWithAstronomy(
  year: number,
  month: number, // 1..12
  day: number, // 1..31
  tzOffsetMinutes: number,
  panchangamType: PanchangamSystem = 'thirukanitham'
): { tmIdx: number; tamilDay: number; tamilYearIdx: number } {
  const getSolarMonthIdxAtCivilDay = (utcMidnightMs: number): number => {
    // 18:00 local time = utcMidnightMs + (18 * 60 - tzOffsetMinutes) * 60000
    const sunsetUtcMs = utcMidnightMs + (18 * 60 - tzOffsetMinutes) * 60000;
    const t = Astronomy.MakeTime(new Date(sunsetUtcMs));
    const sunTrop = getTropicalPlanetLongitude(Astronomy.Body.Sun, t);
    const ayan = getAyanamsaForSystem(t, panchangamType);
    const sunSid = norm360(sunTrop - ayan);
    return Math.floor(sunSid / 30) % 12;
  };

  const targetMidnightMs = Date.UTC(year, month - 1, day);
  const tmIdx = getSolarMonthIdxAtCivilDay(targetMidnightMs);
  let tamilDay = 1;
  let cursor = targetMidnightMs - 86400000;
  while (tamilDay < 33 && getSolarMonthIdxAtCivilDay(cursor) === tmIdx) {
    tamilDay++;
    cursor -= 86400000;
  }

  // Tamil 60-year cycle changes at Chithirai 1 (tmIdx === 0 around mid-April)
  const effectiveTamilYearStart = tmIdx >= 9 && month <= 4 ? year - 1 : year;
  const tamilYearIdx = (((effectiveTamilYearStart - 1987) % 60) + 60) % 60;

  return { tmIdx, tamilDay, tamilYearIdx };
}

function formatLocalClock12h(utcDate: Date | null, tzOffsetMinutes: number, fallback: string): string {
  if (!utcDate) return fallback;
  const localMs = utcDate.getTime() + tzOffsetMinutes * 60000;
  const d = new Date(localMs);
  const hh = d.getUTCHours();
  const mm = d.getUTCMinutes();
  const ss = d.getUTCSeconds();
  const suffix = hh >= 12 ? 'pm' : 'am';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')} ${suffix}`;
}

export interface HousePlacement {
  houseKey: SouthIndianHouseKey;
  planetsTa: string[];
  planetsEn: string[];
  isLagnam: boolean;
}

export interface ThirukanithaJathagamComputation {
  panchangamType: PanchangamSystem;
  panchangamLabelTa: string;
  panchangamLabelEn: string;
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
  rasiChart: HousePlacement[];
  navamsamChart: HousePlacement[];
  dasaBalanceTa: string;
  dasaBalanceEn: string;
  bhavaChangeTa: string;
  bhavaChangeEn: string;
}

/**
 * Computes a complete, 100% deterministic South Indian Jathagam
 * (Rasi D1 + Navamsam D9 + Panchangam + Vimshottari Mahadasa Balance + Yogi/Avayogi)
 * supporting both Thirukanitham (SE_SIDM_LAHIRI) and Vakya Panchangam systems.
 */
export function computeThirukanithaJathagam(params: {
  dob: string; // YYYY-MM-DD
  tob: string; // HH:MM (24h local time)
  location: GeoLocation;
  panchangamType?: PanchangamSystem;
}): ThirukanithaJathagamComputation {
  const panchangamType: PanchangamSystem =
    params.panchangamType === 'vakya' ? 'vakya' : 'thirukanitham';
  const [yStr, mStr, dStr] = params.dob.split('-');
  const [hStr, minStr] = params.tob.split(':');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  const hour = Number(hStr);
  const minute = Number(minStr);
  const { lat, lon, tzOffsetMinutes } = params.location;

  // Convert local civil birth time to exact UTC timestamp
  const birthUtcMs =
    Date.UTC(year, month - 1, day, hour, minute, 0) - tzOffsetMinutes * 60000;
  const birthDateUtc = new Date(birthUtcMs);
  const time = Astronomy.MakeTime(birthDateUtc);

  const ayanamsa = getAyanamsaForSystem(time, panchangamType);

  // Compute exact Sunrise & Sunset for the birth date at observer's location
  const observer = new Astronomy.Observer(lat, lon, 0);
  const localMidnightUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0) - tzOffsetMinutes * 60000;
  const searchStart = Astronomy.MakeTime(new Date(localMidnightUtcMs));
  const sunriseAstro = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, searchStart, 1.5);
  const sunsetAstro = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, searchStart, 1.5);
  const nextSunriseAstro = Astronomy.SearchRiseSet(
    Astronomy.Body.Sun,
    observer,
    +1,
    Astronomy.MakeTime(new Date(localMidnightUtcMs + 86400000)),
    1.5
  );
  const prevSunsetAstro = Astronomy.SearchRiseSet(
    Astronomy.Body.Sun,
    observer,
    -1,
    Astronomy.MakeTime(new Date(localMidnightUtcMs - 86400000)),
    1.5
  );

  const sunriseStr = formatLocalClock12h(sunriseAstro?.date ?? null, tzOffsetMinutes, '06:00:00 am');
  const sunsetStr = formatLocalClock12h(sunsetAstro?.date ?? null, tzOffsetMinutes, '06:00:00 pm');

  // Exact Sidereal Longitudes (SE_SIDM_LAHIRI) for all 9 Grahas + Lagnam
  const sunTrop = getTropicalPlanetLongitude(Astronomy.Body.Sun, time);
  const moonTrop = getTropicalPlanetLongitude(Astronomy.Body.Moon, time);
  const marsTrop = getTropicalPlanetLongitude(Astronomy.Body.Mars, time);
  const mercTrop = getTropicalPlanetLongitude(Astronomy.Body.Mercury, time);
  const jupTrop = getTropicalPlanetLongitude(Astronomy.Body.Jupiter, time);
  const venTrop = getTropicalPlanetLongitude(Astronomy.Body.Venus, time);
  const satTrop = getTropicalPlanetLongitude(Astronomy.Body.Saturn, time);
  const rahuTrop = getRahuTropicalLongitude(time);
  const ketuTrop = norm360(rahuTrop + 180);
  const ascTrop = getTropicalAscendant(time, lat, lon);

  const sunSid = norm360(sunTrop - ayanamsa);
  const moonSid = norm360(moonTrop - ayanamsa);
  const marsSid = norm360(marsTrop - ayanamsa);
  const mercSid = norm360(mercTrop - ayanamsa);
  const jupSid = norm360(jupTrop - ayanamsa);
  const venSid = norm360(venTrop - ayanamsa);
  const satSid = norm360(satTrop - ayanamsa);
  const rahuSid = norm360(rahuTrop - ayanamsa);
  const ketuSid = norm360(ketuTrop - ayanamsa);
  const lagnamSid = norm360(ascTrop - ayanamsa);

  // Compute Maandi / Gulika (மாந்தி) sidereal longitude using Saturn's 1/8th part of day/night
  const sunriseMs = sunriseAstro?.date.getTime() ?? localMidnightUtcMs + 6 * 3600000;
  const sunsetMs = sunsetAstro?.date.getTime() ?? localMidnightUtcMs + 18 * 3600000;
  const prevSunsetMs = prevSunsetAstro?.date.getTime() ?? sunsetMs - 86400000;
  const nextSunriseMs = nextSunriseAstro?.date.getTime() ?? sunriseMs + 86400000;

  // Traditional Vedic weekday starts at sunrise
  const isBeforeSunrise = birthUtcMs < sunriseMs;
  const vedicDateMs = isBeforeSunrise
    ? Date.UTC(year, month - 1, day) - 86400000
    : Date.UTC(year, month - 1, day);
  const vedicWeekday = new Date(vedicDateMs).getUTCDay(); // 0=Sun..6=Sat

  // Day Maandi parts (0-indexed 8ths from sunrise): Sun=6, Mon=5, Tue=4, Wed=3, Thu=2, Fri=1, Sat=0
  const DAY_MAANDI_PART = [6, 5, 4, 3, 2, 1, 0];
  // Night Maandi parts (0-indexed 8ths from sunset): Sun=2, Mon=1, Tue=0, Wed=6, Thu=5, Fri=4, Sat=3
  const NIGHT_MAANDI_PART = [2, 1, 0, 6, 5, 4, 3];

  let maandiUtcMs: number;
  if (birthUtcMs >= sunriseMs && birthUtcMs < sunsetMs) {
    const dayDur = sunsetMs - sunriseMs;
    maandiUtcMs = sunriseMs + ((DAY_MAANDI_PART[vedicWeekday] + 0.5) / 8) * dayDur;
  } else if (birthUtcMs < sunriseMs) {
    const nightDur = sunriseMs - prevSunsetMs;
    maandiUtcMs = prevSunsetMs + ((NIGHT_MAANDI_PART[vedicWeekday] + 0.5) / 8) * nightDur;
  } else {
    const nightDur = nextSunriseMs - sunsetMs;
    maandiUtcMs = sunsetMs + ((NIGHT_MAANDI_PART[vedicWeekday] + 0.5) / 8) * nightDur;
  }
  const maandiTime = Astronomy.MakeTime(new Date(maandiUtcMs));
  const maandiSid = norm360(
    getTropicalAscendant(maandiTime, lat, lon) - getAyanamsaForSystem(maandiTime, panchangamType)
  );

  // Helper: Rasi index (0..11 from Mesham) & Navamsam D9 Rasi index (0..11 from Mesham)
  const rasiOf = (sidDeg: number) => Math.floor(norm360(sidDeg) / 30) % 12;
  const navamsaOf = (sidDeg: number) => Math.floor(norm360(sidDeg) / (30 / 9)) % 12;

  const lagnamRasiIdx = rasiOf(lagnamSid);
  const lagnamNavIdx = navamsaOf(lagnamSid);
  const moonRasiIdx = rasiOf(moonSid);

  // Build Rasi D1 & Navamsam D9 South Indian Charts
  const planetEntries = [
    { ta: 'சூரி', en: 'Sun', sid: sunSid },
    { ta: 'சந்', en: 'Mon', sid: moonSid },
    { ta: 'செவ்', en: 'Mar', sid: marsSid },
    { ta: 'புத', en: 'Mer', sid: mercSid },
    { ta: 'குரு', en: 'Jup', sid: jupSid },
    { ta: 'சுக்', en: 'Ven', sid: venSid },
    { ta: 'சனி', en: 'Sat', sid: satSid },
    { ta: 'ராகு', en: 'Rah', sid: rahuSid },
    { ta: 'கேது', en: 'Ket', sid: ketuSid },
    { ta: 'மா', en: 'Maa', sid: maandiSid },
  ];

  const makeEmptyChart = (): Map<SouthIndianHouseKey, HousePlacement> => {
    const map = new Map<SouthIndianHouseKey, HousePlacement>();
    for (const k of SOUTH_INDIAN_HOUSE_KEYS) {
      map.set(k, { houseKey: k, planetsTa: [], planetsEn: [], isLagnam: false });
    }
    return map;
  };

  const rasiMap = makeEmptyChart();
  const navMap = makeEmptyChart();

  rasiMap.get(RASI_KEYS_FROM_MESHAM[lagnamRasiIdx])!.isLagnam = true;
  navMap.get(RASI_KEYS_FROM_MESHAM[lagnamNavIdx])!.isLagnam = true;

  for (const p of planetEntries) {
    const rKey = RASI_KEYS_FROM_MESHAM[rasiOf(p.sid)];
    rasiMap.get(rKey)!.planetsTa.push(p.ta);
    rasiMap.get(rKey)!.planetsEn.push(p.en);

    const nKey = RASI_KEYS_FROM_MESHAM[navamsaOf(p.sid)];
    navMap.get(nKey)!.planetsTa.push(p.ta);
    navMap.get(nKey)!.planetsEn.push(p.en);
  }

  const rasiChart = SOUTH_INDIAN_HOUSE_KEYS.map((k) => rasiMap.get(k)!);
  const navamsamChart = SOUTH_INDIAN_HOUSE_KEYS.map((k) => navMap.get(k)!);

  // Bhava house positions (1..12 counted clockwise from Lagnam) for the 9 Grahas
  const nineGrahas = planetEntries.slice(0, 9);
  const bhavaChangeTa = nineGrahas
    .map((p) => `${p.ta}-${((rasiOf(p.sid) - lagnamRasiIdx + 12) % 12) + 1}`)
    .join(',');
  const bhavaChangeEn = nineGrahas
    .map((p) => `${p.en}-${((rasiOf(p.sid) - lagnamRasiIdx + 12) % 12) + 1}`)
    .join(',');

  // Nakshatram & Padam (1..4)
  const nakSpan = 360 / 27; // 13.333333...
  const nakIdx = Math.floor(moonSid / nakSpan) % 27;
  const degIntoNak = moonSid - nakIdx * nakSpan;
  const padam = Math.min(4, Math.floor(degIntoNak / (nakSpan / 4)) + 1);

  // Exact Vimshottari Mahadasa Balance at Birth (standard Savana 12-month / 30-day convention)
  const dasaLord = VIMSHOTTARI_LORDS[nakIdx % 9];
  const remainingFraction = Math.max(0, 1 - degIntoNak / nakSpan);
  const exactRemYears = remainingFraction * dasaLord.years;
  const balYears = Math.floor(exactRemYears);
  const remMonthsFloat = (exactRemYears - balYears) * 12;
  const balMonths = Math.floor(remMonthsFloat);
  const balDays = Math.floor((remMonthsFloat - balMonths) * 30);

  const dasaBalanceTa = `${dasaLord.ta} மகாதிசை இருப்பு ${balYears} வருடம் ${balMonths} மாதம் ${balDays} நாள்`;
  const dasaBalanceEn = `${dasaLord.en} Mahadasa Balance: ${balYears} Years ${balMonths} Months ${balDays} Days`;

  // Exact Tamil Solar Date for the civil birth date
  const { tmIdx, tamilDay, tamilYearIdx } = computeTamilSolarDateWithAstronomy(
    year,
    month,
    day,
    tzOffsetMinutes,
    panchangamType
  );
  const tamilDateTa = `${TAMIL_YEARS_TA[tamilYearIdx]} - ${TAMIL_MONTHS_TA[tmIdx]} ${tamilDay}`;
  const tamilDateEn = `${TAMIL_YEARS_EN[tamilYearIdx]} - ${TAMIL_MONTHS_EN[tmIdx]} ${tamilDay}`;

  // Exact Paksham, Thithi & Karanam
  const elongation = norm360(moonTrop - sunTrop);
  const thithiIdx = Math.floor(elongation / 12); // 0..29
  const isShukla = thithiIdx < 15;
  const pakshamTa = isShukla ? 'சுக்ல பக்ஷம்' : 'க்ருஷ்ண பக்ஷம்';
  const pakshamEn = isShukla ? 'Shukla Paksham' : 'Krishna Paksham';

  const thithiPos = thithiIdx % 15;
  const thithiTa =
    thithiIdx === 14 ? 'பௌர்ணமி' : thithiIdx === 29 ? 'அமாவாசை' : THITHI_15_TA[thithiPos];
  const thithiEn =
    thithiIdx === 14 ? 'Pournami' : thithiIdx === 29 ? 'Amavasai' : THITHI_15_EN[thithiPos];

  // Exact Karanam (60 half-thithis of 6 deg each)
  const halfThithiIdx = Math.floor(elongation / 6); // 0..59
  let karanamTa = '';
  let karanamEn = '';
  if (halfThithiIdx === 0) {
    karanamTa = 'கிம்ஸ்துக்னம்';
    karanamEn = 'Kimstughna';
  } else if (halfThithiIdx === 57) {
    karanamTa = 'சகுனி';
    karanamEn = 'Shakuni';
  } else if (halfThithiIdx === 58) {
    karanamTa = 'சதுஷ்பாதம்';
    karanamEn = 'Chatushpada';
  } else if (halfThithiIdx === 59) {
    karanamTa = 'நாகவம்';
    karanamEn = 'Naga';
  } else {
    const movIdx = (halfThithiIdx - 1) % 7;
    karanamTa = KARANAM_MOVABLE_TA[movIdx];
    karanamEn = KARANAM_MOVABLE_EN[movIdx];
  }

  // Exact Nithya Yogam (27 yogas from SunSid + MoonSid)
  const yogaSum = norm360(sunSid + moonSid);
  const yogaIdx = Math.floor(yogaSum / nakSpan) % 27;
  const yogamTa = NITHYA_YOGAM_TA[yogaIdx];
  const yogamEn = NITHYA_YOGAM_EN[yogaIdx];

  // Exact Yogi & Avayogi (SunSid + MoonSid + 93°20')
  const yogiLon = norm360(sunSid + moonSid + 93 + 20 / 60);
  const yogiNakIdx = Math.floor(yogiLon / nakSpan) % 27;
  const yogiLord = VIMSHOTTARI_LORDS[yogiNakIdx % 9];
  const avayogiNakIdx = (yogiNakIdx + 14) % 27;
  const avayogiLord = VIMSHOTTARI_LORDS[avayogiNakIdx % 9];

  // Thithi Soonyam
  const soonyam = THITHI_SOONYAM_BY_POS[thithiPos] ?? { ta: 'இல்லை', en: 'None' };

  // Traditional compatible Tamil Nakshatrams (filtering out same Rajju & Janma/3/5/7 Tara)
  const compatibleTa: string[] = [];
  const compatibleEn: string[] = [];
  const goodTaraOffsets = new Set([1, 3, 5, 7, 8]); // 2nd(Sampat), 4th(Kshema), 6th(Sadhaka), 8th(Mitra), 9th(Parama Mitra) in 0-based count
  for (let i = 0; i < 27; i++) {
    if (i === nakIdx) continue;
    const dist = (i - nakIdx + 27) % 27;
    const tara = dist % 9;
    if (goodTaraOffsets.has(tara) && STAR_RAJJU[i] !== STAR_RAJJU[nakIdx]) {
      compatibleTa.push(NAKSHATRAM_TA[i]);
      compatibleEn.push(NAKSHATRAM_EN[i]);
    }
  }

  return {
    panchangamType,
    panchangamLabelTa:
      panchangamType === 'vakya' ? 'வாக்கிய பஞ்சாங்கம்' : 'திருக்கணித பஞ்சாங்கம்',
    panchangamLabelEn:
      panchangamType === 'vakya' ? 'Vakya Panchangam' : 'Thirukanitha Panchangam',
    lagnamTa: RASI_TA[lagnamRasiIdx],
    lagnamEn: RASI_EN[lagnamRasiIdx],
    rasiNakshatramTa: `${RASI_TA[moonRasiIdx]}-${NAKSHATRAM_TA[nakIdx]}-${padam}`,
    rasiNakshatramEn: `${RASI_EN[moonRasiIdx]} - ${NAKSHATRAM_EN[nakIdx]}-${padam}`,
    tamilDateTa,
    tamilDateEn,
    pakshamTa,
    pakshamEn,
    thithiTa,
    thithiEn,
    yogamTa,
    yogamEn,
    karanamTa,
    karanamEn,
    thithiSoonyamTa: soonyam.ta,
    thithiSoonyamEn: soonyam.en,
    sunrise: sunriseStr,
    sunset: sunsetStr,
    yogiNakshatramTa: NAKSHATRAM_TA[yogiNakIdx],
    yogiNakshatramEn: NAKSHATRAM_EN[yogiNakIdx],
    yogiTa: yogiLord.ta,
    yogiEn: yogiLord.en,
    avayogiNakshatramTa: NAKSHATRAM_TA[avayogiNakIdx],
    avayogiNakshatramEn: NAKSHATRAM_EN[avayogiNakIdx],
    avayogiTa: avayogiLord.ta,
    avayogiEn: avayogiLord.en,
    matchingNakshatramsTa: compatibleTa.join(', '),
    matchingNakshatramsEn: compatibleEn.join(', '),
    rasiChart,
    navamsamChart,
    dasaBalanceTa,
    dasaBalanceEn,
    bhavaChangeTa,
    bhavaChangeEn,
  };
}
