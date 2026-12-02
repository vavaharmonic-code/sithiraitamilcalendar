export interface DailySpiritualQuote {
  id: string;
  sourceTa: string;
  sourceEn: string;
  verseTa: string;
  meaningTa: string;
  meaningEn: string;
}

export interface SacredMantra {
  id: string;
  category: 'vinayagar' | 'shiva' | 'murugan' | 'amman' | 'perumal' | 'navagraha';
  categoryLabelTa: string;
  categoryLabelEn: string;
  titleTa: string;
  titleEn: string;
  chantTa: string;
  chantEn: string;
  meaningTa: string;
  meaningEn: string;
  bestTimeTa: string;
  bestTimeEn: string;
  recommendedCount: number;
}

export interface WeekdayWorshipGuide {
  weekdayEn: string;
  deityTa: string;
  deityEn: string;
  flowerTa: string;
  flowerEn: string;
  naivedyamTa: string;
  naivedyamEn: string;
  lampTipTa: string;
  lampTipEn: string;
  benefitTa: string;
  benefitEn: string;
}

export interface SacredTemple {
  id: string;
  group: 'arupadaiveedu' | 'panchabhoota' | 'navagraha' | 'shakti_vishnu';
  groupLabelTa: string;
  groupLabelEn: string;
  nameTa: string;
  nameEn: string;
  deityTa: string;
  deityEn: string;
  locationTa: string;
  locationEn: string;
  specialtyTa: string;
  specialtyEn: string;
  bestDayTa: string;
  bestDayEn: string;
}

export const DAILY_SPIRITUAL_QUOTES: DailySpiritualQuote[] = [
  {
    id: 'kural-1',
    sourceTa: 'திருக்குறள் · கடவுள் வாழ்த்து (குறள் 1)',
    sourceEn: 'Thirukkural · Invocation (Couplet 1)',
    verseTa: 'அகர முதல எழுத்தெல்லாம் ஆதி\nபகவன் முதற்றே உலகு.',
    meaningTa: 'எழுத்துக்கள் எல்லாம் அகரத்தை அடிப்படையாகக் கொண்டது போல, இவ்வுலகம் ஆதி பகவனை அடிப்படையாகக் கொண்டது.',
    meaningEn: 'As the letter "A" is the first of all letters, the Eternal Creator is the origin and foundation of the entire universe.',
  },
  {
    id: 'kural-2',
    sourceTa: 'திருக்குறள் · வாய்மை (குறள் 292)',
    sourceEn: 'Thirukkural · Truthfulness (Couplet 292)',
    verseTa: 'பொய்ம்மையும் வாய்மை யிடத்த புரைதீர்ந்த\nநன்மை பயக்கும் எனின்.',
    meaningTa: 'குற்றமற்ற நன்மையை விளைவிக்குமானால், கருணையால் சொல்லும் சொல்லும் வாய்மைக்கு ஒப்பாகப் போற்றப்படும்.',
    meaningEn: 'Even gentle words spoken purely to bring blameless good and protect others carry the grace of truth.',
  },
  {
    id: 'kural-3',
    sourceTa: 'திருக்குறள் · இனியவை கூறல் (குறள் 95)',
    sourceEn: 'Thirukkural · Sweet Speech (Couplet 95)',
    verseTa: 'பணிவுடையன் இன்சொலன் ஆதல் ஒருவற்கு\nஅணியல்ல மற்றுப் பிற.',
    meaningTa: 'பணிவுடன் இருப்பதும் இனிய சொற்களைப் பேசுவதுமே ஒருவருக்கு உண்மையான அணிகலன்; மற்ற ஆபரணங்கள் அல்ல.',
    meaningEn: 'Humility and kind, sweet speech are the true ornaments of a noble soul—no other jewel compares.',
  },
  {
    id: 'avvai-1',
    sourceTa: 'ஔவையார் · ஆத்திசூடி சிந்தனை',
    sourceEn: 'Avvaiyar · Aathichoodi Wisdom',
    verseTa: 'அறம் செய விரும்பு · ஆறுவது சினம்\nஇயல்வது கரவேல் · ஈவது விலக்கேல்.',
    meaningTa: 'நல்லறம் செய்ய ஆசைப்படு, கோபத்தைத் தணித்துக் கொள், உன்னால் முடிந்த உதவியை மறைக்காமல் செய், பிறர் செய்யும் தானத்தைத் தடுக்காதே.',
    meaningEn: 'Desire to do righteous deeds, calm your anger, never withhold help within your means, and never stop acts of charity.',
  },
  {
    id: 'thirumoolar-1',
    sourceTa: 'திருமூலர் · திருமந்திரம்',
    sourceEn: 'Thirumoolar · Thirumandiram',
    verseTa: 'அன்பும் சிவமும் இரண்டென்பர் அறிவிலார்\nஅன்பே சிவமாவது ஆரும் அறிகிலார்.',
    meaningTa: 'அன்பும் இறைவனும் வேறு வேறு என்பர் அறியாதவர்; எல்லா உயிர்களிடத்தும் காட்டும் தூய அன்பே சிவமாக விளங்குகிறது.',
    meaningEn: 'Only the unknowing say love and the Divine are separate; pure compassion toward all beings is itself Shiva.',
  },
  {
    id: 'bharathi-1',
    sourceTa: 'மகாகவி பாரதியார் · ஆன்மீக வாக்கு',
    sourceEn: 'Mahakavi Bharathiyar · Spiritual Verse',
    verseTa: 'உள்ளத்தில் உண்மை ஒளியுண்டாயின்\nவாக்கினிலே ஒளியுண்டாம்.',
    meaningTa: 'மனதில் தூய உண்மையும் தெளிவும் நிலைத்திருந்தால், நம் சொல்லிலும் செயலிலும் தெய்வீக ஒளி தானாகப் பிறக்கும்.',
    meaningEn: 'When the light of truth shines clearly within the heart, radiance naturally flows through every word we speak.',
  },
  {
    id: 'kural-4',
    sourceTa: 'திருக்குறள் · ஊக்கமுடைமை (குறள் 595)',
    sourceEn: 'Thirukkural · Perseverance (Couplet 595)',
    verseTa: 'வெள்ளத் தனைய மலர்நீட்டம் மாந்தர்தம்\nஉள்ளத் தனையது உயர்வு.',
    meaningTa: 'நீரின் அளவிற்குத் தாமரைத் தண்டு உயர்வது போல், மனிதர்களின் உயர்வு அவர்களின் மன ஊக்கத்தின் அளவைப் பொறுத்தே அமையும்.',
    meaningEn: 'Just as the lotus stem rises to the depth of the water, a person’s greatness rises to the strength of their inner resolve.',
  },
];

