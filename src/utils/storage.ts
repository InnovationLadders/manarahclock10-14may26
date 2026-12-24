import { User } from 'firebase/auth';
import { createUserWithEmailAndPassword, updatePassword } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage, auth } from '../firebase';
import { Settings } from '../types';

const STORAGE_KEY = 'mosque_display_settings';
const MOSQUE_SETTINGS_PREFIX = 'mosque_settings_';

// الإعدادات الافتراضية
export const DEFAULT_SETTINGS: Settings = {
  mosqueName: 'مسجد الهدى',
  location: {
    latitude: 24.7136,
    longitude: 46.6753,
    city: 'الرياض',
    country: 'المملكة العربية السعودية',
    timezone: 'Asia/Riyadh'
  },
  calculationMethod: 'UmmAlQura',
  madhab: 'Shafi',
  backgrounds: [
    {
      id: 'default-v',
      url: '/backgrounds/V.jpg',
      type: 'image',
      name: 'خلفية عمودية',
      objectFit: 'fill',
      objectPosition: 'center'
    },
    {
      id: 'default-h',
      url: '/backgrounds/H.jpg',
      type: 'image',
      name: 'خلفية أفقية',
      objectFit: 'fill',
      objectPosition: 'center'
    }
  ],
  rotateBackgrounds: false,
  rotationInterval: 30, // 30 ثانية
  selectedBackgroundId: null,
  displayMode: 'portrait',
  screenType: 'prayerTimes',
  fontSettings: {
    mosqueName: {
      fontFamily: 'Amiri',
      fontWeight: '900'
    },
    mainTime: {
      fontFamily: 'Amiri',
      fontWeight: '900'
    },
    gregorianDate: {
      fontFamily: 'Amiri',
      fontWeight: '400'
    },
    hijriDate: {
      fontFamily: 'Amiri',
      fontWeight: '600'
    },
    prayerTimes: {
      fontFamily: 'Amiri',
      fontWeight: '900'
    },
    prayerNames: {
      fontFamily: 'Amiri',
      fontWeight: '600'
    },
    countdown: {
      fontFamily: 'Amiri',
      fontWeight: '700'
    },
    duasFontSize: 50,
    duasFontFamily: 'Amiri',
    duasFontWeight: '400',
    autoAdjustDuasFontSize: true,
    announcementsFontSize: 48,
    announcementsFontFamily: 'Amiri',
    announcementsFontWeight: '500',
    autoAdjustAnnouncementsFontSize: true,
    postPrayerDhikrFontSize: 35,
    postPrayerDhikrFontFamily: 'Amiri',
    postPrayerDhikrFontWeight: '400',
    autoAdjustPostPrayerDhikrFontSize: true,
  },
  colors: {
    mosqueName: '#ffffff',
    mainTime: '#ffffff',
    gregorianDate: '#ffffff',
    hijriDate: '#fafafa',
    countdownType: '#fcfcfc',
    prayerName: '#ffffff',
    countdownTimer: '#fcfbf8',
    prayerNamesBar: '#ffffff',
    adhanTimes: '#f9fafa',
    iqamahTimes: '#ffffff',
    duasTitle: '#ffffff',
    duasText: '#ffffff',
    announcementsTitle: '#b8860b',
    announcementsText: '#b8860b',
    nextPrayerHighlight: '#ffd54f'
  },
  layout: {
    mosqueName: {
      xOffset: 0,
      yOffset: 7,
      scale: 1.7
    },
    mainTime: {
      xOffset: 0,
      yOffset: 0,
      scale: 1
    },
    gregorianHijriDate: {
      xOffset: 0,
      yOffset: -35,
      scale: 1
    },
    mainClock: {
      xOffset: 0,
      yOffset: 0,
      scale: 1
    },
    countdownCircle: {
      xOffset: 0,
      yOffset: -3,
      scale: 1
    },
    duasPanel: {
      xOffset: 0,
      yOffset: 0,
      scale: 1
    },
    announcementsPanel: {
      xOffset: 0,
      yOffset: 0,
      scale: 1
    },
    prayerTimesBar: {
      xOffset: 0,
      yOffset: 0,
      scale: 1
    }
  },
  iqamahDelays: {
    fajr: 25,
    sunrise: 0,
    dhuhr: 20,
    asr: 20,
    maghrib: 10,
    isha: 20
  },
  prayerTimeAdjustments: {
    fajr: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0
  },
  duas: [
    'ربنا آتنا في الدنيا حسنة وفي الآخرة حسنة وقنا عذاب النار',
    'اللهم أعني على ذكرك وشكرك وحسن عبادتك',
    'سبحان الله وبحمده سبحان الله العظيم',
    'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير',
    'اللهم صل وسلم على نبينا محمد وعلى آله وصحبه أجمعين',
    'لا حول ولا قوة إلا بالله'
  ],
  announcements: [
    'يُرجى إغلاق الهواتف أو وضعها على الوضع الصامت',
    'تجنب الأحاديث الجانبية المرتفعة للحفاظ على خشوع المصلين',
    'يُستحب الحضور إلى المسجد بملابس نظيفة ورائحة طيبة',
    'الحرص على إتمام الصفوف الأولى فالأولى'
  ],
  enablePrayerInProgressScreen: true,
  prayerDuration: {
    fajr: 10,
    sunrise: 0,
    dhuhr: 10,
    asr: 10,
    maghrib: 10,
    isha: 10
  },
  enablePostPrayerDhikrScreen: true,
  postPrayerDhikrDuration: 5,
  oneTimeDefaultsApplied: { amiriFont: true, darkYellowAds: true, safetyMinute: true },
  postPrayerDhikrText: `أستغفر الله (3) مرات.
اللهم أنت السلام، ومنكَ السلام، تباركتَ يا ذا الجلالِ والإكرام.
لا إله إلا الله وحده لا شريك له، له الملك، وله الحمد، وهو على كل شيء قدير.
لا حول ولا قوة إلا بالله، لا إله إلا الله، ولا نعبد إلا إياه، له النعمة، وله الفضل، وله الثناء الحسن.
لا إله إلا الله، مخلصين له الدين ولو كره الكافرون.
اللهم لا مانع لما أعطيتَ، ولا معطي لما منعتَ، ولا ينفع ذا الجَدِّ منك الجَد.
سبحان الله (33) مرة، الحمد لله (33) مرة، الله أكبر (33) مرة، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد، وهو على كل شيء قدير.
اللهم أعني على ذكرك وشكرك وحسن عبادتك.
قراءة آية الكرسي.
قراءة سورة الإخلاص والمعوذتين (مرة واحدة إلا بعد الفجر والمغرب (3) مرات).
بعد الفجر والمغرب: لا إله إلا الله وحده لا شريك له، له الملك وله الحمد، يُحيي ويُميت، وهو على كل شيء قدير. (10) مرات.
`,
  postPrayerDhikrScreenHeight: 75,
  showDuasPanel: true,
  showAnnouncementsPanel: true,
  fridaySettings: {
    enabled: false,
    firstAdhanAdjustment: 0,
    secondAdhanGap: 15,
    prayerDuration: 30
  }
};

