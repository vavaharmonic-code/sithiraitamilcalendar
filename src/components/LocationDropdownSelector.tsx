import React, { useMemo } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  TAMIL_DISTRICTS,
  type DistrictCityOption,
  type TamilDistrictEntry,
} from '../data/tamilNaduDistricts';

interface LocationDropdownSelectorProps {
  selectedDistrictId: string;
  selectedCityEn: string;
  disabled?: boolean;
  onSelectDistrict: (district: TamilDistrictEntry | null) => void;
  onSelectCity: (city: DistrictCityOption, district: TamilDistrictEntry) => void;
  districtSelectId?: string;
  citySelectId?: string;
}

export const LocationDropdownSelector: React.FC<LocationDropdownSelectorProps> = ({
  selectedDistrictId,
  selectedCityEn,
  disabled = false,
  onSelectDistrict,
  onSelectCity,
  districtSelectId = 'location-district-select',
  citySelectId = 'location-city-select',
}) => {
  const { isEn, t } = useLanguage();

  const groupedDistricts = useMemo(() => {
    const tnDistricts = TAMIL_DISTRICTS.filter((d) => d.regionType === 'district');
    const indiaRegions = TAMIL_DISTRICTS.filter(
      (d) => d.regionType === 'ut' || d.regionType === 'city'
    );
    const worldCountries = TAMIL_DISTRICTS.filter((d) => d.regionType === 'country');
    return { tnDistricts, indiaRegions, worldCountries };
  }, []);

  const activeDistrict = useMemo(
    () => TAMIL_DISTRICTS.find((d) => d.id === selectedDistrictId) ?? null,
    [selectedDistrictId]
  );

  const handleDistrictChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextId = e.target.value;
    if (!nextId) {
      onSelectDistrict(null);
      return;
    }
    const found = TAMIL_DISTRICTS.find((d) => d.id === nextId) ?? null;
    onSelectDistrict(found);
  };

  const handleCityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const cityKey = e.target.value;
    if (!activeDistrict || !cityKey) return;
    const foundCity = activeDistrict.cities.find((c) => c.en === cityKey);
    if (foundCity) {
      onSelectCity(foundCity, activeDistrict);
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full min-w-0 max-w-full">
      {/* District / Country Dropdown */}
      <div className="space-y-1 min-w-0 max-w-full">
        <label
          htmlFor={districtSelectId}
          className="block text-[11px] font-bold text-[#B8ABA0] dark:text-stone-600 truncate"
        >
          {t('மாவட்டம் / நாடு', 'District / Country')}
        </label>
        <div className="relative min-w-0 max-w-full overflow-hidden rounded-xl">
          <select
            id={districtSelectId}
            disabled={disabled}
            value={selectedDistrictId}
            onChange={handleDistrictChange}
            className="w-full min-w-0 max-w-full min-h-[42px] appearance-none rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] pl-3 pr-9 py-2 text-xs sm:text-sm font-semibold shadow-sm truncate focus:outline-none disabled:opacity-60 cursor-pointer"
          >
            <option value="">
              {t('-- மாவட்டம் / நாடு தேர்வு செய்க --', '-- Select District / Country --')}
            </option>
            <optgroup label={t('தமிழ்நாடு மாவட்டங்கள் (38)', 'Tamil Nadu Districts (38)')}>
              {groupedDistricts.tnDistricts.map((dist) => (
                <option key={dist.id} value={dist.id}>
                  {isEn ? dist.en : dist.ta}
                </option>
              ))}
            </optgroup>
            <optgroup label={t('புதுச்சேரி & இந்திய நகரங்கள்', 'Puducherry & India')}>
              {groupedDistricts.indiaRegions.map((dist) => (
                <option key={dist.id} value={dist.id}>
                  {isEn ? dist.en : dist.ta}
                </option>
              ))}
            </optgroup>
            <optgroup label={t('உலக நாடுகள் (தமிழர் பகுதிகள்)', 'World Countries (Tamil Diaspora)')}>
              {groupedDistricts.worldCountries.map((dist) => (
                <option key={dist.id} value={dist.id}>
                  {isEn ? dist.en : dist.ta}
                </option>
              ))}
            </optgroup>
          </select>
          <ChevronDown
            className="w-4 h-4 text-[#B8ABA0] dark:text-stone-500 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* City / Town Dropdown */}
      <div className="space-y-1 min-w-0 max-w-full">
        <label
          htmlFor={citySelectId}
          className="block text-[11px] font-bold text-[#B8ABA0] dark:text-stone-600 truncate"
        >
          {t('ஊர் / நகரம்', 'City / Town')}
        </label>
        <div className="relative min-w-0 max-w-full overflow-hidden rounded-xl">
          <select
            id={citySelectId}
            disabled={disabled || !activeDistrict}
            value={selectedCityEn}
            onChange={handleCityChange}
            className="w-full min-w-0 max-w-full min-h-[42px] appearance-none rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] pl-3 pr-9 py-2 text-xs sm:text-sm font-semibold shadow-sm truncate focus:outline-none disabled:opacity-55 cursor-pointer disabled:cursor-not-allowed"
          >
            {!activeDistrict ? (
              <option value="">
                {t('முதலில் மாவட்டம் / நாடு தேர்வு செய்க', 'Select district / country first')}
              </option>
            ) : (
              <>
                <option value="">
                  {t('-- ஊர் / நகரம் தேர்வு செய்க --', '-- Select City / Town --')}
                </option>
                {activeDistrict.cities.map((city) => (
                  <option key={city.en} value={city.en}>
                    {isEn ? city.en : city.ta}
                  </option>
                ))}
              </>
            )}
          </select>
          <ChevronDown
            className="w-4 h-4 text-[#B8ABA0] dark:text-stone-500 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
};