export const WEEKDAY_WORSHIP_GUIDES: Record<string, WeekdayWorshipGuide> = {
  Sunday: {
    weekdayEn: 'Sunday',
    deityTa: 'சூரிய பகவான் & சிவபெருமான்',
    deityEn: 'Surya Bhagavan & Lord Shiva',
    flowerTa: 'செந்தாமரை · எருக்கு மலர்',
    flowerEn: 'Red Lotus · Arka Flower',
    naivedyamTa: 'சர்க்கரைப் பொங்கல் · கோதுமை பாயசம்',
    naivedyamEn: 'Sweet Pongal · Wheat Payasam',
    lampTipTa: 'காலை சூரிய உதய நேரத்தில் நல்லெண்ணெய் அல்லது நெய் தீபம் ஏற்றி ஆதித்ய ஹிருதயம் பாராயணம் செய்யவும்.',
    lampTipEn: 'Light a sesame oil or ghee lamp at sunrise and chant Aditya Hridayam for vitality and clarity.',
    benefitTa: 'ஆரோக்கியம், தலைமைப் பண்பு மற்றும் கண் ஒளி மேம்படும்.',
    benefitEn: 'Promotes good health, confidence, leadership, and inner vitality.',
  },
  Monday: {
    weekdayEn: 'Monday',
    deityTa: 'சிவபெருமான் & சந்திர பகவான்',
    deityEn: 'Lord Shiva & Chandra Bhagavan',
    flowerTa: 'வில்வ இலை · வெள்ளை அரளி · தும்பை',
    flowerEn: 'Vilva Leaf · White Oleander · Thumbai',
    naivedyamTa: 'பால் பாயசம் · தயிர் சாதம்',
    naivedyamEn: 'Milk Payasam · Curd Rice',
    lampTipTa: 'மாலை வேளையில் பஞ்சமுக தீபம் அல்லது நெய் தீபம் ஏற்றி "ஓம் நமசிவாய" 108 முறை ஜெபிக்கவும்.',
    lampTipEn: 'Light a ghee lamp during dusk and chant "Om Namah Shivaya" 108 times for serene peace.',
    benefitTa: 'மன அமைதி, குடும்ப ஒற்றுமை மற்றும் தோஷ நிவர்த்தி கிட்டும்.',
    benefitEn: 'Brings mental tranquility, family harmony, and relief from emotional stress.',
  },
  Tuesday: {
    weekdayEn: 'Tuesday',
    deityTa: 'முருகப் பெருமான் & துர்க்கை அம்மன்',
    deityEn: 'Lord Murugan & Goddess Durga',
    flowerTa: 'செவ்வரளி · செம்பருத்தி',
    flowerEn: 'Red Oleander · Red Hibiscus',
    naivedyamTa: 'தினை மாவு · பஞ்சாமிர்தம் · துவரம்பருப்பு வடை',
    naivedyamEn: 'Millet Flour · Panchamirtham · Dal Vada',
    lampTipTa: 'இராகு காலத்தில் எலுமிச்சை விளக்கு அல்லது நெய் தீபம் ஏற்றி கந்த சஷ்டி கவசம் வாசிக்கவும்.',
    lampTipEn: 'Light a ghee lamp or lemon deepam during Rahu Kalam and recite Kanda Sashti Kavasam.',
    benefitTa: 'தடைகள் விலகும், கடன் தீரும், தைரியம் மற்றும் வெற்றி உண்டாகும்.',
    benefitEn: 'Removes obstacles, eases financial burdens, and grants courage and victory.',
  },
  Wednesday: {
    weekdayEn: 'Wednesday',
    deityTa: 'மகாவிஷ்ணு & விநாயகர்',
    deityEn: 'Lord Mahavishnu & Lord Vinayagar',
    flowerTa: 'துளசி · அருகம்புல் · மல்லிகை',
    flowerEn: 'Sacred Tulasi · Arugampul Grass · Jasmine',
    naivedyamTa: 'பாசிப்பருப்பு பாயசம் · சுண்டல்',
    naivedyamEn: 'Moong Dal Payasam · Sundal',
    lampTipTa: 'காலை மற்றும் மாலை நெய் தீபம் ஏற்றி விஷ்ணு சஹஸ்ரநாமம் அல்லது விநாயகர் அகவல் ஓதவும்.',
    lampTipEn: 'Light a ghee lamp morning and evening and recite Vishnu Sahasranamam or Vinayagar Agaval.',
    benefitTa: 'கல்வி வளர்ச்சி, புத்திக் கூர்மை மற்றும் வியாபார மேன்மை கிட்டும்.',
    benefitEn: 'Enhances intellect, academic excellence, communication, and business prosperity.',
  },
  Thursday: {
    weekdayEn: 'Thursday',
    deityTa: 'குரு தட்சிணாமூர்த்தி & சாய்பாபா / ராகவேந்திரர்',
    deityEn: 'Guru Dakshinamurthy & Sacred Gurus',
    flowerTa: 'மஞ்சள் சாமந்தி · முல்லை · கொன்றை',
    flowerEn: 'Yellow Chrysanthemum · Mullai · Golden Shower',
    naivedyamTa: 'கொண்டைக்கடலை சுண்டல் · கேசரி',
    naivedyamEn: 'Chickpea Sundal · Saffron Kesari',
    lampTipTa: 'நெய் தீபம் ஏற்றி தட்சிணாமூர்த்தி ஸ்தோத்திரம் பாராயணம் செய்வது குரு அருளைப் பெற்றுத் தரும்.',
    lampTipEn: 'Light a pure ghee lamp and chant Guru Dakshinamurthy Stotram to invoke auspicious wisdom.',
    benefitTa: 'திருமண யோகம், கல்வி மேன்மை, ஞானம் மற்றும் செல்வ வளம் பெருகும்.',
    benefitEn: 'Blesses marriage prospects, higher wisdom, career growth, and abundance.',
  },
  Friday: {
    weekdayEn: 'Friday',
    deityTa: 'மகாலட்சுமி & பராசக்தி அம்மன்',
    deityEn: 'Goddess Mahalakshmi & Parashakti',
    flowerTa: 'தாமரை · மல்லிகை · ரோஜா',
    flowerEn: 'Lotus · Jasmine · Rose',
    naivedyamTa: 'பால் பாயசம் · சர்க்கரைப் பொங்கல் · கற்கண்டு',
    naivedyamEn: 'Milk Payasam · Sweet Pongal · Rock Candy',
    lampTipTa: 'சுக்ர ஹோரையில் காமாட்சி தீபம் ஏற்றி லலிதா சஹஸ்ரநாமம் அல்லது மகாலட்சுமி அஷ்டகம் படிக்கவும்.',
    lampTipEn: 'Light the Kamakshi lamp during Sukra Hora and recite Mahalakshmi Ashtakam or Lalitha Sahasranamam.',
    benefitTa: 'ஐஸ்வர்யம், இல்லத்தில் லட்சுமி கடாட்சம் மற்றும் சுப காரிய வெற்றி உண்டாகும்.',
    benefitEn: 'Invites abundance, grace in the home, artistic fulfillment, and auspicious beginnings.',
  },
  Saturday: {
    weekdayEn: 'Saturday',
    deityTa: 'வெங்கடாசலபதி · ஆஞ்சநேயர் & சனீஸ்வரர்',
    deityEn: 'Lord Venkateswara · Hanuman & Saneeswaran',
    flowerTa: 'துளசி மாலை · நீல சங்குப்பூ · வெற்றிலை மாலை',
    flowerEn: 'Tulasi Garland · Blue Aparajita · Betel Leaf Garland',
    naivedyamTa: 'எள் சாதம் · புளியோதரை · வடை',
    naivedyamEn: 'Sesame Rice · Puliyodharai · Vada',
    lampTipTa: 'நல்லெண்ணெய் தீபம் ஏற்றி அனுமன் சாலீசா அல்லது கோவிந்த நாமாவளி ஜெபிக்கவும்.',
    lampTipEn: 'Light a sesame oil lamp and chant Hanuman Chalisa or Govinda Namavali for steady protection.',
    benefitTa: 'கிரக தோஷம் நீங்கும், ஆயுள் ஆரோக்கியம் மற்றும் தொழில் நிலைத்தன்மை கிடைக்கும்.',
    benefitEn: 'Eases Saturn afflictions and grants resilience, protection, and steady career stability.',
  },
};