// دالة مساعدة لدمج الكائنات بعمق
const deepMerge = (target: any, source: any): any => {
  const result = { ...target };
  
  for (const key in source) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      result[key] = deepMerge(target[key] || {}, source[key]);
    } else {
      result[key] = source[key];
    }
  }
  
  return result;
};

// قواعد تُطبّق مرة واحدة على المساجد الحالية: خط أميري، الأصفر الغامق للإعلانات،
// والدقيقة الاحتياطية على أوقات الظهر والعصر والمغرب والعشاء
// تُقرأ العلامة من الإعدادات المحفوظة (قبل الدمج مع الافتراضيات) حتى لا تُعبّأ من الافتراضيات
const applyOneTimeDefaults = (s: Settings, raw: any): Settings => {
  const flags = raw?.oneTimeDefaultsApplied ?? {};
  if (flags.amiriFont && flags.darkYellowAds && flags.safetyMinute) return s;

  const result: Settings = { ...s };
  if (!flags.amiriFont) {
    result.fontSettings = {
      ...result.fontSettings,
      mosqueName: { ...result.fontSettings.mosqueName, fontFamily: 'Amiri' },
      mainTime: { ...result.fontSettings.mainTime, fontFamily: 'Amiri' },
      gregorianDate: { ...result.fontSettings.gregorianDate, fontFamily: 'Amiri' },
      hijriDate: { ...result.fontSettings.hijriDate, fontFamily: 'Amiri' },
      prayerTimes: { ...result.fontSettings.prayerTimes, fontFamily: 'Amiri' },
      prayerNames: { ...result.fontSettings.prayerNames, fontFamily: 'Amiri' },
      countdown: { ...result.fontSettings.countdown, fontFamily: 'Amiri' },
      duasFontFamily: 'Amiri',
      announcementsFontFamily: 'Amiri',
      postPrayerDhikrFontFamily: 'Amiri',
    };
  }
  if (!flags.darkYellowAds) {
    result.colors = {
      ...result.colors,
      announcementsTitle: '#b8860b',
      announcementsText: '#b8860b',
    };
  }
  if (!flags.safetyMinute) {
    // الدقيقة الاحتياطية: +1 دقيقة على أوقات الظهر والعصر والمغرب والعشاء (الفجر والشروق كما هما)
    result.prayerTimeAdjustments = {
      ...result.prayerTimeAdjustments,
      dhuhr: result.prayerTimeAdjustments.dhuhr + 1,
      asr: result.prayerTimeAdjustments.asr + 1,
      maghrib: result.prayerTimeAdjustments.maghrib + 1,
      isha: result.prayerTimeAdjustments.isha + 1,
    };
  }
  result.oneTimeDefaultsApplied = { amiriFont: true, darkYellowAds: true, safetyMinute: true };
  return result;
};

