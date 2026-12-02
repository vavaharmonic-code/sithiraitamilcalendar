export type ManaiyadiStatus = 'good' | 'avoid';

export interface ManaiyadiEntry {
  feet: number;
  status: ManaiyadiStatus;
  titleTa: string;
  titleEn: string;
  detailTa: string;
  detailEn: string;
}

export interface RoomSizeRecommendation {
  id: string;
  roomTa: string;
  roomEn: string;
  auspiciousFeetTa: string;
  auspiciousFeetEn: string;
  sampleLabelTa: string;
  sampleLabelEn: string;
  sampleLength: number;
  sampleWidth: number;
  noteTa?: string;
  noteEn?: string;
}

export interface ManaiyadiEvaluation {
  inputFeet: number;
  effectiveFeet: number;
  usedCycle: boolean;
  entry: ManaiyadiEntry;
  nearestGoodFeet: number[];
}

/**
 * Traditional Tamil Manaiyadi Sasthiram (மனையடி சாஸ்திரம்) lookup table for 1 to 100 feet.
 * 100% offline, deterministic, classical Tamil Vastu reference.
 */
export const MANAIYADI_TABLE: ManaiyadiEntry[] = [
  { feet: 1, status: 'avoid', titleTa: 'வீண் விரயம்', titleEn: 'Wasteful Expenses', detailTa: 'பொருள் விரயம் மற்றும் குடும்ப முன்னேற்றத்தில் தடை ஏற்படும்.', detailEn: 'Leads to unnecessary expenses and financial drain.' },
  { feet: 2, status: 'avoid', titleTa: 'வறுமை', titleEn: 'Financial Hardship', detailTa: 'பொருளாதார நெருக்கடி மற்றும் தரித்திரம் உண்டாகும்.', detailEn: 'Causes poverty and persistent money shortage.' },
  { feet: 3, status: 'avoid', titleTa: 'கலகம்', titleEn: 'Discord & Conflicts', detailTa: 'குடும்பத்தில் சண்டை சச்சரவு, மன அமைதியின்மை ஏற்படும்.', detailEn: 'Brings frequent disputes and lack of peace at home.' },
  { feet: 4, status: 'avoid', titleTa: 'நோய்', titleEn: 'Health Issues', detailTa: 'உடல் நலக் குறைவு மற்றும் மருத்துவச் செலவுகள் அதிகரிக்கும்.', detailEn: 'Associated with recurring ailments and health concerns.' },
  { feet: 5, status: 'avoid', titleTa: 'அக்னி பயம்', titleEn: 'Fire & Loss Risk', detailTa: 'நெருப்பு மற்றும் திருட்டு பயம்; தவிர்ப்பது நல்லது.', detailEn: 'Risk of fire hazards or sudden loss; best avoided.' },
  { feet: 6, status: 'good', titleTa: 'தனலாபம்', titleEn: 'Wealth & Prosperity', detailTa: 'செல்வ வளம், புத்திர பாக்கியம் மற்றும் மன நிம்மதி கிடைக்கும்.', detailEn: 'Brings financial gain, family growth, and peace of mind.' },
  { feet: 7, status: 'avoid', titleTa: 'தரித்திரம்', titleEn: 'Poverty & Setbacks', detailTa: 'பொருள் நஷ்டம் மற்றும் குடும்ப முன்னேற்றத் தடை ஏற்படும்.', detailEn: 'Brings financial setbacks and stagnant progress.' },
  { feet: 8, status: 'good', titleTa: 'ஐஸ்வர்யம்', titleEn: 'Abundant Fortune', detailTa: 'சகல செல்வம், சுபிக்ஷம் மற்றும் நிறைந்த மகிழ்ச்சி உண்டாகும்.', detailEn: 'Bestows abundant fortune, harmony, and auspiciousness.' },
  { feet: 9, status: 'avoid', titleTa: 'சோகம் & விரயம்', titleEn: 'Sorrow & Drain', detailTa: 'வீண் கவலை, பொருள் விரயம் மற்றும் மன அழுத்தம் தரும்.', detailEn: 'Causes emotional distress and unnecessary expenditure.' },
  { feet: 10, status: 'good', titleTa: 'செல்வச் செழிப்பு', titleEn: 'Flourishing Wealth', detailTa: 'நிறைந்த பண வரவு, குடும்ப ஒற்றுமை மற்றும் வளர்ச்சி உண்டாகும்.', detailEn: 'Ensures steady income, prosperity, and family unity.' },
  { feet: 11, status: 'good', titleTa: 'யோகம்', titleEn: 'Good Fortune & Luck', detailTa: 'சகல பாக்கியம், புகழ் மற்றும் மகிழ்ச்சியான வாழ்வு கிடைக்கும்.', detailEn: 'Brings auspicious luck, recognition, and joyful living.' },
  { feet: 12, status: 'avoid', titleTa: 'பொருள் நஷ்டம்', titleEn: 'Material Loss', detailTa: 'கடன் சுமை மற்றும் வருமான இழப்பு ஏற்பட வாய்ப்புண்டு.', detailEn: 'May cause debt burden and loss of savings.' },
  { feet: 13, status: 'avoid', titleTa: 'துன்பம்', titleEn: 'Distress & Unrest', detailTa: 'வீண் அலைச்சல் மற்றும் குடும்பத்தில் நிம்மதிக் குறைவு ஏற்படும்.', detailEn: 'Leads to restlessness and recurring worries.' },
  { feet: 14, status: 'avoid', titleTa: 'குடும்பக் கவலை', titleEn: 'Domestic Worry', detailTa: 'பொருளாதாரத் தடையும் மன உளைச்சலும் உண்டாகும்.', detailEn: 'Causes domestic stress and financial obstacles.' },
  { feet: 15, status: 'avoid', titleTa: 'நோய் பயம்', titleEn: 'Health Concerns', detailTa: 'உடல் நலப் பாதிப்பு மற்றும் வீண் செலவுகள் ஏற்படும்.', detailEn: 'Indicates health vulnerability and avoidable strain.' },
  { feet: 16, status: 'good', titleTa: 'சகல சம்பத்து', titleEn: 'All-Round Prosperity', detailTa: 'நீண்ட ஆயுள், செல்வ வளம் மற்றும் சகல சுகமும் நிலைத்திருக்கும்.', detailEn: 'Highly auspicious; grants longevity, wealth, and comfort.' },
  { feet: 17, status: 'good', titleTa: 'அரச யோகம்', titleEn: 'Royal Status & Honor', detailTa: 'உயர் பதவி, சமூக செல்வாக்கு மற்றும் மகிழ்ச்சி கிடைக்கும்.', detailEn: 'Brings authority, high status, and lasting respect.' },
  { feet: 18, status: 'avoid', titleTa: 'பண விரயம்', titleEn: 'Wealth Drain', detailTa: 'சேமிப்பு கரையும்; வீட்டு வளர்ச்சியில் தடை ஏற்படும்.', detailEn: 'Drains savings and slows household growth.' },
  { feet: 19, status: 'avoid', titleTa: 'குடும்பப் பிரிவு', titleEn: 'Disharmony', detailTa: 'மன அமைதியின்மை மற்றும் குடும்ப ஒற்றுமை குறைவு ஏற்படும்.', detailEn: 'May cause misunderstandings and distance in the family.' },
  { feet: 20, status: 'good', titleTa: 'சுபம்', titleEn: 'Auspicious & Joyful', detailTa: 'நிறைந்த மகிழ்ச்சி, சுப நிகழ்ச்சிகள் மற்றும் வளமான வாழ்க்கை அமையும்.', detailEn: 'Brings auspicious events, joy, and steady wellbeing.' },
  { feet: 21, status: 'good', titleTa: 'பூரண செல்வம்', titleEn: 'Complete Prosperity', detailTa: 'சகல ஐஸ்வர்யம், குடும்ப அபிவிருத்தி மற்றும் மன நிறைவு கிடைக்கும்.', detailEn: 'Grants complete abundance, growth, and contentment.' },
  { feet: 22, status: 'avoid', titleTa: 'பகைவர் பயம்', titleEn: 'Enmity & Friction', detailTa: 'எதிரிகள் தொல்லை மற்றும் வீண் சண்டை சச்சரவு ஏற்படும்.', detailEn: 'Creates friction with others and unnecessary rivalry.' },
  { feet: 23, status: 'avoid', titleTa: 'தீராத கவலை', titleEn: 'Persistent Worry', detailTa: 'பணத் தட்டுப்பாடு மற்றும் மன சஞ்சலம் உண்டாகும்.', detailEn: 'Leads to cash-flow tightness and lingering anxiety.' },
  { feet: 24, status: 'avoid', titleTa: 'நோய் & தடை', titleEn: 'Health & Delays', detailTa: 'உடல் நலக் குறைவு மற்றும் காரியத் தடைகள் ஏற்படும்.', detailEn: 'Associated with health strain and delays in work.' },
  { feet: 25, status: 'avoid', titleTa: 'குடும்பத் துன்பம்', titleEn: 'Family Strain', detailTa: 'குடும்ப ஒற்றுமை குறைவு மற்றும் மன அமைதி பாதிக்கும்.', detailEn: 'Can weaken domestic peace and harmony.' },
  { feet: 26, status: 'good', titleTa: 'பொன், பொருள் சேர்க்கை', titleEn: 'Gold & Asset Growth', detailTa: 'சுபிக்ஷம், பொன் பொருள் சேர்க்கை மற்றும் மகிழ்ச்சி பெருகும்.', detailEn: 'Favorable for accumulating gold, assets, and comfort.' },
  { feet: 27, status: 'good', titleTa: 'தன விருத்தி', titleEn: 'Financial Growth', detailTa: 'தொழில் வளர்ச்சி, வருமான உயர்வு மற்றும் குடும்பப் பெருமை உண்டாகும்.', detailEn: 'Supports business expansion, steady income, and esteem.' },
  { feet: 28, status: 'good', titleTa: 'தர்மம் & செல்வ வளம்', titleEn: 'Virtue & Wealth', detailTa: 'புண்ணிய காரியங்கள், செல்வ வளம் மற்றும் நற்பெயர் கிடைக்கும்.', detailEn: 'Encourages righteous living, goodwill, and prosperity.' },
  { feet: 29, status: 'good', titleTa: 'சகல பாக்கியம்', titleEn: 'All Blessings', detailTa: 'புத்திர வளம், மன நிறைவு மற்றும் நீடித்த மகிழ்ச்சி உண்டாகும்.', detailEn: 'Bestows family blessings, fulfillment, and peace.' },
  { feet: 30, status: 'good', titleTa: 'லக்ஷ்மி கடாட்சம்', titleEn: 'Grace of Lakshmi', detailTa: 'நிலையான செல்வம், உயர்ந்த வாழ்வு மற்றும் குறையாத வளம் அமையும்.', detailEn: 'Invokes lasting wealth, grace, and stability.' },
  { feet: 31, status: 'good', titleTa: 'பலவித நன்மை', titleEn: 'Manifold Benefits', detailTa: 'குடும்ப ஒற்றுமை, சுகம் மற்றும் எல்லா வகையிலும் முன்னேற்றம் தரும்.', detailEn: 'Delivers multi-faceted progress and family harmony.' },
  { feet: 32, status: 'good', titleTa: 'வியாபார விருத்தி', titleEn: 'Trade & Business Success', detailTa: 'தொழில் லாபம், வியாபார வளர்ச்சி மற்றும் செல்வம் பெருகும்.', detailEn: 'Excellent for trade profits and commercial prosperity.' },
  { feet: 33, status: 'good', titleTa: 'சகல சுபம்', titleEn: 'Complete Auspiciousness', detailTa: 'செல்வம், புகழ், ஆரோக்கியம் மற்றும் மங்கள வாழ்வு அமையும்.', detailEn: 'Brings wealth, fame, good health, and auspiciousness.' },
  { feet: 34, status: 'avoid', titleTa: 'இடம் மாறும் சூழல்', titleEn: 'Instability & Relocation', detailTa: 'நிலையற்ற தன்மை மற்றும் அடிக்கடி இடம் மாறும் சூழல் ஏற்படும்.', detailEn: 'Creates instability and frequent changes of residence.' },
  { feet: 35, status: 'good', titleTa: 'செல்வ விருத்தி', titleEn: 'Growing Prosperity', detailTa: 'தொடர் வருமானமும் நிம்மதியான குடும்ப வாழ்க்கையும் அமையும்.', detailEn: 'Ensures growing wealth and a peaceful home life.' },
  { feet: 36, status: 'good', titleTa: 'அரச போகம்', titleEn: 'High Status & Comfort', detailTa: 'உயர்ந்த அந்தஸ்து, வளமான வாழ்வு மற்றும் சமூக மரியாதை கிடைக்கும்.', detailEn: 'Grants elevated status, luxury, and social respect.' },
  { feet: 37, status: 'good', titleTa: 'புத்திர விருத்தி', titleEn: 'Lineage & Family Growth', detailTa: 'வம்ச வளர்ச்சி, குழந்தைகள் முன்னேற்றம் மற்றும் செல்வம் உண்டாகும்.', detailEn: 'Favorable for children’s success and family lineage.' },
  { feet: 38, status: 'avoid', titleTa: 'மன சஞ்சலம்', titleEn: 'Mental Restlessness', detailTa: 'தேவையற்ற அச்சம் மற்றும் காரியத் தடைகள் ஏற்படும்.', detailEn: 'Produces restlessness, worry, and minor setbacks.' },
  { feet: 39, status: 'good', titleTa: 'சுபிக்ஷம்', titleEn: 'Peace & Abundance', detailTa: 'நிறைந்த வாழ்வு, ஆரோக்கியம் மற்றும் மன நிம்மதி நிலைக்கும்.', detailEn: 'Sustains peace, good health, and everyday abundance.' },
  { feet: 40, status: 'avoid', titleTa: 'விரயம் & தடை', titleEn: 'Expenses & Hurdles', detailTa: 'எடுத்த காரியத்தில் தாமதமும் வீண் செலவும் ஏற்படும்.', detailEn: 'Causes delays in undertakings and extra expenses.' },
  { feet: 41, status: 'good', titleTa: 'செல்வப் பெருக்கம்', titleEn: 'Multiplying Wealth', detailTa: 'சகல ஐஸ்வர்யம் மற்றும் சொத்து சேர்க்கை உண்டாகும்.', detailEn: 'Encourages multiplying wealth and asset accumulation.' },
  { feet: 42, status: 'good', titleTa: 'தன தானிய விருத்தி', titleEn: 'Abundant Resources', detailTa: 'உணவு, செல்வம் குறையாமல் குடும்பம் செழிக்கும்.', detailEn: 'Ensures plentiful resources, food, and prosperity.' },
  { feet: 43, status: 'avoid', titleTa: 'குடும்பக் கலகம்', titleEn: 'Household Friction', detailTa: 'குடும்பத்தில் கருத்து வேறுபாடும் நிம்மதிக் குறைவும் ஏற்படும்.', detailEn: 'May lead to domestic disagreements and unrest.' },
  { feet: 44, status: 'avoid', titleTa: 'உடல் நலக் குறைவு', titleEn: 'Health Vulnerability', detailTa: 'ஆரோக்கியப் பாதிப்பு மற்றும் வீண் கவலை ஏற்படும்.', detailEn: 'Associated with physical fatigue and health issues.' },
  { feet: 45, status: 'good', titleTa: 'புத்திர பாக்கியம்', titleEn: 'Joy & Progeny', detailTa: 'குடும்ப அபிவிருத்தி மற்றும் சுகபோக வாழ்வு அமையும்.', detailEn: 'Brings joyful family life and children’s prosperity.' },
  { feet: 46, status: 'avoid', titleTa: 'வறுமை & விரயம்', titleEn: 'Financial Loss', detailTa: 'பொருள் விரயம் மற்றும் வருமானக் குறைவு ஏற்படும்.', detailEn: 'Causes financial strain and declining reserves.' },
  { feet: 47, status: 'avoid', titleTa: 'தரித்திரம்', titleEn: 'Hardship & Strain', detailTa: 'வீண் அலைச்சலும் பொருளாதாரச் சிரமமும் உண்டாகும்.', detailEn: 'Leads to tiresome effort with limited reward.' },
  { feet: 48, status: 'avoid', titleTa: 'அக்னி பயம்', titleEn: 'Fire & Financial Risk', detailTa: 'நெருப்பு பயம் மற்றும் எதிர்பாராத பண நஷ்டம் ஏற்படும்.', detailEn: 'Risk of fire hazard or sudden financial loss.' },
  { feet: 49, status: 'avoid', titleTa: 'பொருள் இழப்பு', titleEn: 'Loss & Slowdown', detailTa: 'தொழில் மந்தம் மற்றும் பொருள் இழப்பு உண்டாகும்.', detailEn: 'Brings sluggish progress and loss of valuables.' },
  { feet: 50, status: 'good', titleTa: 'சுப பலன்', titleEn: 'Auspicious Results', detailTa: 'உணவு, செல்வம் மற்றும் குடும்ப வளம் சிறப்பாக அமையும்.', detailEn: 'Delivers wholesome abundance and family wellbeing.' },
  { feet: 51, status: 'avoid', titleTa: 'பகை & கலகம்', titleEn: 'Rivalry & Conflict', detailTa: 'பகைவர் தொல்லையும் தேவையற்ற விவாதங்களும் ஏற்படும்.', detailEn: 'Attracts opposition and unnecessary disputes.' },
  { feet: 52, status: 'good', titleTa: 'தானிய & சொத்து விருத்தி', titleEn: 'Land & Asset Growth', detailTa: 'நிலம், வீடு சேர்க்கை மற்றும் குடும்ப வளர்ச்சி உண்டாகும்.', detailEn: 'Favorable for acquiring land, property, and abundance.' },
  { feet: 53, status: 'avoid', titleTa: 'குடும்பப் பிரச்சனை', titleEn: 'Family Trouble', detailTa: 'மன அமைதியின்மை மற்றும் குடும்பச் சிரமம் ஏற்படும்.', detailEn: 'Creates domestic stress and emotional restlessness.' },
  { feet: 54, status: 'good', titleTa: 'உயர்வு & வெற்றி', titleEn: 'Elevation & Success', detailTa: 'வியாபார லாபம், காரிய வெற்றி மற்றும் முன்னேற்றம் கிடைக்கும்.', detailEn: 'Brings business profit, achievement, and upward growth.' },
  { feet: 55, status: 'good', titleTa: 'உறவினர் ஆதரவு', titleEn: 'Support & Harmony', detailTa: 'உற்றார் உறவினர் ஆதரவும் சுகமான வாழ்க்கையும் அமையும்.', detailEn: 'Ensures strong family support and comfortable living.' },
  { feet: 56, status: 'good', titleTa: 'சந்ததி விருத்தி', titleEn: 'Generational Prosperity', detailTa: 'வம்ச வளர்ச்சி, செல்வச் செழிப்பு மற்றும் மகிழ்ச்சி நிலைக்கும்.', detailEn: 'Blesses future generations with wealth and harmony.' },
  { feet: 57, status: 'avoid', titleTa: 'குடும்பப் பிரிவு', titleEn: 'Separation & Worry', detailTa: 'மனக் கவலை மற்றும் ஒற்றுமை குறைவு ஏற்படும்.', detailEn: 'May create distance among family members.' },
  { feet: 58, status: 'avoid', titleTa: 'பகை & செலவு', titleEn: 'Opposition & Expense', detailTa: 'வீண் செலவு மற்றும் கலகம் உண்டாக வாய்ப்புண்டு.', detailEn: 'Leads to avoidable expenses and friction.' },
  { feet: 59, status: 'avoid', titleTa: 'பொருள் சேதம்', titleEn: 'Asset Loss', detailTa: 'வருமானத் தடை மற்றும் பொருள் சேதம் ஏற்படும்.', detailEn: 'Risk of income disruption or property loss.' },
  { feet: 60, status: 'good', titleTa: 'மிகுந்த செல்வம்', titleEn: 'Great Prosperity', detailTa: 'புகழ், நீண்ட ஆயுள் மற்றும் மிகுந்த செல்வ வளம் கிடைக்கும்.', detailEn: 'Bestows great prosperity, longevity, and renown.' },
  { feet: 61, status: 'avoid', titleTa: 'தொழில் தடை', titleEn: 'Career Obstacles', detailTa: 'பகைவர் பயம் மற்றும் தொழில் முன்னேற்றத் தடை ஏற்படும்.', detailEn: 'Introduces friction and obstacles in work.' },
  { feet: 62, status: 'avoid', titleTa: 'வறுமை & சிரமம்', titleEn: 'Financial Difficulty', detailTa: 'குடும்பத்தில் பண நெருக்கடி ஏற்படும்; தவிர்க்கவும்.', detailEn: 'Causes monetary tightness; better avoided.' },
  { feet: 63, status: 'good', titleTa: 'லக்ஷ்மி வாசம்', titleEn: 'Abode of Lakshmi', detailTa: 'குடும்ப மகிழ்ச்சி, நிறைந்த செல்வம் மற்றும் அமைதி கிடைக்கும்.', detailEn: 'Invites lasting grace, joy, and prosperity.' },
  { feet: 64, status: 'good', titleTa: 'சகல சம்பத்து', titleEn: 'Abundant Riches', detailTa: 'பொன், பொருள், ஆரோக்கியம் மற்றும் நீடித்த வளம் உண்டாகும்.', detailEn: 'Grants gold, health, and enduring abundance.' },
  { feet: 65, status: 'avoid', titleTa: 'மனக் கவலை', titleEn: 'Unrest & Anxiety', detailTa: 'குடும்பத்தில் அமைதியின்மை மற்றும் மன அழுத்தம் ஏற்படும்.', detailEn: 'Brings mental strain and lack of calm.' },
  { feet: 66, status: 'good', titleTa: 'சுபிக்ஷம் & வாகன யோகம்', titleEn: 'Comfort & Conveyance', detailTa: 'வாகன யோகம், வளர்ச்சி மற்றும் மங்கள வாழ்வு அமையும்.', detailEn: 'Favorable for vehicles, comfort, and steady growth.' },
  { feet: 67, status: 'avoid', titleTa: 'மன உளைச்சல்', titleEn: 'Apprehension', detailTa: 'தேவையற்ற அச்சமும் காரியத் தாமதமும் ஏற்படும்.', detailEn: 'Causes unnecessary anxiety and delays.' },
  { feet: 68, status: 'good', titleTa: 'தனலாபம் & மங்களம்', titleEn: 'Wealth & Auspiciousness', detailTa: 'புத்திர வளம், தனலாபம் மற்றும் சுப நிகழ்ச்சிகள் நடக்கும்.', detailEn: 'Brings financial gain, family growth, and celebrations.' },
  { feet: 69, status: 'avoid', titleTa: 'நோய் & அக்னி பயம்', titleEn: 'Health & Fire Caution', detailTa: 'ஆரோக்கியக் குறைவும் விபத்து பயமும் ஏற்படும்; தவிர்க்கவும்.', detailEn: 'Caution for health and fire safety; avoid this size.' },
  { feet: 70, status: 'good', titleTa: 'புகழ் & பெருமை', titleEn: 'Fame & Victory', detailTa: 'சகல காரிய வெற்றி, சமூகப் புகழ் மற்றும் வளம் கிடைக்கும்.', detailEn: 'Ensures success in endeavors and public respect.' },
  { feet: 71, status: 'avoid', titleTa: 'அலைச்சல் & விரயம்', titleEn: 'Exertion & Drain', detailTa: 'வீண் அலைச்சல் மற்றும் பொருள் விரயம் உண்டாகும்.', detailEn: 'Causes excessive effort with financial leakage.' },
  { feet: 72, status: 'good', titleTa: 'சகல ஐஸ்வர்யம்', titleEn: 'Supreme Prosperity', detailTa: 'நீடித்த செல்வம், ஆரோக்கியம் மற்றும் குடும்ப சுபிக்ஷம் அமையும்.', detailEn: 'Grants enduring wealth, vitality, and harmony.' },
  { feet: 73, status: 'avoid', titleTa: 'குடும்பத் தடை', titleEn: 'Domestic Hurdles', detailTa: 'மன அமைதிக் குறைவு மற்றும் சுப காரியத் தாமதம் ஏற்படும்.', detailEn: 'May delay auspicious family milestones.' },
  { feet: 74, status: 'good', titleTa: 'சொத்து விருத்தி', titleEn: 'Property Expansion', detailTa: 'நிலம், சொத்து விருத்தி மற்றும் சுப வாழ்வு உண்டாகும்.', detailEn: 'Favorable for expanding real estate and net worth.' },
  { feet: 75, status: 'avoid', titleTa: 'கடன் & நோய் பயம்', titleEn: 'Debt & Health Strain', detailTa: 'உடல் நலக் குறைவும் கடன் சுமையும் ஏற்பட வாய்ப்புண்டு.', detailEn: 'Associated with debt stress and health fatigue.' },
  { feet: 76, status: 'avoid', titleTa: 'வறுமை & விரயம்', titleEn: 'Financial Drain', detailTa: 'வீண் விரயமும் சேமிப்பு இழப்பும் உண்டாகும்.', detailEn: 'Leads to avoidable losses and weak savings.' },
  { feet: 77, status: 'good', titleTa: 'செல்வப் பெருக்கம்', titleEn: 'Rising Fortune', detailTa: 'சகல சுகம், தொழில் உயர்வு மற்றும் செல்வ வளம் கிடைக்கும்.', detailEn: 'Brings comfort, career rise, and growing fortune.' },
  { feet: 78, status: 'avoid', titleTa: 'கலகம்', titleEn: 'Disagreements', detailTa: 'குடும்பத்தில் கருத்து வேறுபாடும் மன வருத்தமும் ஏற்படும்.', detailEn: 'Creates frequent differences of opinion at home.' },
  { feet: 79, status: 'good', titleTa: 'தொழில் விருத்தி', titleEn: 'Enterprise Growth', detailTa: 'தனலாபம், வியாபார வளர்ச்சி மற்றும் நிலையான வருமானம் தரும்.', detailEn: 'Strengthens business profit and financial stability.' },
  { feet: 80, status: 'good', titleTa: 'லக்ஷ்மி கடாட்சம்', titleEn: 'Abundant Grace', detailTa: 'மிகுந்த செல்வம், அமைதி மற்றும் குடும்பப் பெருமை நிலைக்கும்.', detailEn: 'Bestows abundant wealth, calm, and family prestige.' },
  { feet: 81, status: 'avoid', titleTa: 'தொழில் நஷ்டம்', titleEn: 'Business Setback', detailTa: 'மன அழுத்தம் மற்றும் தொழில் நஷ்டம் ஏற்படும்.', detailEn: 'Causes stress and business underperformance.' },
  { feet: 82, status: 'avoid', titleTa: 'வீண் செலவு', titleEn: 'Avoidable Expenses', detailTa: 'நோய் பயம் மற்றும் எதிர்பாராத செலவுகள் அதிகரிக்கும்.', detailEn: 'Increases unexpected costs and health strain.' },
  { feet: 83, status: 'avoid', titleTa: 'குடும்பச் சிரமம்', titleEn: 'Household Hardship', detailTa: 'குடும்ப முன்னேற்றத்தில் தடை; தவிர்ப்பது நல்லது.', detailEn: 'Hinders household progress; best avoided.' },
  { feet: 84, status: 'good', titleTa: 'சகல பாக்கியம்', titleEn: 'All-Round Fortune', detailTa: 'செல்வம், புகழ் மற்றும் குடும்ப வளம் சிறப்பாக அமையும்.', detailEn: 'Brings wealth, reputation, and flourishing family life.' },
  { feet: 85, status: 'avoid', titleTa: 'பகைவர் தொல்லை', titleEn: 'Opposition & Unrest', detailTa: 'எதிரிகள் தொல்லை மற்றும் நிம்மதியின்மை உண்டாகும்.', detailEn: 'Creates rivalry and disturbs peace of mind.' },
  { feet: 86, status: 'avoid', titleTa: 'பண விரயம்', titleEn: 'Monetary Loss', detailTa: 'பொருள் விரயமும் உடல் சோர்வும் ஏற்படும்.', detailEn: 'Leads to financial outflow and low vitality.' },
  { feet: 87, status: 'good', titleTa: 'உயர்ந்த செல்வம்', titleEn: 'Elevated Prosperity', detailTa: 'வியாபார வெற்றி மற்றும் உயர்ந்த செல்வ நிலை அமையும்.', detailEn: 'Delivers commercial success and elevated wealth.' },
  { feet: 88, status: 'good', titleTa: 'பூரண யோகம்', titleEn: 'Full Auspicious Luck', detailTa: 'சகல ஐஸ்வர்யம், குடும்ப ஒற்றுமை மற்றும் மகிழ்ச்சி கிடைக்கும்.', detailEn: 'Brings complete luck, unity, and joyful prosperity.' },
  { feet: 89, status: 'avoid', titleTa: 'நிலையற்ற சூழல்', titleEn: 'Restless Change', detailTa: 'இடம் மாறும் சூழலும் மனக் கவலையும் ஏற்படும்.', detailEn: 'Causes unsettled circumstances and worry.' },
  { feet: 90, status: 'good', titleTa: 'சுபிக்ஷம் & ஆயுள்', titleEn: 'Longevity & Wealth', detailTa: 'நீண்ட ஆயுள், தன விருத்தி மற்றும் நிறைந்த அமைதி கிடைக்கும்.', detailEn: 'Grants long life, wealth growth, and deep peace.' },
  { feet: 91, status: 'good', titleTa: 'அரச யோகம்', titleEn: 'Leadership & Honor', detailTa: 'உயர்ந்த அந்தஸ்து, அதிகாரம் மற்றும் செல்வ வளம் அமையும்.', detailEn: 'Brings leadership stature, honor, and prosperity.' },
  { feet: 92, status: 'good', titleTa: 'சகல சம்பத்து', titleEn: 'Complete Abundance', detailTa: 'பொன், பொருள் சேர்க்கை மற்றும் குடும்ப செழிப்பு உண்டாகும்.', detailEn: 'Favorable for wealth, valuables, and family flourishing.' },
  { feet: 93, status: 'avoid', titleTa: 'வருமானத் தடை', titleEn: 'Income Obstacles', detailTa: 'குடும்பக் கவலை மற்றும் வருமானத் தடைகள் ஏற்படும்.', detailEn: 'Introduces income delays and domestic worry.' },
  { feet: 94, status: 'good', titleTa: 'தனலாபம் & முன்னேற்றம்', titleEn: 'Gain & Progress', detailTa: 'குடும்ப மகிழ்ச்சி, தனலாபம் மற்றும் தொடர் முன்னேற்றம் அமையும்.', detailEn: 'Ensures steady gains, joy, and continuous progress.' },
  { feet: 95, status: 'avoid', titleTa: 'வறுமை', titleEn: 'Financial Strain', detailTa: 'வீண் விரயம் மற்றும் பொருளாதாரச் சிரமம் உண்டாகும்.', detailEn: 'Causes wasteful expenses and monetary strain.' },
  { feet: 96, status: 'good', titleTa: 'குறையாத செல்வம்', titleEn: 'Unending Wealth', detailTa: 'சகல சுகம் மற்றும் குறையாத செல்வ வளம் நிலைக்கும்.', detailEn: 'Sustains unending prosperity and family comfort.' },
  { feet: 97, status: 'avoid', titleTa: 'நோய் பயம்', titleEn: 'Health Caution', detailTa: 'ஆரோக்கியக் குறைவும் நிம்மதிக் குறைவும் ஏற்படும்.', detailEn: 'Indicates health concerns and restlessness.' },
  { feet: 98, status: 'avoid', titleTa: 'பொருள் நஷ்டம்', titleEn: 'Loss & Discord', detailTa: 'பொருள் நஷ்டம் மற்றும் குடும்பக் கலகம் ஏற்படும்.', detailEn: 'May bring financial loss and household discord.' },
  { feet: 99, status: 'good', titleTa: 'சகல மங்களம்', titleEn: 'Complete Auspiciousness', detailTa: 'லக்ஷ்மி கடாட்சம், புகழ் மற்றும் சகல மங்களமும் உண்டாகும்.', detailEn: 'Bestows auspiciousness, fame, and divine grace.' },
  { feet: 100, status: 'good', titleTa: 'பூரண சுபம் · ராஜயோகம்', titleEn: 'Supreme Auspiciousness', detailTa: 'ராஜயோகம், சகல ஐஸ்வர்யம் மற்றும் வம்ச விருத்தி நிலைத்திருக்கும்.', detailEn: 'Supreme fortune, royal prosperity, and generational growth.' },
];

