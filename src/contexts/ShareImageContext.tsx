import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Share2,
  X,
} from 'lucide-react';
import { useLanguage } from './LanguageContext';
import { triggerHaptic } from '../utils/haptics';
import { shareTextOrCopy } from '../utils/share';
import {
  copyPngBlobToClipboard,
  downloadPngBlob,
  renderShareCardToPng,
  sharePngFileOrDownload,
  type RenderedPngResult,
  type ShareCardPayload,
} from '../utils/shareImage';

interface ShareImageContextValue {
  openShareImage: (payload: ShareCardPayload) => void;
}

const ShareImageContext = createContext<ShareImageContextValue>({
  openShareImage: () => {},
});

export function useShareImage(): ShareImageContextValue {
  return useContext(ShareImageContext);
}

interface ShareImageProviderProps {
  onToast: (msg: string) => void;
  children: React.ReactNode;
}

export const ShareImageProvider: React.FC<ShareImageProviderProps> = ({
  onToast,
  children,
}) => {
  const { lang, isEn, t } = useLanguage();
  const [payload, setPayload] = useState<ShareCardPayload | null>(null);
  const [rendered, setRendered] = useState<RenderedPngResult | null>(null);
  const [rendering, setRendering] = useState<boolean>(false);
  const [copiedImg, setCopiedImg] = useState<boolean>(false);

  // Keep latest callbacks in refs so parent live-clock re-renders never re-trigger PNG generation
  const onToastRef = React.useRef(onToast);
  const tRef = React.useRef(t);
  onToastRef.current = onToast;
  tRef.current = t;

  const openShareImage = useCallback((nextPayload: ShareCardPayload) => {
    triggerHaptic('light');
    setCopiedImg(false);
    setPayload(nextPayload);
  }, []);

  const handleClose = useCallback(() => {
    setPayload(null);
  }, []);

  useEffect(() => {
    if (!payload) {
      setRendered((prev) => {
        if (prev?.dataUrl) URL.revokeObjectURL(prev.dataUrl);
        return null;
      });
      setRendering(false);
      return;
    }

    let cancelled = false;
    setRendering(true);

    renderShareCardToPng(payload, lang)
      .then((res) => {
        if (cancelled) {
          URL.revokeObjectURL(res.dataUrl);
          return;
        }
        setRendered((prev) => {
          if (prev?.dataUrl) URL.revokeObjectURL(prev.dataUrl);
          return res;
        });
        setRendering(false);
      })
      .catch(() => {
        if (!cancelled) {
          setRendering(false);
          onToastRef.current(
            tRef.current(
              'PNG படம் உருவாக்க முடியவில்லை',
              'Could not generate PNG image'
            )
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [payload, lang]);

  useEffect(() => {
    if (!payload) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [payload, handleClose]);

  const handleSharePng = async () => {
    if (!rendered || !payload) return;
    triggerHaptic('medium');
    const result = await sharePngFileOrDownload(
      rendered.blob,
      rendered.filename,
      payload.title,
      payload.fallbackText
    );
    if (result === 'shared') {
      onToast(
        t('உயர்தர PNG படம் பகிரப்பட்டது', 'Lossless PNG image shared')
      );
    } else if (result === 'downloaded') {
      onToast(
        t(
          'உயர்தர PNG படம் பதிவிறக்கம் செய்யப்பட்டது',
          'Lossless PNG image downloaded'
        )
      );
    }
  };

  const handleDownloadPng = () => {
    if (!rendered) return;
    triggerHaptic('light');
    downloadPngBlob(rendered.blob, rendered.filename);
    onToast(
      t(
        'உயர்தர PNG படம் பதிவிறக்கம் செய்யப்பட்டது',
        'Lossless PNG image downloaded'
      )
    );
  };

  const handleCopyImage = async () => {
    if (!rendered) return;
    triggerHaptic('light');
    const ok = await copyPngBlobToClipboard(rendered.blob);
    if (ok) {
      setCopiedImg(true);
      window.setTimeout(() => setCopiedImg(false), 2000);
      onToast(
        t('PNG படம் கிளிப்போர்டில் நகலெடுக்கப்பட்டது', 'PNG image copied to clipboard')
      );
    } else {
      downloadPngBlob(rendered.blob, rendered.filename);
      onToast(
        t(
          'படம் நேரடியாக பதிவிறக்கம் செய்யப்பட்டது',
          'Image downloaded as lossless PNG'
        )
      );
    }
  };

  const handleCopyText = async () => {
    if (!payload) return;
    triggerHaptic('light');
    const outcome = await shareTextOrCopy(payload.title, payload.fallbackText);
    if (outcome === 'copied') {
      onToast(t('உரை நகலெடுக்கப்பட்டது', 'Text copied to clipboard'));
    } else if (outcome === 'shared') {
      onToast(t('விவரம் பகிரப்பட்டது', 'Details shared'));
    }
  };

  const contextValue = useMemo(() => ({ openShareImage }), [openShareImage]);

  return (
    <ShareImageContext.Provider value={contextValue}>
      {children}

      {payload && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-2.5 sm:p-4 bg-black/75 backdrop-blur-sm overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t('PNG படமாகப் பகிர்', 'Share as Lossless PNG')}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <div className="w-full max-w-xl max-h-[92dvh] rounded-2xl bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-2xl overflow-hidden flex flex-col">
            {/* Maroon Header */}
            <div className="bg-[#6B0F1A] text-[#FFF8F0] px-4 py-3 flex items-center justify-between gap-2.5 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#4E0B14] flex items-center justify-center shrink-0">
                  <ImageIcon className="w-4 h-4 text-[#FCD34D]" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold leading-snug truncate">
                    {t('PNG படமாகப் பகிர்', 'Share as PNG Image')}
                  </h3>
                  <p className="text-[11px] text-[#FDE8E8]/85 truncate">
                    {rendered
                      ? `${rendered.width} × ${rendered.height} px · ${t(
                          'தரம் குறையாத PNG',
                          'Lossless HD PNG'
                        )}`
                      : t('உயர்தர PNG படம் தயாராகிறது…', 'Generating lossless HD PNG…')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label={t('மூடு', 'Close')}
                className="w-9 h-9 rounded-xl bg-[#4E0B14] hover:bg-[#821625] text-[#FFF8F0] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable PNG Preview Area */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4 bg-[#100E0C] dark:bg-[#EAE6DF] flex items-start justify-center">
              {rendering || !rendered ? (
                <div className="w-full py-16 flex flex-col items-center justify-center gap-3 text-center">
                  <div className="w-10 h-10 rounded-full border-2 border-[#F59E0B]/30 border-t-[#F59E0B] animate-spin" />
                  <p className="text-xs font-medium text-[#DCD4CA] dark:text-stone-600">
                    {t(
                      'உயர்தர PNG படம் உருவாக்கப்படுகிறது…',
                      'Rendering crisp lossless PNG…'
                    )}
                  </p>
                </div>
              ) : (
                <img
                  src={rendered.dataUrl}
                  alt={payload.title}
                  className="w-full h-auto rounded-xl shadow-xl select-none"
                />
              )}
            </div>

            {/* Footer Action Buttons — Unified Orange Gradient Primary Actions */}
            <div className="p-3 sm:p-4 bg-[#171411] dark:bg-white border-t border-white/10 dark:border-stone-200 space-y-2 shrink-0">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!rendered || rendering}
                  onClick={() => void handleSharePng()}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 disabled:opacity-50 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                >
                  <Share2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {t('PNG பகிர்', 'Share PNG')}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={!rendered || rendering}
                  onClick={handleDownloadPng}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 disabled:opacity-50 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {t('PNG பதிவிறக்கு', 'Download PNG')}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!rendered || rendering}
                  onClick={() => void handleCopyImage()}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#24201C] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:hover:bg-[#E7E3DC] disabled:opacity-50 text-[#F8F4EE] dark:text-[#14110E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedImg ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600 shrink-0" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">
                    {copiedImg
                      ? t('நகலெடுக்கப்பட்டது', 'Copied')
                      : t('படம் நகலெடு', 'Copy PNG')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyText()}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#24201C] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:hover:bg-[#E7E3DC] text-[#F8F4EE] dark:text-[#14110E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {isEn ? 'Copy Text' : 'உரை நகலெடு'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ShareImageContext.Provider>
  );
};