// دمج الإعدادات المحفوظة مع الافتراضية وتنظيف الخلفيات الافتراضية القديمة
const normalizeSettings = (raw: any): Settings => {
  const merged = deepMerge(DEFAULT_SETTINGS, raw) as Settings;
  const customBackgrounds = merged.backgrounds.filter(bg => !bg.id.startsWith('default-'));
  const backgrounds = [...DEFAULT_SETTINGS.backgrounds, ...customBackgrounds];
  const selectedBackgroundId = backgrounds.some(bg => bg.id === merged.selectedBackgroundId)
    ? merged.selectedBackgroundId
    : null;
  // الشروق ليست صلاة بل نهاية وقت الفجر: إقامتها مطابقة لأذانها دائماً
  const iqamahDelays = { ...merged.iqamahDelays, sunrise: 0 };
  return applyOneTimeDefaults({ ...merged, backgrounds, selectedBackgroundId, iqamahDelays }, raw);
};

// جلب الإعدادات من التخزين المحلي
const getLocalSettings = (mosqueId?: string): Settings => {
  try {
    const storageKey = mosqueId ? `${MOSQUE_SETTINGS_PREFIX}${mosqueId}` : STORAGE_KEY;
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      const parsedSettings = JSON.parse(stored);
      return normalizeSettings(parsedSettings);
    }
  } catch (error) {
    console.warn(`خطأ في قراءة الإعدادات المحلية${mosqueId ? ` للمسجد ${mosqueId}` : ''}:`, error);
  }
  
  return DEFAULT_SETTINGS;
};

// حفظ الإعدادات في التخزين المحلي
const saveLocalSettings = (settings: Settings, mosqueId?: string): void => {
  try {
    const storageKey = mosqueId ? `${MOSQUE_SETTINGS_PREFIX}${mosqueId}` : STORAGE_KEY;
    localStorage.setItem(storageKey, JSON.stringify(settings));
    console.log(`تم حفظ الإعدادات محلياً${mosqueId ? ` للمسجد ${mosqueId}` : ''}`);
  } catch (error) {
    console.error(`خطأ في حفظ الإعدادات محلياً${mosqueId ? ` للمسجد ${mosqueId}` : ''}:`, error);
  }
};

// جلب الإعدادات من Firestore
const getFirestoreSettings = async (user: User): Promise<Settings | null> => {
  try {
    const docRef = doc(db, 'mosques', user.uid);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return normalizeSettings(docSnap.data());
    }
    
    return null;
  } catch (error) {
    console.warn('خطأ في جلب الإعدادات من Firestore:', error);
    return null;
  }
};

// جلب الإعدادات من Firestore باستخدام mosqueId
const getFirestoreSettingsById = async (mosqueId: string): Promise<Settings | null> => {
  try {
    const docRef = doc(db, 'mosques', mosqueId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return normalizeSettings(docSnap.data());
    }
    
    return null;
  } catch (error) {
    console.warn(`خطأ في جلب الإعدادات من Firestore للمسجد ${mosqueId}:`, error);
    return null;
  }
};

