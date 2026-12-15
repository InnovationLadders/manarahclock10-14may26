import { Coordinates, CalculationMethod, PrayerTimes as AdhanPrayerTimes, Madhab, CalculationParameters } from 'adhan';
import { PrayerTimes, NextPrayer, Settings } from '../types';
import { getCorrectedTime } from './timeCorrection';

const makeCustomParams = (fajrAngle: number, ishaAngle: number, ishaInterval?: number, maghribAngle?: number): CalculationParameters => {
  const params = CalculationMethod.Other();
  params.fajrAngle = fajrAngle;
  params.ishaAngle = ishaAngle;
  if (ishaInterval !== undefined) params.ishaInterval = ishaInterval;
  if (maghribAngle !== undefined) params.maghribAngle = maghribAngle;
  return params;
};

export type AppScreenState = 'mainDisplay' | 'prayerInProgress' | 'postPrayerDhikr';

export interface ScreenStateInfo {
  state: AppScreenState;
  remainingTime?: number;
  currentPrayer?: string;
}

const getCalculationParams = (method: string) => {
  switch (method) {
    case 'UmmAlQura':
      return CalculationMethod.UmmAlQura();
    case 'MuslimWorldLeague':
      return CalculationMethod.MuslimWorldLeague();
    case 'Egyptian':
      return CalculationMethod.Egyptian();
    case 'Karachi':
      return CalculationMethod.Karachi();
    case 'NorthAmerica':
      return CalculationMethod.NorthAmerica();
    case 'Dubai':
      return CalculationMethod.Dubai();
    case 'Kuwait':
      return CalculationMethod.Kuwait();
    case 'Qatar':
      return CalculationMethod.Qatar();
    case 'Singapore':
      return CalculationMethod.Singapore();
    case 'Turkey':
      return CalculationMethod.Turkey();
    case 'Tehran':
      return CalculationMethod.Tehran();
    case 'MoonsightingCommittee':
      return CalculationMethod.MoonsightingCommittee();
    case 'Gulf':
      return makeCustomParams(19.5, 0, 90);
    case 'France':
      return makeCustomParams(12, 12);
    case 'Russia':
      return makeCustomParams(16, 15);
    case 'Tunisia':
      return makeCustomParams(18, 18);
    case 'Algeria':
      return makeCustomParams(18, 17);
    case 'Morocco':
      return makeCustomParams(19, 17);
    case 'Portugal':
      return makeCustomParams(18, 0, 77);
    case 'Jordan':
      return makeCustomParams(18, 18);
    case 'Jakim':
      return makeCustomParams(20, 18);
    case 'Kemenag':
      return makeCustomParams(20, 18);
    default:
      return CalculationMethod.MuslimWorldLeague();
  }
};

export const calculatePrayerTimes = (settings: Settings, date?: Date): PrayerTimes => {
  const coordinates = new Coordinates(settings.location.latitude, settings.location.longitude);
  const calcDate = date || getCorrectedTime();

  const params = getCalculationParams(settings.calculationMethod);
  params.madhab = settings.madhab === 'Hanafi' ? Madhab.Hanafi : Madhab.Shafi;

  const prayerTimes = new AdhanPrayerTimes(coordinates, calcDate, params);

  return {
    fajr: new Date(prayerTimes.fajr.getTime() + settings.prayerTimeAdjustments.fajr * 60000),
    sunrise: prayerTimes.sunrise,
    dhuhr: new Date(prayerTimes.dhuhr.getTime() + settings.prayerTimeAdjustments.dhuhr * 60000),
    asr: new Date(prayerTimes.asr.getTime() + settings.prayerTimeAdjustments.asr * 60000),
    maghrib: new Date(prayerTimes.maghrib.getTime() + settings.prayerTimeAdjustments.maghrib * 60000),
    isha: new Date(prayerTimes.isha.getTime() + settings.prayerTimeAdjustments.isha * 60000)
  };
};

