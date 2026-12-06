import React, { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { triggerHaptic } from '../utils/haptics';

interface DeveloperViewProps {
  deviceView: 'android-phone' | 'iphone-tablet' | 'desktop';
  onToast: (msg: string) => void;
}

export const DEVELOPER_PHOTO_LOCAL = '/developer-photo.png';
export const DEVELOPER_PHOTO_DRIVE_FALLBACK =
  'https://drive.google.com/thumbnail?id=1g0BXXSZoBOujqDrLr-81s3h-a_v4ZMJR&sz=w400';

const DEVELOPER_PHONE_DISPLAY = '+91 8939285768';
const DEVELOPER_PHONE_RAW = '918939285768';

export const DeveloperView: React.FC<DeveloperViewProps> = ({
  deviceView,
  onToast,
}) => {
  const { t } = useLanguage();
  const [photoSrc, setPhotoSrc] = useState(DEVELOPER_PHOTO_LOCAL);
  const [copiedPhone, setCopiedPhone] = useState(false);

  const isCompactPhone = deviceView === 'android-phone';

  const handleCopyPhone = async () => {
    triggerHaptic('light');
    try {
      await navigator.clipboard.writeText(DEVELOPER_PHONE_DISPLAY);
      setCopiedPhone(true);
      onToast(
        t(
          'தொலைபேசி எண் நகலெடுக்கப்பட்டது',
          'Phone number copied to clipboard'
        )
      );
      window.setTimeout(() => setCopiedPhone(false), 2000);
    } catch {
      onToast(DEVELOPER_PHONE_DISPLAY);
    }
  };

  const highlights = [
    {
      title: t('தமிழ் பஞ்சாங்கம் & நாட்காட்டி', 'Tamil Panchangam & Calendar'),
      desc: t(
        'தினசரி நல்ல நேரம், ராகு காலம், எமகண்டம், திதி, நட்சத்திரம் மற்றும் சுப முகூர்த்த விவரங்கள்.',
        'Daily Nalla Neram, Rahu Kalam, Yamagandam, Thithi, Nakshatram, and auspicious Muhurtham details.'
      ),
    },
    {
      title: t('ஜாதகம் & திருமணப் பொருத்தம்', 'Jathagam & Marriage Match'),
      desc: t(
        'ஜாதகம் உருவாக்குதல், ஜாதகம் ஸ்கேன் செய்தல் மற்றும் 10 பொருத்தம் கணக்கிடும் வசதி.',
        'Create Jathagam, scan horoscopes, and calculate traditional 10-point Thirumana Porutham.'
      ),
    },
    {
      title: t('ஆன்மீகம் & பக்தி பாடல்கள்', 'Aanmegam & Bakthi Paadal'),
      desc: t(
        'தினசரி ஆன்மீகத் தகவல்கள், கோவில் வழிபாடு மற்றும் இடைவிடாத பக்திப் பாடல்கள்.',
        'Daily spiritual wisdom, temple guidance, and uninterrupted devotional audio streaming.'
      ),
    },
    {
      title: t('அன்றாட பயனுள்ள கருவிகள்', 'Everyday Smart Utilities'),
      desc: t(
        'மனையடி சாஸ்திரம், கேமரா அளவீடு, தங்கம் வெள்ளி விலை மற்றும் நாணய மாற்றி.',
        'Manaiyadi Sasthiram, camera measurement, live Gold & Silver rates, and Currency converter.'
      ),
    },
  ];

  return (
    <section className="space-y-4 sm:space-y-5">
      {/* Developer Hero Profile Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#6B0F1A] via-[#540B14] to-[#2F060B] text-[#FFF8F0] shadow-xl px-5 py-7 sm:px-8 sm:py-9">
        <div
          className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-[#F59E0B]/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 w-56 h-56 rounded-full bg-[#F59E0B]/10 blur-3xl"
          aria-hidden="true"
        />

        <div
          className={`relative z-10 flex ${
            isCompactPhone
              ? 'flex-col items-center text-center'
              : 'flex-col sm:flex-row items-center sm:items-center text-center sm:text-left'
          } gap-5 sm:gap-7`}
        >
          {/* Developer Photo */}
          <div className="relative shrink-0">
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full p-1 bg-gradient-to-tr from-[#F59E0B] via-[#FDE68A] to-[#D97706] shadow-lg">
              <img
                src={photoSrc}
                alt={t('க. சக்திவேல் - செயலி உருவாக்குநர்', 'G. Sakthivel - App Developer')}
                width={128}
                height={128}
                onError={() => {
                  if (photoSrc !== DEVELOPER_PHOTO_DRIVE_FALLBACK) {
                    setPhotoSrc(DEVELOPER_PHOTO_DRIVE_FALLBACK);
                  }
                }}
                className="w-full h-full rounded-full object-cover bg-[#2F060B]"
              />
            </div>
            <span
              className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white flex items-center justify-center shadow-md"
              aria-hidden="true"
            >
              <Code2 className="w-4 h-4" />
            </span>
          </div>

          {/* Developer Identity */}
          <div className="space-y-2.5 min-w-0 flex-1">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {t('க. சக்திவேல்', 'G. Sakthivel')}
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#FCD34D]">
                {t(
                  'சித்திரை தமிழ் நாட்காட்டி · வடிவமைப்பு & உருவாக்கம்',
                  'Sithirai Tamil Calendar · Design & Development'
                )}
              </p>
            </div>

            <div
              className={`flex flex-col ${
                isCompactPhone ? 'items-center' : 'items-center sm:items-start'
              } gap-1.5 text-xs sm:text-sm text-[#FDE8E8]/90`}
            >
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#F59E0B] shrink-0" />
                <span>
                  {t(
                    'காரைக்கால், புதுச்சேரி மாவட்டம், இந்தியா',
                    'Karaikal, Puduchchery District, India'
                  )}
                </span>
              </span>
              <a
                href={`tel:+${DEVELOPER_PHONE_RAW}`}
                onClick={() => triggerHaptic('light')}
                className="inline-flex items-center gap-1.5 font-semibold text-[#FDE68A] hover:text-white transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                <span>
                  {t('மொபைல் எண்:', 'Mobile No:')}{' '}
                  <span className="font-mono-tabular">{DEVELOPER_PHONE_DISPLAY}</span>
                </span>
              </a>
            </div>

            {/* Direct Contact Actions */}
            <div
              className={`pt-2 flex flex-wrap items-center ${
                isCompactPhone ? 'justify-center' : 'justify-center sm:justify-start'
              } gap-2.5`}
            >
              <a
                href={`tel:+${DEVELOPER_PHONE_RAW}`}
                onClick={() => triggerHaptic('light')}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:from-[#FBBF24] hover:to-[#D97706] text-white font-bold text-xs sm:text-sm px-4 py-2.5 shadow-md active:scale-95 transition-all"
              >
                <Phone className="w-4 h-4 shrink-0" />
                <span className="font-mono-tabular">{DEVELOPER_PHONE_DISPLAY}</span>
              </a>

              <a
                href={`https://wa.me/${DEVELOPER_PHONE_RAW}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerHaptic('light')}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm px-4 py-2.5 shadow-md active:scale-95 transition-all"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{t('வாட்ஸ்அப்', 'WhatsApp')}</span>
              </a>

              <button
                type="button"
                onClick={() => void handleCopyPhone()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/12 hover:bg-white/20 text-[#FFF8F0] font-semibold text-xs sm:text-sm px-3.5 py-2.5 shadow-sm active:scale-95 transition-all cursor-pointer"
              >
                {copiedPhone ? (
                  <Check className="w-4 h-4 text-emerald-300 shrink-0" />
                ) : (
                  <Copy className="w-4 h-4 text-[#FCD34D] shrink-0" />
                )}
                <span>
                  {copiedPhone
                    ? t('நகலெடுக்கப்பட்டது', 'Copied')
                    : t('எண் நகலெடு', 'Copy Number')}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Vision & Message Card */}
      <div className="rounded-2xl bg-white dark:bg-[#171411] shadow-md px-5 py-5 sm:px-6 sm:py-6 space-y-3">
        <h2 className="text-base sm:text-lg font-bold text-[#14110E] dark:text-[#F8F4EE]">
          {t('செயலியைப் பற்றி', 'About Sithirai Tamil Calendar')}
        </h2>

        <p className="text-xs sm:text-sm leading-relaxed text-stone-700 dark:text-[#DCD4CA]">
          {t(
            'உலகெங்கும் வாழும் தமிழ் மக்களுக்காக பாரம்பரிய தமிழ் நாட்காட்டி, வாக்கிய / திருக்கணித பஞ்சாங்கம், ராசி பலன், ஜாதகம், ஆன்மீகம் மற்றும் அன்றாடப் பயன்பாட்டுக் கருவிகளை ஒரே இடத்தில் எளிமையாகவும் வேகமாகவும் வழங்கும் நோக்கத்துடன் இந்த சித்திரை தமிழ் நாட்காட்டி செயலி உருவாக்கப்பட்டுள்ளது.',
            'Sithirai Tamil Calendar is built for Tamil families worldwide to bring traditional Tamil Calendar, Vakya / Thirukanitha Panchangam, Rasi Palan, Jathagam, devotional audio, and practical everyday tools together in one fast, clean, and easy-to-use app.'
          )}
        </p>

        <p className="text-xs sm:text-sm leading-relaxed text-stone-600 dark:text-[#B8ABA0]">
          {t(
            'செயலி குறித்த உங்கள் கருத்துகள், ஆலோசனைகள் அல்லது புதிய வசதிகளுக்கான கோரிக்கைகளை தொலைபேசி அல்லது வாட்ஸ்அப் வழியாகப் பகிரலாம்.',
            'For feedback, suggestions, or feature requests, feel free to reach out directly via phone or WhatsApp.'
          )}
        </p>
      </div>

      {/* App Features Built by Developer */}
      <div
        className={`grid gap-3 sm:gap-4 ${
          isCompactPhone ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {highlights.map((item) => (
          <div
            key={item.title}
            className="rounded-2xl bg-white dark:bg-[#171411] shadow-sm px-4 py-4 sm:px-5 sm:py-5 space-y-1.5"
          >
            <h3 className="text-sm sm:text-base font-bold text-[#6B0F1A] dark:text-[#F59E0B]">
              {item.title}
            </h3>
            <p className="text-xs sm:text-sm leading-relaxed text-stone-600 dark:text-[#DCD4CA]">
              {item.desc}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};