// حفظ الإعدادات في Firestore
const saveFirestoreSettings = async (user: User, settings: Settings): Promise<void> => {
  try {
    const docRef = doc(db, 'mosques', user.uid);
    await setDoc(docRef, settings, { merge: true });
    console.log('تم حفظ الإعدادات في Firestore بنجاح');
  } catch (error) {
    if (error instanceof Error && error.message.includes('Missing or insufficient permissions')) {
      console.error('خطأ في الصلاحيات: المستخدم لا يملك صلاحية الكتابة في قاعدة البيانات');
      throw new Error('PERMISSION_DENIED');
    }
    console.error('خطأ في حفظ الإعدادات في Firestore:', error);
    throw error;
  }
};

// الدالة الرئيسية لجلب الإعدادات
export const getSettings = async (user?: User | null, mosqueId?: string): Promise<{ settings: Settings; found: boolean }> => {
  console.log('🔍 [getSettings] بدء جلب الإعدادات - User:', user?.uid, 'MosqueId:', mosqueId);
  console.log('🔍 [getSettings] نوع mosqueId:', typeof mosqueId, 'القيمة:', JSON.stringify(mosqueId));

  if (mosqueId) {
    console.log('🔍 [getSettings] جلب إعدادات مسجد محدد:', mosqueId);

    // أولاً: محاولة جلب الإعدادات من التخزين المحلي
    const localSettings = getLocalSettings(mosqueId);
    const isLocalSettingsValid = localSettings.mosqueName !== DEFAULT_SETTINGS.mosqueName;

    if (isLocalSettingsValid) {
      console.log('✅ [getSettings] تم العثور على إعدادات محلية للمسجد:', localSettings.mosqueName);

      // إذا كان متصل بالإنترنت، حاول تحديث الإعدادات في الخلفية
      if (navigator.onLine) {
        console.log('🔄 [getSettings] تحديث الإعدادات في الخلفية...');
        getFirestoreSettingsById(mosqueId).then(firestoreSettings => {
          if (firestoreSettings) {
            saveLocalSettings(firestoreSettings, mosqueId);
            console.log('✅ [getSettings] تم تحديث الإعدادات المحلية في الخلفية');
          }
        }).catch(error => {
          console.warn('⚠️ [getSettings] فشل في تحديث الإعدادات في الخلفية:', error);
        });
      }

      return {
        settings: localSettings,
        found: true
      };
    }

    // ثانياً: إذا لم توجد إعدادات محلية، حاول الجلب من Firestore مع مهلة زمنية
    try {
      console.log('🌐 [getSettings] محاولة جلب الإعدادات من Firestore...');

      // إضافة مهلة زمنية (5 ثوانٍ) للطلب
      const firestoreSettingsPromise = getFirestoreSettingsById(mosqueId);
      const timeoutPromise = new Promise<null>((_, reject) =>
        setTimeout(() => reject(new Error('انتهت مهلة الطلب')), 5000)
      );

      const firestoreSettings = await Promise.race([
        firestoreSettingsPromise,
        timeoutPromise
      ]);

      if (firestoreSettings) {
        console.log('✅ [getSettings] تم العثور على إعدادات المسجد من Firestore:', firestoreSettings.mosqueName);

        // حفظ الإعدادات محلياً للاستخدام المستقبلي
        saveLocalSettings(firestoreSettings, mosqueId);

        return {
          settings: firestoreSettings,
          found: true
        };
      } else {
        console.warn(`❌ [getSettings] المسجد غير موجود في قاعدة البيانات: ${mosqueId}`);
        return {
          settings: DEFAULT_SETTINGS,
          found: false
        };
      }
    } catch (error) {
      console.error('💥 [getSettings] فشل في جلب إعدادات المسجد المحدد:', {
        mosqueId: mosqueId,
        error: error,
        errorMessage: error instanceof Error ? error.message : 'خطأ غير معروف'
      });

      // محاولة استخدام أي إعدادات محلية كـ fallback
      const fallbackSettings = getLocalSettings(mosqueId);
      if (fallbackSettings.mosqueName !== DEFAULT_SETTINGS.mosqueName) {
        console.log('🆘 [getSettings] استخدام الإعدادات المحلية كـ fallback');
        return {
          settings: fallbackSettings,
          found: true
        };
      }

      return {
        settings: DEFAULT_SETTINGS,
        found: false
      };
    }
  } else if (user) {
    // جلب إعدادات المستخدم المسجل (بدون mosqueId محدد)
    console.log('👤 [getSettings] جلب إعدادات المستخدم المسجل:', user.uid);
    try {
      // إضافة مهلة زمنية للطلب
      const firestoreSettingsPromise = getFirestoreSettings(user);
      const timeoutPromise = new Promise<null>((_, reject) =>
        setTimeout(() => reject(new Error('انتهت مهلة الطلب')), 5000)
      );

      const firestoreSettings = await Promise.race([
        firestoreSettingsPromise,
        timeoutPromise
      ]);

      if (firestoreSettings) {
        // حفظ الإعدادات محلياً كنسخة احتياطية
        saveLocalSettings(firestoreSettings);
        console.log('✅ [getSettings] تم جلب إعدادات المستخدم:', firestoreSettings.mosqueName);
        return {
          settings: firestoreSettings,
          found: true
        };
      }
    } catch (error) {
      console.warn('⚠️ [getSettings] فشل في جلب الإعدادات من Firestore، سيتم استخدام الإعدادات المحلية:', error);
    }
  }

  console.log('📱 [getSettings] استخدام الإعدادات المحلية - mosqueId:', mosqueId, 'found:', !mosqueId);
  // إذا فشل جلب الإعدادات من Firestore أو لم يكن المستخدم مسجل الدخول
  return {
    settings: getLocalSettings(mosqueId),
    found: !mosqueId // إذا لم يكن هناك mosqueId محدد، فالإعدادات المحلية صالحة
  };
};