const getMaghribForDate = (settings: Settings, date: Date): Date => {
  const coords = new Coordinates(settings.location.latitude, settings.location.longitude);
  const params = getCalculationParams(settings.calculationMethod);
  params.madhab = settings.madhab === 'Hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  const times = new AdhanPrayerTimes(coords, date, params);
  return new Date(times.maghrib.getTime() + settings.prayerTimeAdjustments.maghrib * 60000);
};

export const isFridayActive = (now: Date, settings: Settings): boolean => {
  if (!settings.fridaySettings?.enabled) return false;

  const day = now.getDay();

  if (day === 5) {
    const fridayMaghrib = getMaghribForDate(settings, now);
    return now.getTime() < fridayMaghrib.getTime();
  }

  if (day === 4) {
    const thursdayMaghrib = getMaghribForDate(settings, now);
    return now.getTime() >= thursdayMaghrib.getTime();
  }

  return false;
};

export const getEffectiveSettings = (settings: Settings, now: Date): { settings: Settings; isFriday: boolean; fridayDate: Date | null } => {
  if (!isFridayActive(now, settings)) {
    return { settings, isFriday: false, fridayDate: null };
  }

  const fridayDate = now.getDay() === 5 ? new Date(now) : new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const friday = settings.fridaySettings;

  return {
    settings: {
      ...settings,
      prayerTimeAdjustments: {
        ...settings.prayerTimeAdjustments,
        dhuhr: friday.firstAdhanAdjustment
      },
      iqamahDelays: {
        ...settings.iqamahDelays,
        dhuhr: friday.secondAdhanGap
      },
      prayerDuration: {
        ...settings.prayerDuration,
        dhuhr: friday.prayerDuration
      }
    },
    isFriday: true,
    fridayDate
  };
};

export const getNextPrayer = (prayerTimes: PrayerTimes, settings: Settings, isFriday: boolean = false): NextPrayer | null => {
  const now = getCorrectedTime();
  const prayers = [
    { name: 'الفجر', time: prayerTimes.fajr, delay: settings.iqamahDelays.fajr },
    { name: 'الشروق', time: prayerTimes.sunrise, delay: settings.iqamahDelays.sunrise },
    { name: isFriday ? 'الجمعة' : 'الظهر', time: prayerTimes.dhuhr, delay: settings.iqamahDelays.dhuhr },
    { name: 'العصر', time: prayerTimes.asr, delay: settings.iqamahDelays.asr },
    { name: 'المغرب', time: prayerTimes.maghrib, delay: settings.iqamahDelays.maghrib },
    { name: 'العشاء', time: prayerTimes.isha, delay: settings.iqamahDelays.isha }
  ];

  for (const prayer of prayers) {
    const iqamahTime = new Date(prayer.time.getTime() + prayer.delay * 60000);

    if (prayer.time > now) {
      return {
        name: prayer.name,
        time: prayer.time,
        iqamahTime,
        isIqamah: false
      };
    }

    if (iqamahTime > now) {
      return {
        name: prayer.name,
        time: prayer.time,
        iqamahTime,
        isIqamah: true
      };
    }
  }

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowCoordinates = new Coordinates(settings.location.latitude, settings.location.longitude);

  const params = getCalculationParams(settings.calculationMethod);
  params.madhab = settings.madhab === 'Hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  const tomorrowPrayerTimes = new AdhanPrayerTimes(tomorrowCoordinates, tomorrow, params);

  return {
    name: 'الفجر',
    time: tomorrowPrayerTimes.fajr,
    iqamahTime: new Date(tomorrowPrayerTimes.fajr.getTime() + settings.iqamahDelays.fajr * 60000),
    isIqamah: false
  };
};

