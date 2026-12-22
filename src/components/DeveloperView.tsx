import React, { useState } from 'react';
import {
  Code2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Loader2,
  Mail,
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
export const DEVELOPER_EMAIL = 'vavaharmonic@gmail.com';

export const DEVELOPER_PROJECT_LINKS = [
  {
    label: 'tamilisaimazhai.vercel.app',
    href: 'https://tamilisaimazhai.vercel.app',
  },
  {
    label: 'sithiraitamilcalendar.ai.studio',
    href: 'https://sithiraitamilcalendar.ai.studio',
  },
  {
    label: 'kathaiulagam.vercel.app',
    href: 'https://kathaiulagam.vercel.app',
  },
] as const;

const TARIFF_PDF_DRIVE_ID = '1RaxpRzxiZ1NDX5hy2RaoQG9SCMxq6qWG';
const TARIFF_PDF_PREVIEW_URL = `https://drive.google.com/file/d/${TARIFF_PDF_DRIVE_ID}/preview`;
const TARIFF_PDF_VIEW_URL = `https://drive.google.com/file/d/${TARIFF_PDF_DRIVE_ID}/view`;
const TARIFF_PDF_DOWNLOAD_URL = `https://drive.google.com/uc?export=download&id=${TARIFF_PDF_DRIVE_ID}`;

export const DeveloperView: React.FC<DeveloperViewProps> = ({
  deviceView,
  onToast,
}) => {
  const { t } = useLanguage();
  const [photoSrc, setPhotoSrc] = useState(DEVELOPER_PHOTO_LOCAL);
  const [showPdfPreview, setShowPdfPreview] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(true);

  const isCompactPhone = deviceView === 'android-phone';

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
                alt="G. Sakthivel - App Developer"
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
                G. Sakthivel
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#FCD34D]">
                Visual Designer &amp; Web App Prototyper · Sithirai Tamil Calendar
              </p>
            </div>

            <div
              className={`flex flex-col ${
                isCompactPhone ? 'items-center' : 'items-center sm:items-start'
              } gap-1.5 text-xs sm:text-sm text-[#FDE8E8]/90`}
            >
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#F59E0B] shrink-0" />
                <span>Karaikal, Puducherry, India</span>
              </span>
              <a
                href={`tel:+${DEVELOPER_PHONE_RAW}`}
                onClick={() => triggerHaptic('light')}
                className="inline-flex items-center gap-1.5 font-semibold text-[#FDE68A] hover:text-white transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                <span>
                  Mobile No:{' '}
                  <span className="font-mono-tabular">{DEVELOPER_PHONE_DISPLAY}</span>
                </span>
              </a>
              <a
                href={`mailto:${DEVELOPER_EMAIL}`}
                onClick={() => triggerHaptic('light')}
                className="inline-flex items-center gap-1.5 font-medium text-[#FDE8E8]/90 hover:text-[#FCD34D] transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                <span>{DEVELOPER_EMAIL}</span>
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
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Tariff Details PDF Card */}
      <div className="rounded-2xl bg-white dark:bg-[#171411] shadow-md px-4 py-5 sm:px-6 sm:py-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#6B0F1A] to-[#430810] text-[#FCD34D] flex items-center justify-center shrink-0 shadow-sm">
              <FileText className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[#14110E] dark:text-[#F8F4EE] leading-tight">
                Tariff Details (PDF)
              </h2>
              <p className="text-xs text-stone-600 dark:text-[#B8ABA0] mt-0.5">
                Service &amp; advertisement tariff details sheet
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setShowPdfPreview((prev) => {
                  const next = !prev;
                  if (next) setPdfLoading(true);
                  return next;
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-white/10 dark:hover:bg-white/15 text-[#14110E] dark:text-[#F8F4EE] font-semibold text-xs px-3 py-2 active:scale-95 transition-all cursor-pointer"
            >
              {showPdfPreview ? (
                <EyeOff className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Eye className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{showPdfPreview ? 'Hide' : 'Preview'}</span>
            </button>

            <a
              href={TARIFF_PDF_VIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => triggerHaptic('light')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#6B0F1A] hover:bg-[#821625] text-[#FFF8F0] font-semibold text-xs px-3.5 py-2 shadow-sm active:scale-95 transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>Open PDF</span>
            </a>

            <a
              href={TARIFF_PDF_DOWNLOAD_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                triggerHaptic('light');
                onToast('Starting PDF download');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:from-[#FBBF24] hover:to-[#D97706] text-white font-bold text-xs px-3.5 py-2 shadow-sm active:scale-95 transition-all"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Download</span>
            </a>
          </div>
        </div>

        {showPdfPreview && (
          <div className="relative w-full rounded-xl overflow-hidden bg-stone-100 dark:bg-[#0B0907] shadow-inner">
            {pdfLoading && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-stone-100/90 dark:bg-[#0B0907]/90">
                <Loader2 className="w-6 h-6 animate-spin text-[#6B0F1A] dark:text-[#F59E0B]" />
                <span className="text-xs font-semibold text-stone-600 dark:text-[#DCD4CA]">
                  Loading Tariff Details PDF...
                </span>
              </div>
            )}
            <iframe
              src={TARIFF_PDF_PREVIEW_URL}
              title="Tariff Details PDF"
              onLoad={() => setPdfLoading(false)}
              allow="autoplay"
              className={`w-full ${
                isCompactPhone ? 'h-[480px]' : 'h-[520px] sm:h-[680px]'
              } border-0`}
            />
          </div>
        )}

        {/* Clickable Bottom Portfolio & Live App Links */}
        <div className="pt-3 border-t border-stone-200 dark:border-white/10 space-y-2.5">
          <p className="text-xs sm:text-[13px] text-stone-700 dark:text-[#DCD4CA] leading-relaxed">
            <span className="font-bold text-[#14110E] dark:text-white">G. Sakthivel</span>
            {' — Visual Designer & Web App Prototyper · Karaikal, Puducherry, India · '}
            <a
              href={`mailto:${DEVELOPER_EMAIL}`}
              onClick={() => triggerHaptic('light')}
              className="font-semibold text-[#6B0F1A] dark:text-[#FCD34D] hover:underline"
            >
              {DEVELOPER_EMAIL}
            </a>
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {DEVELOPER_PROJECT_LINKS.map((project) => (
              <a
                key={project.href}
                href={project.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerHaptic('light')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#6B0F1A]/10 hover:bg-[#6B0F1A] text-[#6B0F1A] hover:text-white dark:bg-[#F59E0B]/15 dark:hover:bg-[#F59E0B] dark:text-[#FCD34D] dark:hover:text-[#14110E] font-bold text-xs sm:text-[13px] px-3 py-2 transition-all active:scale-95"
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span>{project.label}</span>
                <ExternalLink className="w-3 h-3 opacity-80 shrink-0" />
              </a>
            ))}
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