// الدالة الرئيسية لحفظ الإعدادات
export const saveSettings = async (settings: Settings, user?: User | null, mosqueId?: string): Promise<void> => {
  // حفظ الإعدادات محلياً دائماً
  saveLocalSettings(settings, mosqueId);
  
  // إذا كان المستخدم مسجل الدخول، احفظ في Firestore أيضاً
  if (user) {
    try {
      await saveFirestoreSettings(user, settings);
    } catch (error) {
      if (error instanceof Error && error.message === 'PERMISSION_DENIED') {
        console.warn('تم حفظ الإعدادات محلياً فقط - يتطلب تحديث صلاحيات قاعدة البيانات');
        throw new Error('PERMISSION_DENIED');
      } else {
        console.error('فشل في حفظ الإعدادات في Firestore، تم الحفظ محلياً فقط:', error);
        // لا نرمي الخطأ هنا لأن الحفظ المحلي نجح
      }
    }
  }
};

// تحديث كلمة مرور المستخدم
export const updateUserPassword = async (user: User, newPassword: string): Promise<void> => {
  try {
    await updatePassword(user, newPassword);
    console.log('✅ تم تغيير كلمة المرور بنجاح');
  } catch (error: any) {
    console.error('💥 خطأ في تغيير كلمة المرور:', error);
    
    // ترجمة رسائل الخطأ إلى العربية
    switch (error.code) {
      case 'auth/requires-recent-login':
        throw new Error('يتطلب تسجيل دخول حديث. يرجى تسجيل الخروج والدخول مرة أخرى ثم المحاولة');
      case 'auth/weak-password':
        throw new Error('كلمة المرور ضعيفة. يرجى اختيار كلمة مرور أقوى');
      case 'auth/network-request-failed':
        throw new Error('خطأ في الاتصال بالإنترنت');
      default:
        throw new Error('فشل في تغيير كلمة المرور. حاول مرة أخرى');
    }
  }
};

