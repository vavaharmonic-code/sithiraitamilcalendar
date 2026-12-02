import React, { useEffect, useState } from 'react';
import { Bell, CalendarPlus, Plus, Trash2, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { computePanchangamForDate } from '../data/tamilAstrologyData';
import type { ScheduledPlan } from '../types/calendar';
import { downloadScheduledPlanIcs, requestPushPermission } from '../utils/notifications';
import { AlarmRealisticIcon, CalendarRealisticIcon } from './RealisticIcons';

interface DateScheduleModalProps {
  open: boolean;
  isoDate: string;
  plansForDate: ScheduledPlan[];
  startInForm?: boolean;
  onClose: () => void;
  onViewPanchangamOnly: () => void;
  onSavePlan: (plan: Omit<ScheduledPlan, 'id' | 'createdAt' | 'alarmFired'>) => void;
  onDeletePlan: (planId: string) => void;
  onToggleAlarm: (planId: string) => void;
  onToast?: (msg: string) => void;
}

export const DateScheduleModal: React.FC<DateScheduleModalProps> = ({
  open,
  isoDate,
  plansForDate,
  startInForm = false,
  onClose,
  onViewPanchangamOnly,
  onSavePlan,
  onDeletePlan,
  onToggleAlarm,
  onToast,
}) => {
  const { lang, isEn, t } = useLanguage();
  const [step, setStep] = useState<'ask' | 'form'>(startInForm ? 'form' : 'ask');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [alarmEnabled, setAlarmEnabled] = useState(true);
  const [alarmTime, setAlarmTime] = useState('07:00');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep(startInForm ? 'form' : 'ask');
    setTitle('');
    setNotes('');
    setAlarmEnabled(true);
    setAlarmTime('07:00');
    setErrorMsg(null);
  }, [open, isoDate, startInForm]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;

  const dayInfo = computePanchangamForDate(isoDate);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorMsg(
        t('திட்டம் அல்லது நிகழ்வின் பெயரை உள்ளிடவும்.', 'Please enter a plan or event title.')
      );
      return;
    }
    if (alarmEnabled) {
      await requestPushPermission();
    }
    onSavePlan({
      isoDate,
      title: cleanTitle,
      notes: notes.trim(),
      alarmTime,
      alarmEnabled,
    });
    setTitle('');
    setNotes('');
    setErrorMsg(null);
    setStep('ask');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#6B0F1A] text-[#FFF8F0] px-4 sm:px-5 py-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0">
              <CalendarRealisticIcon className="w-6 h-6" />
            </span>
            <div className="min-w-0">
              <h2 id="schedule-modal-title" className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug text-[#FCD34D] truncate">
                {isEn ? dayInfo.gregorianLabelEn : dayInfo.gregorianLabelTa}
              </h2>
              <p className="text-xs text-[#FDE8E8]/90 truncate">
                {isEn ? dayInfo.tamilYearEn : dayInfo.tamilYearTa} ·{' '}
                {isEn ? dayInfo.tamilMonthEn : dayInfo.tamilMonthTa} {dayInfo.tamilDay} ·{' '}
                <span className="font-bold text-white">
                  {isEn ? dayInfo.weekdayEn : dayInfo.weekdayTa}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('மூடு', 'Close')}
            className="w-9 h-9 rounded-full bg-[#4E0B14] text-[#FDE8E8] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto panchangam-scroll space-y-4">
          {step === 'ask' ? (
            <>
              <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                    <AlarmRealisticIcon className="w-6 h-6" />
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-bold text-[#F8F4EE] dark:text-[#14110E]">
                      {t(
                        'இந்தத் தேதியில் திட்டமிட விரும்புகிறீர்களா?',
                        'Would you like to schedule a plan on this date?'
                      )}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#B8ABA0] dark:text-stone-600">
                      {t(
                        'நிகழ்வைத் திட்டமிட்டு அலாரம் அமைத்தால், அந்தத் தேதி வரும்போது முகப்புத் திரையில் (Home Screen) தானாகத் தோன்றி நினைவூட்டும்.',
                        'Schedule an event with an alarm and it will automatically appear on your home screen on that date to remind you.'
                      )}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep('form')}
                    className="min-h-[46px] px-4 py-2 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white shadow-sm text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('ஆம், திட்டமிடு & அலாரம்', 'Yes, Schedule & Alarm')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onViewPanchangamOnly}
                    className="min-h-[46px] px-4 py-2 rounded-xl bg-[#171411] hover:bg-[#2E2823] text-stone-200 dark:bg-white dark:hover:bg-stone-100 dark:text-[#14110E] shadow-sm text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    {t('பஞ்சாங்கம் மட்டும் காண்க', 'View Panchangam Only')}
                  </button>
                </div>
              </div>

              {plansForDate.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-[#F59E0B] dark:text-amber-800">
                    {isEn
                      ? `Plans for this date (${plansForDate.length})`
                      : `இந்தத் தேதிக்கான திட்டங்கள் (${plansForDate.length})`}
                  </div>
                  <div className="space-y-2">
                    {plansForDate.map((plan) => (
                      <div
                        key={plan.id}
                        className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-3.5 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="text-sm font-bold text-[#F8F4EE] dark:text-[#14110E] break-words">
                            {plan.title}
                          </div>
                          {plan.notes && (
                            <p className="text-xs text-[#DCD4CA] dark:text-stone-700 break-words">
                              {plan.notes}
                            </p>
                          )}
                          <div className="flex items-center gap-2 pt-0.5">
                            <button
                              type="button"
                              onClick={() => onToggleAlarm(plan.id)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold font-mono-tabular shadow-sm cursor-pointer ${
                                plan.alarmEnabled
                                  ? 'bg-[#6B0F1A] text-[#FCD34D]'
                                  : 'bg-[#171411] text-stone-400 dark:bg-white dark:text-stone-500'
                              }`}
                            >
                              <Bell className="w-3.5 h-3.5" />
                              <span>
                                {plan.alarmEnabled
                                  ? isEn
                                    ? `Alarm: ${plan.alarmTime}`
                                    : `அலாரம்: ${plan.alarmTime}`
                                  : t('அலாரம் அணைப்பு', 'Alarm Off')}
                              </span>
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              downloadScheduledPlanIcs(plan, dayInfo, lang);
                              onToast?.(
                                t(
                                  'திட்டம் நாட்காட்டியில் (.ics) சேமிக்கப்பட்டது',
                                  'Plan exported to calendar (.ics)'
                                )
                              );
                            }}
                            title={t('சாதன நாட்காட்டியில் சேர் (.ics)', 'Add to device calendar (.ics)')}
                            aria-label={t('திட்டத்தை நாட்காட்டியில் சேர்', 'Add plan to calendar')}
                            className="w-9 h-9 rounded-full bg-[#171411] dark:bg-white text-[#F59E0B] hover:bg-[#312B26] dark:text-amber-700 dark:hover:bg-amber-50 shadow-sm flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <CalendarPlus className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePlan(plan.id)}
                            aria-label={t('திட்டத்தை நீக்கு', 'Delete plan')}
                            className="w-9 h-9 rounded-full bg-[#171411] dark:bg-white text-stone-300 hover:text-rose-400 dark:text-stone-600 dark:hover:text-rose-600 shadow-sm flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div>
                <label
                  htmlFor="schedule-title"
                  className="block text-xs font-semibold text-[#DCD4CA] dark:text-stone-700 mb-1.5"
                >
                  {t('திட்டம் / நிகழ்வு தலைப்பு *', 'Plan / Event Title *')}
                </label>
                <input
                  id="schedule-title"
                  type="text"
                  maxLength={120}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder={t(
                    'எ.கா: கோவில் வழிபாடு, குடும்ப விழா, பயணம்...',
                    'e.g., Temple Visit, Family Function, Travel...'
                  )}
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#24201C] text-sm text-[#F8F4EE] placeholder:text-stone-400 dark:bg-[#F3F1ED] dark:text-[#14110E] dark:placeholder:text-stone-500 shadow-sm focus:outline-none focus:shadow-md"
                  autoFocus
                />
              </div>

              <div>
                <label
                  htmlFor="schedule-notes"
                  className="block text-xs font-semibold text-[#DCD4CA] dark:text-stone-700 mb-1.5"
                >
                  {t('குறிப்பு (விருப்பம்)', 'Notes (Optional)')}
                </label>
                <textarea
                  id="schedule-notes"
                  rows={2}
                  maxLength={250}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t(
                    'முக்கிய விவரங்கள் அல்லது செய்ய வேண்டியவை...',
                    'Important details or things to remember...'
                  )}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#24201C] text-sm text-[#F8F4EE] placeholder:text-stone-400 dark:bg-[#F3F1ED] dark:text-[#14110E] dark:placeholder:text-stone-500 shadow-sm focus:outline-none focus:shadow-md resize-none"
                />
              </div>

              <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-3.5 space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                      <AlarmRealisticIcon className="w-5 h-5" />
                    </span>
                    <div>
                      <div className="text-xs sm:text-sm font-bold text-[#F8F4EE] dark:text-[#14110E]">
                        {t('இந்தத் தேதியில் அலாரம் அமை', 'Set Alarm for This Date')}
                      </div>
                      <div className="text-[11px] text-[#B8ABA0] dark:text-stone-600">
                        {t(
                          'அதே தேதியில் குறிப்பிட்ட நேரத்தில் நினைவூட்டும்',
                          'Reminds you at the chosen time on this date'
                        )}
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={alarmEnabled}
                    onChange={(e) => setAlarmEnabled(e.target.checked)}
                    className="w-5 h-5 accent-amber-500 shrink-0"
                  />
                </label>

                {alarmEnabled && (
                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10 dark:border-stone-200">
                    <label
                      htmlFor="schedule-alarm-time"
                      className="text-xs font-semibold text-[#DCD4CA] dark:text-stone-700"
                    >
                      {t('அலாரம் நேரம்', 'Alarm Time')}
                    </label>
                    <input
                      id="schedule-alarm-time"
                      type="time"
                      value={alarmTime}
                      onChange={(e) => setAlarmTime(e.target.value)}
                      className="min-h-[42px] px-3 rounded-xl bg-[#171411] text-sm font-mono-tabular font-semibold text-[#F59E0B] dark:bg-white dark:text-amber-700 shadow-sm"
                    />
                  </div>
                )}
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-rose-950/60 text-rose-200 dark:bg-rose-50 dark:text-rose-900 p-3 text-xs font-semibold">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    startInForm && plansForDate.length === 0 ? onClose() : setStep('ask')
                  }
                  className="min-h-[46px] px-4 rounded-xl bg-[#24201C] hover:bg-[#312B26] text-stone-200 dark:bg-[#F3F1ED] dark:hover:bg-stone-200 dark:text-[#14110E] shadow-sm text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  {startInForm && plansForDate.length === 0
                    ? t('ரத்து', 'Cancel')
                    : t('பின்செல்', 'Back')}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[46px] px-4 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white shadow-sm text-xs sm:text-sm font-bold cursor-pointer"
                >
                  {t('திட்டம் & அலாரம் சேமி', 'Save Plan & Alarm')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