export const SACRED_MANTRAS: SacredMantra[] = [
  {
    id: 'vinayagar-moola',
    category: 'vinayagar',
    categoryLabelTa: 'விநாயகர்',
    categoryLabelEn: 'Vinayagar',
    titleTa: 'விநாயகர் மூல மந்திரம்',
    titleEn: 'Vinayagar Moola Mantra',
    chantTa: 'ஓம் கம் கணபதயே நமஹ\nவக்ரதுண்ட மஹாகாய சூர்யகோடி சமப்ரப |\nநிர்விக்னம் குரு மே தேவ சர்வ கார்யேஷு சர்வதா ||',
    chantEn: 'Om Gam Ganapataye Namaha\nVakratunda Mahakaya Suryakoti Samaprabha |\nNirvighnam Kuru Me Deva Sarva Karyeshu Sarvada ||',
    meaningTa: 'வளைந்த தும்பிக்கையும் கோடி சூரிய பிரகாசமும் கொண்ட விநாயகப் பெருமானே, நான் தொடங்கும் அனைத்து நற்காரியங்களையும் எவ்வித தடையுமின்றி நிறைவேற்றி அருள்வாயாக.',
    meaningEn: 'O Lord Ganesha of curved trunk and brilliance of a million suns, kindly remove all obstacles from every noble endeavor I undertake.',
    bestTimeTa: 'காலை 6:00 – 7:30 · சங்கடஹர சதுர்த்தி',
    bestTimeEn: 'Morning 6:00 – 7:30 AM · Sankatahara Chaturthi',
    recommendedCount: 21,
  },
  {
    id: 'shiva-panchaksharam',
    category: 'shiva',
    categoryLabelTa: 'சிவன்',
    categoryLabelEn: 'Shiva',
    titleTa: 'பஞ்சாட்சர மந்திரம் & சிவபுராண துதி',
    titleEn: 'Panchakshara Mantra & Sivapuranam Invocation',
    chantTa: 'ஓம் நமசிவாய\nநமச்சிவாய வாஅழ்க நாதன் தாள் வாழ்க\nஇமைப்பொழுதும் என் நெஞ்சில் நீங்காதான் தாள் வாழ்க.',
    chantEn: 'Om Namah Shivaya\nNamachivaya Vaazhga, Naathan Thaal Vaazhga\nImaippozhuthum En Nenjil Neengaathaan Thaal Vaazhga.',
    meaningTa: 'பஞ்சாட்சர மந்திரம் வாழ்க; இமைக்கும் நொடிப்பொழுதும் என் உள்ளத்தை விட்டு நீங்காத சிவபெருமானின் திருவடிகள் வாழ்க.',
    meaningEn: 'Hail the sacred five-syllable mantra; hail the lotus feet of Lord Shiva who never departs from my heart even for the blink of an eye.',
    bestTimeTa: 'பிரதோஷ காலம் · திங்கட்கிழமை மாலை',
    bestTimeEn: 'Pradosham dusk · Monday evenings',
    recommendedCount: 108,
  },
  {
    id: 'murugan-shadaksharam',
    category: 'murugan',
    categoryLabelTa: 'முருகன்',
    categoryLabelEn: 'Murugan',
    titleTa: 'முருகன் ஆறெழுத்து மந்திரம்',
    titleEn: 'Murugan Shadakshara Mantra',
    chantTa: 'ஓம் சரவண பவ\nவேலும் மயிலும் துணை | வெற்றிவேல் முருகனுக்கு அரோகரா |\nஉருவாய் அருவாய் உளதாய் இலதாய் மருவாய் மலராய் மணியாய் ஒளியாய்.',
    chantEn: 'Om Saravana Bhava\nVelum Mayilum Thunai · Vetrivel Muruganukku Arohara\nUruvaai Aruvaai Ulathaai Ilathaai Maruvaai Malaraai Maniyaai Oliyaai.',
    meaningTa: 'உருவமாகவும் அருவமாகவும் ஒளியாகவும் விளங்கும் செந்தில் ஆண்டவனே, உன் வேலும் மயிலும் எங்களுக்கு எப்போதும் பாதுகாப்பாகத் துணை நிற்கட்டும்.',
    meaningEn: 'O Lord Murugan, manifested as form, formlessness, fragrance, gem, and supreme light—may Your sacred Vel and Peacock always guide and protect us.',
    bestTimeTa: 'செவ்வாய்க்கிழமை · கிருத்திகை · சஷ்டி',
    bestTimeEn: 'Tuesdays · Krithigai · Sashti',
    recommendedCount: 108,
  },
  {
    id: 'gayatri-mantra',
    category: 'amman',
    categoryLabelTa: 'அம்மன் / வேதம்',
    categoryLabelEn: 'Amman / Vedic',
    titleTa: 'ஸ்ரீ காயத்ரி மந்திரம்',
    titleEn: 'Sri Gayatri Mantra',
    chantTa: 'ஓம் பூர் புவஸ் ஸுவஹ\nதத் ஸவிதுர் வரேண்யம்\nபர்கோ தேவஸ்ய தீமஹி\nதியோ யோ நஹ் ப்ரசோதயாத்.',
    chantEn: 'Om Bhur Bhuvah Suvah\nTat Savitur Varenyam\nBhargo Devasya Dhimahi\nDhiyo Yo Nah Prachodayat.',
    meaningTa: 'மூவுலகையும் ஒளிரச் செய்யும் பரம்பொருளின் தெய்வீகப் பேரொளியை தியானிக்கிறோம்; அந்த அருள் நம் புத்தியை நல்வழியில் தூண்டி வழிநடத்தட்டும்.',
    meaningEn: 'We meditate upon the supreme spiritual radiance of the Divine Creator; may that illuminating grace inspire and guide our intellect toward righteousness.',
    bestTimeTa: 'சூரிய உதயம் & மாலை சந்தியா காலம்',
    bestTimeEn: 'Sunrise & evening twilight',
    recommendedCount: 27,
  },
  {
    id: 'mahalakshmi-sloka',
    category: 'amman',
    categoryLabelTa: 'அம்மன்',
    categoryLabelEn: 'Amman',
    titleTa: 'மகாலட்சுமி அஷ்டகத் துதி',
    titleEn: 'Mahalakshmi Grace Invocation',
    chantTa: 'ஓம் ஸ்ரீம் ஹ்ரீம் ஸ்ரீம் கமலே கமலாலயே ப்ரஸீத ப்ரஸீத |\nஓம் ஸ்ரீம் ஹ்ரீம் ஸ்ரீம் மகாலக்ஷ்ம்யை நமஹ ||',
    chantEn: 'Om Shreem Hreem Shreem Kamale Kamalalaye Praseeda Praseeda |\nOm Shreem Hreem Shreem Mahalakshmyai Namaha ||',
    meaningTa: 'தாமரை மலரில் வீற்றிருக்கும் திருமகளே, எங்கள் இல்லத்தில் கருணையும் நிறைவும் மங்களமும் எப்போதும் தழைக்க அருள் புரிவாயாக.',
    meaningEn: 'O Goddess Mahalakshmi residing in the sacred lotus, shower Your grace, prosperity, peace, and auspiciousness upon our home.',
    bestTimeTa: 'வெள்ளிக்கிழமை மாலை · பௌர்ணமி',
    bestTimeEn: 'Friday evenings · Pournami',
    recommendedCount: 108,
  },
  {
    id: 'perumal-narayana',
    category: 'perumal',
    categoryLabelTa: 'பெருமாள்',
    categoryLabelEn: 'Perumal',
    titleTa: 'அஷ்டாட்சர நாராயண மந்திரம்',
    titleEn: 'Ashtakshara Narayana Mantra',
    chantTa: 'ஓம் நமோ நாராயணாய\nசாந்தாகாரம் புஜகசயனம் பத்மநாபம் சுரேசம் |\nவிச்வாதாரம் ககனசத்ருசம் மேகவர்ணம் சுபாங்கம் ||',
    chantEn: 'Om Namo Narayanaya\nShantakaram Bhujagashayanam Padmanabham Suresham |\nVishvadharam Gaganasadrisham Meghavarnam Shubhangam ||',
    meaningTa: 'அமைதியான திருவுருவம் கொண்டு ஆதிசேஷன் மீது பள்ளி கொண்டிருக்கும் பரந்தாமனே, உலகைத் தாங்கும் உன் திருவடிகளைப் பணிகிறேன்.',
    meaningEn: 'I bow to Lord Narayana of serene form reclining on Adisesha, sustainer of the cosmos with a radiant cloud-like hue.',
    bestTimeTa: 'ஏகாதசி · சனிக்கிழமை காலை',
    bestTimeEn: 'Ekadashi · Saturday mornings',
    recommendedCount: 108,
  },
  {
    id: 'navagraha-sloka',
    category: 'navagraha',
    categoryLabelTa: 'நவக்கிரகம்',
    categoryLabelEn: 'Navagraha',
    titleTa: 'நவக்கிரக சாந்தி மந்திரம்',
    titleEn: 'Navagraha Shanti Mantra',
    chantTa: 'ஆதித்யாய ச சோமாய மங்களாய புதாய ச |\nகுரு சுக்ர சனிப்யஸ்ச ராஹவே கேதவே நமஹ ||',
    chantEn: 'Adityaya Cha Somaya Mangalaya Budhaya Cha |\nGuru Shukra Shanibhyascha Rahave Ketave Namaha ||',
    meaningTa: 'சூரியன், சந்திரன், செவ்வாய், புதன், குரு, சுக்கிரன், சனி, ராகு, கேது ஆகிய ஒன்பது கிரக நாயகர்களுக்கும் வணக்கம்; கிரக தோஷங்கள் நீங்கி சுபம் பெருகட்டும்.',
    meaningEn: 'Salutations to the nine planetary deities—Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, and Ketu—may they bestow harmony and remove planetary afflictions.',
    bestTimeTa: 'காலை பூஜை · சனிக்கிழமை',
    bestTimeEn: 'Morning prayers · Saturdays',
    recommendedCount: 9,
  },
];