// إنشاء حساب مسجد جديد (للمسؤول فقط)
export const createMosqueUser = async (
  email: string, 
  password: string, 
  mosqueName: string, 
  location: { latitude: number; longitude: number; city: string; country: string },
  phone?: string
): Promise<void> => {
  try {
    console.log('🔄 إنشاء حساب مسجد جديد:', { email, mosqueName, location });
    
    // إنشاء حساب المستخدم في Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const newUser = userCredential.user;
    
    console.log('✅ تم إنشاء حساب المستخدم:', newUser.uid);
    
    // إنشاء مستند المسجد في Firestore
    const mosqueData = {
      ...DEFAULT_SETTINGS,
      mosqueName,
      location,
      email,
      ...(phone ? { phone } : {}),
      madhab: 'Shafi',
      createdAt: new Date(),
      isActive: true
    };
    
    const mosqueDocRef = doc(db, 'mosques', newUser.uid);
    await setDoc(mosqueDocRef, mosqueData);
    
    console.log('✅ تم إنشاء مستند المسجد في Firestore');
    
    // تسجيل خروج المستخدم الجديد (لأن المسؤول لا يريد تسجيل الدخول بحساب المسجد)
    await auth.signOut();
    
    console.log('✅ تم إنشاء حساب المسجد بنجاح');
  } catch (error: any) {
    console.error('💥 خطأ في إنشاء حساب المسجد:', error);
    
    // ترجمة رسائل الخطأ إلى العربية
    switch (error.code) {
      case 'auth/email-already-in-use':
        throw new Error('البريد الإلكتروني مستخدم بالفعل');
      case 'auth/invalid-email':
        throw new Error('البريد الإلكتروني غير صالح');
      case 'auth/weak-password':
        throw new Error('كلمة المرور ضعيفة. يجب أن تكون 6 أحرف على الأقل');
      case 'auth/network-request-failed':
        throw new Error('خطأ في الاتصال بالإنترنت');
      default:
        throw new Error('فشل في إنشاء حساب المسجد. حاول مرة أخرى');
    }
  }
};

// دالة مساعدة للحصول على الإعدادات بشكل متزامن (للاستخدام في الحالات التي لا تدعم async)
export const getSettingsSync = (mosqueId?: string): Settings => {
  return getLocalSettings(mosqueId);
};

// الاشتراك بالتحديثات الفورية للإعدادات من Firestore
export const subscribeToSettings = (
  uid: string,
  onUpdate: (settings: Settings) => void
): (() => void) => {
  const docRef = doc(db, 'mosques', uid);
  return onSnapshot(docRef, (snap) => {
    if (snap.exists()) {
      const updated = normalizeSettings(snap.data());
      saveLocalSettings(updated, uid);
      onUpdate(updated);
    }
  }, (err) => {
    console.warn('خطأ في الاشتراك بالتحديثات:', err);
  });
};