export const getNextPrayerHighlight = (prayerTimes: PrayerTimes, settings: Settings, isFriday: boolean = false): string | null => {
  const now = getCorrectedTime();
  const prayers = [
    { name: 'الفجر', time: prayerTimes.fajr, delay: settings.iqamahDelays.fajr, duration: settings.prayerDuration.fajr },
    { name: 'الشروق', time: prayerTimes.sunrise, delay: settings.iqamahDelays.sunrise, duration: settings.prayerDuration.sunrise },
    { name: isFriday ? 'الجمعة' : 'الظهر', time: prayerTimes.dhuhr, delay: settings.iqamahDelays.dhuhr, duration: settings.prayerDuration.dhuhr },
    { name: 'العصر', time: prayerTimes.asr, delay: settings.iqamahDelays.asr, duration: settings.prayerDuration.asr },
    { name: 'المغرب', time: prayerTimes.maghrib, delay: settings.iqamahDelays.maghrib, duration: settings.prayerDuration.maghrib },
    { name: 'العشاء', time: prayerTimes.isha, delay: settings.iqamahDelays.isha, duration: settings.prayerDuration.isha }
  ];

  const withPeriodEnd = prayers.map(prayer => ({
    ...prayer,
    iqamahTime: new Date(prayer.time.getTime() + prayer.delay * 60000),
    periodEnd: new Date(prayer.time.getTime() + (prayer.delay + prayer.duration) * 60000)
  }));

  // الشروق ليست صلاة: تُتخطى دائماً عند اختيار الصلاة المميزة
  const highlightable = withPeriodEnd.filter(p => p.name !== 'الشروق');

  // الصلاة المميزة هي أول صلاة فعلية لم تنتهِ فترتها بعد
  for (const prayer of highlightable) {
    if (prayer.periodEnd > now) {
      return prayer.name;
    }
  }

  return null;
};

export const formatTime = (date: Date, timezone?: string): string => {
  // تقريب الثواني للأعلى إلى أقرب دقيقة ليطابق العرض المواقع المعتمدة
  // (12:18:47 تُعرض 12:19 بدل 12:18)
  const rounded = new Date(Math.ceil(date.getTime() / 60000) * 60000);
  const options: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  };
  if (timezone) {
    options.timeZone = timezone;
  }
  const timeString = rounded.toLocaleTimeString('en-US', options);

  return timeString.replace(/\s*(AM|PM)$/g, '');
};

export const formatCountdown = (targetTime: Date): string => {
  const now = getCorrectedTime();
  const diff = targetTime.getTime() - now.getTime();

  if (diff <= 0) return '00:00:00';

  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);

  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

export const getScreenState = (prayerTimes: PrayerTimes, settings: Settings, isFriday: boolean = false): ScreenStateInfo => {
  const now = getCorrectedTime();
  const prayers = [
    { name: 'fajr', arabicName: 'الفجر', time: prayerTimes.fajr, delay: settings.iqamahDelays.fajr, duration: settings.prayerDuration.fajr },
    { name: 'sunrise', arabicName: 'الشروق', time: prayerTimes.sunrise, delay: settings.iqamahDelays.sunrise, duration: settings.prayerDuration.sunrise },
    { name: 'dhuhr', arabicName: isFriday ? 'الجمعة' : 'الظهر', time: prayerTimes.dhuhr, delay: settings.iqamahDelays.dhuhr, duration: settings.prayerDuration.dhuhr },
    { name: 'asr', arabicName: 'العصر', time: prayerTimes.asr, delay: settings.iqamahDelays.asr, duration: settings.prayerDuration.asr },
    { name: 'maghrib', arabicName: 'المغرب', time: prayerTimes.maghrib, delay: settings.iqamahDelays.maghrib, duration: settings.prayerDuration.maghrib },
    { name: 'isha', arabicName: 'العشاء', time: prayerTimes.isha, delay: settings.iqamahDelays.isha, duration: settings.prayerDuration.isha }
  ];

  for (const prayer of prayers) {
    const iqamahTime = new Date(prayer.time.getTime() + prayer.delay * 60000);
    const prayerEndTime = new Date(iqamahTime.getTime() + prayer.duration * 60000);
    const dhikrEndTime = new Date(prayerEndTime.getTime() + settings.postPrayerDhikrDuration * 60000);

    if (settings.enablePrayerInProgressScreen && now >= iqamahTime && now < prayerEndTime) {
      const remainingTime = Math.ceil((prayerEndTime.getTime() - now.getTime()) / 1000);
      return {
        state: 'prayerInProgress',
        remainingTime,
        currentPrayer: prayer.arabicName
      };
    }

    if (settings.enablePostPrayerDhikrScreen && now >= prayerEndTime && now < dhikrEndTime) {
      const remainingTime = Math.ceil((dhikrEndTime.getTime() - now.getTime()) / 1000);
      return {
        state: 'postPrayerDhikr',
        remainingTime,
        currentPrayer: prayer.arabicName
      };
    }
  }

  return {
    state: 'mainDisplay'
  };
};

