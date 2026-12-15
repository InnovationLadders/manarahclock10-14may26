import React from 'react';
import { PrayerTimes, Settings } from '../types';
import { formatTime, getNextPrayerHighlight } from '../utils/prayerCalculations';

const hexToRgba = (hex: string, alpha: number): string => {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return hex;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

interface PrayerTimesBarProps {
  prayerTimes: PrayerTimes;
  settings: Settings;
  isLargeDisplay?: boolean;
  isVerticalLayout?: boolean;
  isFriday?: boolean;
}

const PrayerTimesBar: React.FC<PrayerTimesBarProps> = ({ prayerTimes, settings, isLargeDisplay = false, isVerticalLayout = false, isFriday = false }) => {
  const prayers = [
    { name: 'الفجر', time: prayerTimes.fajr, delay: settings.iqamahDelays.fajr },
    { name: 'الشروق', time: prayerTimes.sunrise, delay: settings.iqamahDelays.sunrise },
    { name: isFriday ? 'الجمعة' : 'الظهر', time: prayerTimes.dhuhr, delay: settings.iqamahDelays.dhuhr },
    { name: 'العصر', time: prayerTimes.asr, delay: settings.iqamahDelays.asr },
    { name: 'المغرب', time: prayerTimes.maghrib, delay: settings.iqamahDelays.maghrib },
    { name: 'العشاء', time: prayerTimes.isha, delay: settings.iqamahDelays.isha }
  ];

  const highlightedName = getNextPrayerHighlight(prayerTimes, settings, isFriday);
  const highlightColor = settings.colors.nextPrayerHighlight || '#ffd54f';

  if (isVerticalLayout) {
    return (
      <div>
        <div className="px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-8">
          {/* رؤوس الأعمدة */}
          <div className="grid grid-cols-3 gap-x-8 md:gap-x-12 lg:gap-x-16 mb-3 md:mb-4 lg:mb-5">
            <div className="text-right">
              <h3 
                className="font-bold drop-shadow-lg"
                style={{ 
                  fontFamily: `${settings.fontSettings.prayerNames.fontFamily}, serif`,
                  fontWeight: settings.fontSettings.prayerNames.fontWeight,
                  fontSize: 'clamp(1.7rem, 4.2vw, 2.8rem)',
                  color: settings.colors.prayerNamesBar
                }}
              >
                الصلاة
              </h3>
            </div>
            <div className="text-center">
              <h3 
                className="font-bold drop-shadow-lg"
                style={{ 
                  fontFamily: `${settings.fontSettings.prayerNames.fontFamily}, serif`,
                  fontWeight: settings.fontSettings.prayerNames.fontWeight,
                  fontSize: 'clamp(1.7rem, 4.2vw, 2.8rem)',
                  color: settings.colors.adhanTimes
                }}
              >
                الأذان
              </h3>
            </div>
            <div className="text-center">
              <h3 
                className="font-bold drop-shadow-lg"
                style={{ 
                  fontFamily: `${settings.fontSettings.prayerNames.fontFamily}, serif`,
                  fontWeight: settings.fontSettings.prayerNames.fontWeight,
                  fontSize: 'clamp(1.7rem, 4.2vw, 2.8rem)',
                  color: settings.colors.iqamahTimes
                }}
              >
                الإقامة
              </h3>
            </div>
          </div>
          
          {/* صفوف الصلوات */}
          <div className="space-y-1.5 md:space-y-2 lg:space-y-3">
            {prayers.map((prayer) => {
            const iqamahTime = new Date(prayer.time.getTime() + prayer.delay * 60000);
            const isHighlighted = prayer.name === highlightedName;
            const rowColor = isHighlighted ? highlightColor : settings.colors.prayerNamesBar;
            const adhanColor = isHighlighted ? highlightColor : settings.colors.adhanTimes;
            const iqamahColor = isHighlighted ? highlightColor : settings.colors.iqamahTimes;

            return (
              <div key={prayer.name} className="grid grid-cols-3 gap-x-8 md:gap-x-12 lg:gap-x-16 items-center rounded-lg px-3 py-1 -mx-3" style={isHighlighted ? { backgroundColor: hexToRgba(highlightColor, 0.15) } : undefined}>
                  {/* اسم الصلاة */}
                  <div className="text-right">
                    <h4 
                      className="font-bold drop-shadow-lg"
                      style={{ 
                        fontFamily: `${settings.fontSettings.prayerNames.fontFamily}, serif`,
                  fontWeight: settings.fontSettings.prayerNames.fontWeight,
                        fontSize: 'clamp(2.1rem, 5.6vw, 3.5rem)',
                        color: rowColor
                      }}
                    >
                      {prayer.name}
                    </h4>
                  </div>
                  
                  {/* وقت الأذان */}
                  <div className="text-center">
                    <div 
                      className="drop-shadow-lg"
                      style={{ 
                        fontFamily: `${settings.fontSettings.prayerTimes.fontFamily}, sans-serif`,
                        fontWeight: settings.fontSettings.prayerTimes.fontWeight,
                        fontSize: 'clamp(1.7rem, 4.2vw, 2.8rem)',
                        color: adhanColor
                      }}
                    >
                      {formatTime(prayer.time, settings.location.timezone)}
                    </div>
                  </div>
                  
                  {/* وقت الإقامة */}
                  <div className="text-center">
                    <div 
                      className="drop-shadow-lg"
                      style={{ 
                        fontFamily: `${settings.fontSettings.prayerTimes.fontFamily}, sans-serif`,
                        fontWeight: settings.fontSettings.prayerTimes.fontWeight,
                        fontSize: 'clamp(1.7rem, 4.2vw, 2.8rem)',
                        color: iqamahColor
                      }}
                    >
                      {formatTime(iqamahTime, settings.location.timezone)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className={`grid grid-cols-6 gap-2 md:gap-3 lg:gap-4 px-4 md:px-6 lg:px-8 ${
        isLargeDisplay ? 'py-8 md:py-12 lg:py-16' : 'py-3 md:py-4 lg:py-6'
      }`}>
        {prayers.map((prayer) => {
          const iqamahTime = new Date(prayer.time.getTime() + prayer.delay * 60000);
          const isHighlighted = prayer.name === highlightedName;
          const nameColor = isHighlighted ? highlightColor : settings.colors.prayerNamesBar;
          const adhanColor = isHighlighted ? highlightColor : settings.colors.adhanTimes;
          const iqamahColor = isHighlighted ? highlightColor : settings.colors.iqamahTimes;

          return (
            <div key={prayer.name} className="text-center rounded-lg" style={isHighlighted ? { backgroundColor: hexToRgba(highlightColor, 0.15) } : undefined}>
              <h3 
                className={`font-bold drop-shadow-lg ${isLargeDisplay ? 'mb-3 md:mb-4 lg:mb-6' : 'mb-1 md:mb-2 lg:mb-3'}`}
                style={{ 
                  fontFamily: `${settings.fontSettings.prayerNames.fontFamily}, serif`,
                  fontWeight: settings.fontSettings.prayerNames.fontWeight,
                  fontSize: isLargeDisplay
                    ? 'clamp(2rem, 4vw, 4rem)'
                    : 'clamp(1rem, 2vw, 2.5rem)',
                  color: nameColor
                }}
              >
                {prayer.name}
              </h3>
              <div className={`${isLargeDisplay ? 'space-y-2 md:space-y-3 lg:space-y-4' : 'space-y-1 md:space-y-2'}`}>
                <div 
                  className="drop-shadow-lg"
                  style={{ 
                    fontFamily: `${settings.fontSettings.prayerTimes.fontFamily}, sans-serif`,
                    fontWeight: settings.fontSettings.prayerTimes.fontWeight,
                    fontSize: isLargeDisplay
                      ? 'clamp(1.5rem, 3vw, 3rem)'
                      : 'clamp(0.8rem, 1.5vw, 1.8rem)',
                    color: adhanColor
                  }}
                >
                  {formatTime(prayer.time, settings.location.timezone)}
                </div>
                <div 
                  className="drop-shadow-lg"
                  style={{ 
                    fontFamily: `${settings.fontSettings.prayerTimes.fontFamily}, sans-serif`,
                    fontWeight: settings.fontSettings.prayerTimes.fontWeight,
                    fontSize: isLargeDisplay
                      ? 'clamp(1.5rem, 3vw, 3rem)'
                      : 'clamp(0.8rem, 1.5vw, 1.8rem)',
                    color: iqamahColor
                  }}
                >
                  {formatTime(iqamahTime, settings.location.timezone)}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PrayerTimesBar;