export const SACRED_TEMPLES: SacredTemple[] = [
  {
    id: 'palani',
    group: 'arupadaiveedu',
    groupLabelTa: 'அறுபடை வீடு',
    groupLabelEn: 'Arupadaiveedu',
    nameTa: 'பழனி அருள்மிகு தண்டாயுதபாணி திருக்கோயில்',
    nameEn: 'Palani Arulmigu Dhandayuthapani Temple',
    deityTa: 'தண்டாயுதபாணி சுவாமி (நவபாஷாண மூர்த்தி)',
    deityEn: 'Lord Dhandayuthapani (Navapashanam Idol)',
    locationTa: 'பழனி, திண்டுக்கல் மாவட்டம்',
    locationEn: 'Palani, Dindigul District',
    specialtyTa: 'போகர் சித்தரால் உருவாக்கப்பட்ட நவபாஷாண திருமேனி; ஆரோக்கியம் மற்றும் ஞானம் தரும் 3-ஆம் படைவீடு.',
    specialtyEn: 'Third Arupadaiveedu shrine consecrated by Siddhar Bogar in Navapashanam; renowned for healing and spiritual wisdom.',
    bestDayTa: 'தைப்பூசம் · பங்குனி உத்திரம் · செவ்வாய்',
    bestDayEn: 'Thaipusam · Panguni Uthiram · Tuesdays',
  },
  {
    id: 'tiruchendur',
    group: 'arupadaiveedu',
    groupLabelTa: 'அறுபடை வீடு',
    groupLabelEn: 'Arupadaiveedu',
    nameTa: 'திருச்செந்தூர் சுப்பிரமணிய சுவாமி திருக்கோயில்',
    nameEn: 'Tiruchendur Subramanya Swamy Temple',
    deityTa: 'செந்தில் ஆண்டவர்',
    deityEn: 'Lord Senthil Andavar',
    locationTa: 'திருச்செந்தூர், தூத்துக்குடி மாவட்டம்',
    locationEn: 'Tiruchendur, Thoothukudi District',
    specialtyTa: 'கடற்கரையில் அமைந்த 2-ஆம் படைவீடு; சூரசம்ஹார வெற்றித் தலம் மற்றும் குரு அம்சம் நிறைந்த சந்நிதி.',
    specialtyEn: 'Second Arupadaiveedu shrine right by the Bay of Bengal; famed for Soorasamharam victory and Guru blessings.',
    bestDayTa: 'கந்த சஷ்டி · வியாழன் · செவ்வாய்',
    bestDayEn: 'Kanda Sashti · Thursdays & Tuesdays',
  },
  {
    id: 'tiruvannamalai',
    group: 'panchabhoota',
    groupLabelTa: 'பஞ்ச பூத தலம்',
    groupLabelEn: 'Pancha Bhoota',
    nameTa: 'திருவண்ணாமலை அருணாசலேசுவரர் திருக்கோயில்',
    nameEn: 'Tiruvannamalai Arunachaleswarar Temple',
    deityTa: 'அருணாசலேசுவரர் · உண்ணாமுலையம்மன்',
    deityEn: 'Lord Arunachaleswarar & Unnamulai Amman',
    locationTa: 'திருவண்ணாமலை மாவட்டம்',
    locationEn: 'Tiruvannamalai District',
    specialtyTa: 'அக்னி (நெருப்பு) தலம்; நினைத்தாலே முக்தி தரும் புண்ணிய ஷேத்திரம் மற்றும் பௌர்ணமி கிரிவலச் சிறப்பு.',
    specialtyEn: 'Sacred Fire (Agni) element shrine of Pancha Bhoota; revered for Pournami Girivalam and liberation through remembrance.',
    bestDayTa: 'பௌர்ணமி · கார்த்திகை தீபம் · பிரதோஷம்',
    bestDayEn: 'Pournami · Karthigai Deepam · Pradosham',
  },
  {
    id: 'chidambaram',
    group: 'panchabhoota',
    groupLabelTa: 'பஞ்ச பூத தலம்',
    groupLabelEn: 'Pancha Bhoota',
    nameTa: 'சிதம்பரம் தில்லை நடராஜர் திருக்கோயில்',
    nameEn: 'Chidambaram Thillai Natarajar Temple',
    deityTa: 'தில்லை நடராஜர் · சிவகாமசுந்தரி',
    deityEn: 'Lord Natarajar & Sivakamasundari',
    locationTa: 'சிதம்பரம், கடலூர் மாவட்டம்',
    locationEn: 'Chidambaram, Cuddalore District',
    specialtyTa: 'ஆகாயத் தலம்; சிதம்பர ரகசியமும் பொற்சபையும் கொண்ட ஆடல்வல்லான் திருத்தலம்.',
    specialtyEn: 'Sacred Space (Akasha) element shrine famous for the Golden Hall (Ponnambalam) and the Chidambara Rahasyam.',
    bestDayTa: 'திருவாதிரை · ஆனி திருமஞ்சனம் · திங்கள்',
    bestDayEn: 'Arudra Darisanam · Aani Thirumanjanam · Mondays',
  },
  {
    id: 'thirunallar',
    group: 'navagraha',
    groupLabelTa: 'நவக்கிரக தலம்',
    groupLabelEn: 'Navagraha',
    nameTa: 'திருநள்ளாறு தர்ப்பாரண்யேசுவரர் (சனீஸ்வரர்) கோயில்',
    nameEn: 'Thirunallar Dharbaranyeswarar (Saneeswaran) Temple',
    deityTa: 'தர்ப்பாரண்யேசுவரர் · அனுக்கிரக சனீஸ்வரர்',
    deityEn: 'Lord Dharbaranyeswarar & Anugraha Saneeswaran',
    locationTa: 'திருநள்ளாறு, காரைக்கால் மாவட்டம்',
    locationEn: 'Thirunallar, Karaikal District',
    specialtyTa: 'நள தீர்த்த நீராடலும் சனி தோஷ நிவர்த்தியும் தரும் உலகப் புகழ்பெற்ற சனி பகவான் தலம்.',
    specialtyEn: 'Renowned Saturn (Shani) shrine in Karaikal famed for Nala Theertham holy dip and relief from Saturn transit hardships.',
    bestDayTa: 'சனிக்கிழமை · சனிப்பெயர்ச்சி',
    bestDayEn: 'Saturdays · Shani Peyarchi',
  },
  {
    id: 'alangudi',
    group: 'navagraha',
    groupLabelTa: 'நவக்கிரக தலம்',
    groupLabelEn: 'Navagraha',
    nameTa: 'ஆலங்குடி ஆபத்சகாயேசுவரர் (குரு) திருக்கோயில்',
    nameEn: 'Alangudi Abathsahayeswarar (Guru) Temple',
    deityTa: 'ஆபத்சகாயேசுவரர் · குரு தட்சிணாமூர்த்தி',
    deityEn: 'Lord Abathsahayeswarar & Guru Dakshinamurthy',
    locationTa: 'ஆலங்குடி, திருவாரூர் மாவட்டம்',
    locationEn: 'Alangudi, Thiruvarur District',
    specialtyTa: 'குரு பகவான் பரிகாரத் தலம்; திருமணத் தடை நீக்கம் மற்றும் கல்வி, பதவி உயர்வு அருளும் புனிதத் தலம்.',
    specialtyEn: 'Principal Jupiter (Guru) Navagraha shrine known for blessing education, promotions, and timely marriage.',
    bestDayTa: 'வியாழக்கிழமை · குருப்பெயர்ச்சி',
    bestDayEn: 'Thursdays · Guru Peyarchi',
  },
  {
    id: 'madurai-meenakshi',
    group: 'shakti_vishnu',
    groupLabelTa: 'சக்தி & விஷ்ணு தலம்',
    groupLabelEn: 'Shakti & Vishnu',
    nameTa: 'மதுரை அருள்மிகு மீனாட்சி சுந்தரேசுவரர் திருக்கோயில்',
    nameEn: 'Madurai Meenakshi Sundareswarar Temple',
    deityTa: 'அன்னை மீனாட்சி · சுந்தரேசுவரர்',
    deityEn: 'Goddess Meenakshi & Lord Sundareswarar',
    locationTa: 'மதுரை மாநகர்',
    locationEn: 'Madurai City',
    specialtyTa: 'சக்தி பீடங்களுள் முதன்மையானது; சித்திரைத் திருவிழாவும் பொற்றாமரைக் குளமும் கொண்ட பாரம்பரியத் தலம்.',
    specialtyEn: 'Iconic Shakti shrine celebrated for its majestic gopurams, Golden Lotus Tank, and grand Chithirai Festival.',
    bestDayTa: 'வெள்ளிக்கிழமை · சித்திரைத் திருவிழா',
    bestDayEn: 'Fridays · Chithirai Festival',
  },
  {
    id: 'srirangam',
    group: 'shakti_vishnu',
    groupLabelTa: 'சக்தி & விஷ்ணு தலம்',
    groupLabelEn: 'Shakti & Vishnu',
    nameTa: 'ஸ்ரீரங்கம் அருள்மிகு அரங்கநாத சுவாமி திருக்கோயில்',
    nameEn: 'Srirangam Arulmigu Ranganathaswamy Temple',
    deityTa: 'ஸ்ரீ அரங்கநாதர் · அரங்கநாயகித் தாயார்',
    deityEn: 'Lord Ranganatha & Ranganayaki Thayar',
    locationTa: 'ஸ்ரீரங்கம், திருச்சிராப்பள்ளி மாவட்டம்',
    locationEn: 'Srirangam, Tiruchirappalli District',
    specialtyTa: '108 திவ்ய தேசங்களின் முதன்மைத் தலம் (பூலோக வைகுண்டம்); 21 கோபுரங்கள் கொண்ட மாபெரும் வைணவ ஷேத்திரம்.',
    specialtyEn: 'Foremost among the 108 Divya Desams (Bhooloka Vaikuntam), famed for its 21 grand gopurams and Vaikunta Ekadashi.',
    bestDayTa: 'ஏகாதசி · சனிக்கிழமை',
    bestDayEn: 'Ekadashi · Saturdays',
  },
];