const getHijriDateUmmAlQura = (timezone?: string): string => {
  const date = getCorrectedTime();
  try {
    const options: Intl.DateTimeFormatOptions = {
      calendar: 'islamic-umalqura',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    };
    if (timezone) options.timeZone = timezone;
    const formatted = date.toLocaleDateString('ar-SA', options);
    return formatted.includes('هـ') ? formatted : `${formatted} هـ`;
  } catch (error) {
    return getHijriDateManual();
  }
};

const getHijriDateManual = (): string => {
  const today = getCorrectedTime();

  const referenceGregorian = new Date(2000, 0, 1);
  const referenceHijriYear = 1420;
  const referenceHijriMonth = 9;
  const referenceHijriDay = 24;

  const daysDiff = Math.floor((today.getTime() - referenceGregorian.getTime()) / (1000 * 60 * 60 * 24));

  let totalHijriDays = 0;

  for (let year = 1; year < referenceHijriYear; year++) {
    totalHijriDays += isHijriLeapYear(year) ? 355 : 354;
  }

  for (let month = 1; month < referenceHijriMonth; month++) {
    totalHijriDays += getHijriMonthLength(month, referenceHijriYear);
  }

  totalHijriDays += referenceHijriDay;

  totalHijriDays += daysDiff + 1;

  let hijriYear = 1;
  let remainingDays = totalHijriDays;

  while (true) {
    const daysInYear = isHijriLeapYear(hijriYear) ? 355 : 354;
    if (remainingDays <= daysInYear) break;
    remainingDays -= daysInYear;
    hijriYear++;
  }

  let hijriMonth = 1;
  while (hijriMonth <= 12) {
    const daysInMonth = getHijriMonthLength(hijriMonth, hijriYear);
    if (remainingDays <= daysInMonth) break;
    remainingDays -= daysInMonth;
    hijriMonth++;
  }

  const hijriDay = remainingDays;
  const hijriMonths = [
    'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
    'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'
  ];

  return `${hijriDay} ${hijriMonths[hijriMonth - 1]} ${hijriYear} هـ`;
};

export const getHijriDate = (timezone?: string): string => {
  return getHijriDateUmmAlQura(timezone);
};

const isHijriLeapYear = (year: number): boolean => {
  const cycle = year % 30;
  const leapYears = [2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29];
  return leapYears.includes(cycle === 0 ? 30 : cycle);
};

const getHijriMonthLength = (month: number, year: number): number => {
  if (month % 2 === 1) {
    return 30;
  } else if (month === 12 && isHijriLeapYear(year)) {
    return 30;
  } else {
    return 29;
  }
};

export const getGregorianDate = (timezone?: string): string => {
  const date = getCorrectedTime();
  const options: Intl.DateTimeFormatOptions = {
    calendar: 'gregory',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short'
  };
  if (timezone) options.timeZone = timezone;
  return date.toLocaleDateString('ar-SA', options);
};

export const formatCurrentTime = (timezone?: string): string => {
  const date = getCorrectedTime();
  const options: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  };
  if (timezone) options.timeZone = timezone;
  return date.toLocaleTimeString('en-US', options);
};

export const getDateInTimezone = (timezone?: string): Date => {
  const now = getCorrectedTime();
  if (!timezone) return now;
  const tzTime = now.toLocaleString('en-US', { timeZone: timezone });
  return new Date(tzTime);
};