// رفع صورة خلفية إلى Firebase Storage
export const uploadBackgroundImage = async (
  file: File,
  user: User,
  onProgress?: (progress: number) => void
): Promise<{ id: string; url: string; type: 'image' | 'video'; name: string }> => {
  try {
    console.log('🔄 بدء رفع الصورة:', file.name, 'الحجم:', (file.size / 1024 / 1024).toFixed(2), 'MB');
    
    // إنشاء مرجع فريد في Firebase Storage
    const fileExtension = file.name.split('.').pop() || 'jpg';
    const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${fileExtension}`;
    const storageRef = ref(storage, `backgrounds/${user.uid}/${fileName}`);
    
    onProgress?.(20);
    
    // رفع الملف إلى Firebase Storage
    console.log('📤 رفع الملف إلى Firebase Storage...');
    const uploadResult = await uploadBytes(storageRef, file);
    
    onProgress?.(80);
    
    // الحصول على رابط التحميل
    const downloadURL = await getDownloadURL(uploadResult.ref);
    
    onProgress?.(100);
    
    console.log('✅ تم رفع الصورة بنجاح:', downloadURL);
    
    return {
      id: fileName.split('.')[0], // استخدام اسم الملف بدون الامتداد كمعرف
      url: downloadURL,
      type: file.type.startsWith('video/') ? 'video' : 'image',
      name: file.name
    };
    
  } catch (error: any) {
    console.error('💥 خطأ في رفع الصورة:', error);
    throw new Error(getUploadErrorMessage(error));
  }
};

const DHIKR_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

// رفع صورة أذكار ما بعد الصلاة (صور فقط، حد أقصى 5 ميغابايت)
export const uploadDhikrImage = async (
  file: File,
  orientation: 'portrait' | 'landscape',
  user: User
): Promise<string> => {
  if (!file.type.startsWith('image/')) {
    throw new Error('يُقبل رفع الصور فقط. مقاطع الفيديو والملفات الأخرى غير مقبولة.');
  }
  if (file.size > DHIKR_IMAGE_MAX_BYTES) {
    throw new Error('حجم الصورة يتجاوز الحد الأقصى وهو 5 ميغابايت. يرجى اختيار صورة أصغر.');
  }

  try {
    const fileExtension = file.name.split('.').pop() || 'jpg';
    const fileName = `adhkar_${orientation}_${Date.now()}.${fileExtension}`;
    const storageRef = ref(storage, `adhkar_images/${user.uid}/${fileName}`);
    const uploadResult = await uploadBytes(storageRef, file);
    return await getDownloadURL(uploadResult.ref);
  } catch (error: any) {
    throw new Error(getUploadErrorMessage(error));
  }
};

const getUploadErrorMessage = (error: any): string => {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'لا يوجد اتصال بالإنترنت. تحقق من الشبكة ثم أعد المحاولة.';
  }
  switch (error?.code) {
    case 'storage/unauthorized':
      return 'ليست لديك صلاحية لرفع الصور. يرجى تسجيل الخروج ثم الدخول مرة أخرى.';
    case 'storage/quota-exceeded':
      return 'تعذر حفظ الصورة لأن حد التخزين في حساب الخدمة مُمتلئ. يرجى التواصل مع الدعم مع ذكر الرمز: STORAGE_QUOTA.';
    case 'storage/retry-limit-exceeded':
      return 'انقطع الاتصال أثناء الرفع. يرجى المحاولة مرة أخرى.';
    case 'storage/canceled':
      return 'تم إلغاء الرفع.';
    default:
      return 'فشل في رفع الصورة. يرجى المحاولة مرة أخرى.';
  }
};


// حذف صورة خلفية من Firebase Storage
export const deleteBackgroundImage = async (
  backgroundId: string,
  user: User
): Promise<void> => {
  try {
    // البحث عن الملف في Firebase Storage
    const storageRef = ref(storage, `backgrounds/${user.uid}/${backgroundId}`);
    
    // محاولة حذف الملف
    await deleteObject(storageRef);
    console.log('✅ تم حذف الصورة من Firebase Storage:', backgroundId);
    
  } catch (error: any) {
    // إذا كان الملف غير موجود، لا نعتبر هذا خطأ
    if (error.code === 'storage/object-not-found') {
      console.log('ℹ️ الملف غير موجود في Firebase Storage:', backgroundId);
      return;
    }
    
    console.error('💥 خطأ في حذف الصورة:', error);
    throw new Error('فشل في حذف الصورة من التخزين.');
  }
};

// إضافة خلفية جديدة إلى إعدادات المسجد (يعيد الإعدادات المحدثة)
export const addBackgroundToSettings = (
  currentSettings: Settings,
  backgroundItem: { id: string; url: string; type: 'image' | 'video'; name: string; objectFit?: string; objectPosition?: string }
): Settings => {
  // إنشاء عنصر خلفية جديد
  const newBackground = {
    id: backgroundItem.id,
    url: backgroundItem.url,
    type: backgroundItem.type,
    name: backgroundItem.name,
    objectFit: backgroundItem.objectFit || 'fill',
    objectPosition: backgroundItem.objectPosition || 'center'
  };
  
  // إضافة الخلفية الجديدة إلى القائمة وإرجاع الإعدادات المحدثة
  return {
    ...currentSettings,
    backgrounds: [...currentSettings.backgrounds, newBackground]
  };
};

// حذف خلفية من إعدادات المسجد (يعيد الإعدادات المحدثة)
export const removeBackgroundFromSettings = (
  currentSettings: Settings,
  backgroundId: string
): Settings => {
  // إزالة الخلفية من القائمة
  const updatedBackgrounds = currentSettings.backgrounds.filter(bg => bg.id !== backgroundId);
  
  // إذا كانت الخلفية المحذوفة هي المحددة حالياً، إعادة تعيين الاختيار
  let selectedBackgroundId = currentSettings.selectedBackgroundId;
  if (selectedBackgroundId === backgroundId) {
    selectedBackgroundId = updatedBackgrounds.length > 0 ? updatedBackgrounds[0].id : null;
  }
  
  // إرجاع الإعدادات المحدثة
  return {
    ...currentSettings,
    backgrounds: updatedBackgrounds,
    selectedBackgroundId
  };
};