export const ROOM_RECOMMENDATIONS: RoomSizeRecommendation[] = [
  {
    id: 'main-door',
    roomTa: 'தலைவாசல் / நிலைப்படி',
    roomEn: 'Main Door (Height & Width)',
    auspiciousFeetTa: 'உயரம்: 6½ – 7 அடி · அகலம்: 3¼ – 3½ அடி',
    auspiciousFeetEn: 'Height: 6.5 – 7 ft · Width: 3.25 – 3.5 ft',
    sampleLabelTa: 'உயரம் அகலத்தை விட இருமடங்கு சிறந்தது',
    sampleLabelEn: 'Height ≈ 2× Width is traditional',
    sampleLength: 7,
    sampleWidth: 3,
    noteTa: 'நிலைப்படிக்கு ஒற்றை/இரட்டை விகிதம் (உயரம் 7 அடி × அகலம் 3.5 அடி) மரபு',
    noteEn: 'Traditional frame proportion (e.g., 7 ft × 3.5 ft)',
  },
  {
    id: 'hall',
    roomTa: 'வரவேற்பறை (ஹால்)',
    roomEn: 'Hall / Living Room',
    auspiciousFeetTa: '10, 11, 16, 17, 20, 21 அடி',
    auspiciousFeetEn: '10, 11, 16, 17, 20, 21 ft',
    sampleLabelTa: '16 × 10 அடி',
    sampleLabelEn: '16 × 10 ft',
    sampleLength: 16,
    sampleWidth: 10,
  },
  {
    id: 'bedroom',
    roomTa: 'படுக்கையறை',
    roomEn: 'Bedroom',
    auspiciousFeetTa: '10, 11, 16 அடி',
    auspiciousFeetEn: '10, 11, 16 ft',
    sampleLabelTa: '11 × 10 அடி',
    sampleLabelEn: '11 × 10 ft',
    sampleLength: 11,
    sampleWidth: 10,
  },
  {
    id: 'kitchen',
    roomTa: 'சமையலறை',
    roomEn: 'Kitchen',
    auspiciousFeetTa: '6, 8, 10, 11 அடி',
    auspiciousFeetEn: '6, 8, 10, 11 ft',
    sampleLabelTa: '10 × 8 அடி',
    sampleLabelEn: '10 × 8 ft',
    sampleLength: 10,
    sampleWidth: 8,
  },
  {
    id: 'pooja',
    roomTa: 'பூஜையறை',
    roomEn: 'Pooja Room',
    auspiciousFeetTa: '6, 8 அடி',
    auspiciousFeetEn: '6, 8 ft',
    sampleLabelTa: '6 × 6 அடி',
    sampleLabelEn: '6 × 6 ft',
    sampleLength: 6,
    sampleWidth: 6,
  },
];

export function evaluateManaiyadiFeet(rawFeet: number): ManaiyadiEvaluation | null {
  if (!Number.isFinite(rawFeet) || rawFeet < 1) return null;
  const rounded = Math.round(rawFeet);
  const usedCycle = rounded > 100;
  const effectiveFeet = ((rounded - 1) % 100) + 1;
  const entry = MANAIYADI_TABLE[effectiveFeet - 1] ?? MANAIYADI_TABLE[0];

  const nearestGoodFeet: number[] = [];
  if (entry.status === 'avoid') {
    for (let offset = 1; offset <= 10; offset++) {
      const lower = effectiveFeet - offset;
      const upper = effectiveFeet + offset;
      if (lower >= 1 && MANAIYADI_TABLE[lower - 1]?.status === 'good') {
        nearestGoodFeet.push(usedCycle ? rounded - offset : lower);
      }
      if (upper <= 100 && MANAIYADI_TABLE[upper - 1]?.status === 'good') {
        nearestGoodFeet.push(usedCycle ? rounded + offset : upper);
      }
      if (nearestGoodFeet.length >= 2) break;
    }
    nearestGoodFeet.sort((a, b) => a - b);
  }

  return {
    inputFeet: rounded,
    effectiveFeet,
    usedCycle,
    entry,
    nearestGoodFeet: nearestGoodFeet.slice(0, 2),
  };
}
