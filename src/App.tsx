import React, { useState, useEffect, useRef, lazy, Suspense, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, useSearchParams, useParams } from 'react-router-dom';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth } from './firebase';
import { usePrayerTimes } from './hooks/usePrayerTimes';
import { useCurrentTime, useClockResetDetection, useAutoTimeSync } from './hooks/useTime';
import { getScreenState } from './utils/prayerCalculations';
import MainDisplay from './components/MainDisplay';
import Settings from './components/Settings';
import Login from './components/Login';
import PrayerInProgressScreen from './components/PrayerInProgressScreen';
import PostPrayerDhikrScreen from './components/PostPrayerDhikrScreen';
import { usePWAUpdate } from './hooks/usePWAUpdate';
import { useDeviceLandscape } from './hooks/useDeviceLandscape';
import { checkAdminStatus } from './utils/adminUtils';
import { Settings as SettingsIcon, Maximize, Minimize, Clock, AlertTriangle, X, Menu, Home } from 'lucide-react';
import { detectClockReset, getSyncSource, recordDeviceTime } from './utils/timeCorrection';

const MosquesLandingPage = lazy(() => import('./components/MosquesLandingPage'));
const AdminLogin = lazy(() => import('./components/AdminLogin'));
const AdminPanel = lazy(() => import('./components/AdminPanel'));
const TVDisplayPage = lazy(() => import('./components/TVDisplayPage'));
const PairPage = lazy(() => import('./components/PairPage'));
const RegisterPage = lazy(() => import('./components/RegisterPage'));
const TimeSetup = lazy(() => import('./components/TimeSetup'));

const isMobileDevice = () => {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
    || window.innerWidth < 1024;
};

const MainApp: React.FC = () => {
  const [searchParams] = useSearchParams();
  const params = useParams();
  const navigate = useNavigate();
  const [showSettings, setShowSettings] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userIsAdmin, setUserIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const { updateAvailable, reloadApp, clearCache } = usePWAUpdate();
  const [showMenu, setShowMenu] = useState(false);
  const [manualScreenOverride, setManualScreenOverride] = useState<'mainDisplay' | null>(null);
  const [showClockWarning, setShowClockWarning] = useState(false);
  const [clockWarningDismissed, setClockWarningDismissed] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const currentTime = useCurrentTime();
  const [windowSize, setWindowSize] = useState({ w: window.innerWidth, h: window.innerHeight });

  const mosqueId = params.mosqueId || searchParams.get('mosqueId');

  // Record device time periodically and detect clock resets on startup
  useEffect(() => {
    const resetDetected = detectClockReset();
    const source = getSyncSource();
    if (resetDetected && source === 'none' && !clockWarningDismissed) {
      setShowClockWarning(true);
    }
    recordDeviceTime();
  }, [clockWarningDismissed]);

  // Auto-sync time from server when online
  useAutoTimeSync();

  // Continuously detect clock resets while running
  useClockResetDetection(useCallback(() => {
    const source = getSyncSource();
    if (source === 'none' && !clockWarningDismissed) {
      setShowClockWarning(true);
    }
  }, [clockWarningDismissed]));

  useEffect(() => {
    if (!mosqueId) {
      navigate('/', { replace: true });
    }
  }, [mosqueId, navigate]);

  // مراقبة تغيير حجم الشاشة لإعادة حساب الـ scale
  useEffect(() => {
    const handleResize = () => setWindowSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  const { prayerTimes, settings, isFriday, mosqueFound, refreshSettings, loading } = usePrayerTimes(user, mosqueId || undefined);

  // manifest ديناميكي مرتبط برابط المسجد المحدد
  useEffect(() => {
    if (!mosqueId) return;
    const startUrl = `${window.location.origin}/mosque/${mosqueId}`;
    const manifest = {
      name: `${settings.mosqueName} - ساعة منارة`,
      short_name: settings.mosqueName,
      description: 'ساعة منارة - ساعة المسجد الذكية والتلفزيونية لعرض أوقات الصلاة',
      theme_color: '#059669',
      background_color: '#0f2027',
      display: 'fullscreen',
      display_override: ['fullscreen', 'standalone', 'minimal-ui'],
      orientation: 'any',
      lang: 'ar',
      dir: 'rtl',
      start_url: startUrl,
      scope: '/',
      prefer_related_applications: false,
      icons: [
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
      ]
    };
    const blob = new Blob([JSON.stringify(manifest)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    let link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'manifest';
      document.head.appendChild(link);
    }
    const prev = link.href;
    link.href = url;
    return () => {
      URL.revokeObjectURL(url);
      if (link) link.href = prev;
    };
  }, [mosqueId, settings.mosqueName]);
  
  // تحديد حالة الشاشة التلقائية
  const automaticScreenState = (prayerTimes && settings) ? getScreenState(prayerTimes, settings, isFriday) : { state: 'mainDisplay' as const };
  
  // تحديد حالة الشاشة الفعلية (مع مراعاة التجاوز اليدوي)
  const effectiveScreenState = manualScreenOverride ? { state: manualScreenOverride } : automaticScreenState;

  // دالة للخروج من الشاشات الخاصة والعودة للشاشة الرئيسية
  const handleExitSpecialScreen = () => {
    // تعيين تجاوز يدوي للعودة للشاشة الرئيسية
    setManualScreenOverride('mainDisplay');
  };

  // تحديد وضع العرض
  const isPortrait = settings.displayMode === 'portrait';
  const deviceLandscape = useDeviceLandscape();
  // الدوران مطلوب فقط عندما تكون شاشة الجهاز الفعلية أفقية (تلفزيون مثبت عمودياً)
  const rotateForPortrait = isPortrait && deviceLandscape;

  useEffect(() => {
    // مراقبة حالة المصادقة
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      
      if (user) {
        // Check if user is admin
        const isAdmin = await checkAdminStatus(user);
        setUserIsAdmin(isAdmin);
      } else {
        setUserIsAdmin(false);
      }
      
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    // مراقبة تغييرات وضع ملء الشاشة
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  // مراقبة حالة الشاشة التلقائية لإلغاء التجاوز اليدوي عند الحاجة
  useEffect(() => {
    // إذا كان هناك تجاوز يدوي وأصبحت الحالة التلقائية هي الشاشة الرئيسية
    // فهذا يعني أن الفترة الخاصة انتهت طبيعياً، يمكن إلغاء التجاوز اليدوي
    if (manualScreenOverride === 'mainDisplay' && automaticScreenState.state === 'mainDisplay') {
      setManualScreenOverride(null);
    }
  }, [automaticScreenState.state, manualScreenOverride]);

  // إغلاق قائمة التحكم عند الضغط خارجها
  useEffect(() => {
    if (!showMenu) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMenu]);

  // النقر المزدوج على الشاشة يفتح قائمة التحكم
  const handleDisplayDoubleClick = () => {
    setShowMenu((v) => !v);
  };

  const handleSettingsClick = () => {
    // Always show login page when settings is clicked
    setShowLogin(true);
  };

  const handleLoginSuccess = (user: User) => {
    setShowLogin(false);
    setShowSettings(true);
  };

  const handleAdminLoginSuccess = (user: User) => {
    setUser(user);
    setUserIsAdmin(true);
    navigate('/admin-panel');
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setShowSettings(false);
      setUserIsAdmin(false);
      navigate('/');
    } catch (error) {
      console.error('خطأ في تسجيل الخروج:', error);
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        // الدخول في وضع ملء الشاشة
        await document.documentElement.requestFullscreen();
      } else {
        // الخروج من وضع ملء الشاشة
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error('خطأ في تبديل وضع ملء الشاشة:', error);
    }
  };

  // عرض شاشة تسجيل الدخول
  if (showLogin) {
    return (
      <Login
        onLoginSuccess={handleLoginSuccess}
        onBack={() => setShowLogin(false)}
      />
    );
  }

  // عرض شاشة الإعدادات
  if (showSettings) {
    return (
      <Settings
        onBack={() => setShowSettings(false)}
        onRefreshSettings={refreshSettings}
        updateAvailable={updateAvailable}
        onUpdate={reloadApp}
        onClearCache={clearCache}
        user={user}
        onLogout={handleLogout}
      />
    );
  }

  // إذا لم يكن هناك mosqueId، لا تعرض شيئاً (سيتم التوجيه للصفحة الرئيسية)
  if (!mosqueId) {
    return null;
  }

  // عرض شاشة تحميل جميلة أثناء تحميل البيانات
  if (loading || !prayerTimes || !settings) {
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-br from-emerald-900 via-blue-900 to-purple-900 text-white relative overflow-hidden">
        {/* خلفية إسلامية متحركة */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-32 h-32 border-4 border-white/30 rotate-45 rounded-lg animate-spin-slow"></div>
          <div className="absolute top-32 right-20 w-24 h-24 border-4 border-white/20 rotate-12 rounded-full animate-pulse"></div>
          <div className="absolute bottom-20 left-32 w-40 h-40 border-4 border-white/25 -rotate-12 rounded-lg animate-spin-slow"></div>
          <div className="absolute bottom-40 right-16 w-28 h-28 border-4 border-white/20 rotate-45 rounded-full animate-pulse"></div>
        </div>

        <div className="text-center z-10 max-w-md mx-auto p-8">
          {/* الشعار */}
          <div className="mb-8 flex justify-center">
            <img
              src="/logo_MANARAH_25.svg"
              alt="شعار منارة"
              className="w-24 h-24 object-contain drop-shadow-2xl animate-pulse"
            />
          </div>

          {/* دائرة التحميل */}
          <div className="relative w-24 h-24 mx-auto mb-8">
            <div className="absolute inset-0 border-8 border-white/20 rounded-full"></div>
            <div className="absolute inset-0 border-8 border-t-white border-r-white/50 border-b-transparent border-l-transparent rounded-full animate-spin"></div>
          </div>

          {/* رسالة التحميل */}
          <h2 className="text-3xl font-bold mb-4 drop-shadow-2xl animate-pulse" style={{ fontFamily: 'Amiri, serif' }}>
            جاري تحميل بيانات المسجد
          </h2>

          <p className="text-xl text-emerald-200 mb-6 drop-shadow-lg" style={{ fontFamily: 'Cairo, sans-serif' }}>
            يرجى الانتظار قليلاً...
          </p>

          {/* نقاط متحركة */}
          <div className="flex justify-center gap-2 mb-8">
            <div className="w-3 h-3 bg-white rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
            <div className="w-3 h-3 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            <div className="w-3 h-3 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
          </div>

          {/* زر العودة للطوارئ */}
          <button
            onClick={() => navigate('/', { replace: true })}
            className="mt-4 px-6 py-3 bg-white/20 hover:bg-white/30 border border-white/30 rounded-xl transition-all duration-300 flex items-center gap-2 mx-auto text-white backdrop-blur-sm"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>العودة للصفحة الرئيسية</span>
          </button>
        </div>
      </div>
    );
  }

  // عرض شاشة الصلاة
  if (effectiveScreenState.state === 'prayerInProgress') {
    return (
      <PrayerInProgressScreen
        currentTime={currentTime}
        settings={settings}
        onExit={handleExitSpecialScreen}
      />
    );
  }

  // عرض شاشة أذكار ما بعد الصلاة
  if (effectiveScreenState.state === 'postPrayerDhikr') {
    return (
      <PostPrayerDhikrScreen
        settings={settings}
        remainingTime={automaticScreenState.remainingTime || 0}
        onExit={handleExitSpecialScreen}
      />
    );
  }

  const isMobile = isMobileDevice();

  // يعيد أبعاد وتحويلات حاوية شاشة التلفزيون لمحاكاتها على الجوال
  const getTVCanvasStyle = (): React.CSSProperties => {
    const vw = windowSize.w;
    const vh = windowSize.h;

    if (!isMobile) {
      // سطح المكتب: حاوية عادية تملأ الشاشة
      return { width: '100vw', height: '100vh' };
    }

    if (isPortrait) {
      // شاشة المسجد رأسية (9:16)
      if (!deviceLandscape) {
        // جوال رأسي + مسجد رأسي: يملأ الشاشة بشكل طبيعي بدون دوران
        return { width: '100vw', height: '100vh' };
      } else {
        // جوال أفقي + مسجد رأسي: عرض شريط رأسي مُمركز
        const canvasW = Math.round(vh * 9 / 16);
        return {
          position: 'fixed',
          top: 0,
          left: Math.round((vw - canvasW) / 2),
          width: canvasW,
          height: vh,
        };
      }
    } else {
      // شاشة المسجد أفقية (16:9)
      if (deviceLandscape) {
        // جوال أفقي + مسجد أفقي: يملأ الشاشة بشكل طبيعي
        return { width: '100vw', height: '100vh' };
      } else {
        // جوال رأسي + مسجد أفقي:
        // نضع canvas بأبعاد (vh × vw) ثم ندوّره 90° فيصبح (vw × vh) بصرياً
        // المركز: (vw/2, vh/2) — يُحسب من top/left + نصف الأبعاد
        return {
          position: 'fixed',
          width: vh,
          height: vw,
          top: Math.round((vh - vw) / 2),
          left: Math.round((vw - vh) / 2),
          transform: 'rotate(90deg)',
          transformOrigin: 'center center',
        };
      }
    }
  };

  const canvasStyle = getTVCanvasStyle();

  // هل يحتاج الجهاز خلفية سوداء (letterbox)؟
  const needsLetterbox = isMobile && (
    (rotateForPortrait && windowSize.w > windowSize.h) ||
    (!isPortrait && windowSize.w < windowSize.h)
  );

  return (
    <>
      {/* خلفية سوداء لـ letterbox عند الحاجة */}
      {needsLetterbox && (
        <div className="fixed inset-0 bg-black z-0" />
      )}

      {/* حاوية شاشة التلفزيون */}
      <div
        className="relative overflow-hidden"
        style={{ ...canvasStyle, zIndex: 1 }}
        onDoubleClick={handleDisplayDoubleClick}
      >
        <MainDisplay user={user} mosqueFound={mosqueFound} mosqueId={mosqueId} prayerTimes={prayerTimes} settings={settings} isFriday={isFriday} />

        {/* الشعار + زر القائمة — داخل مساحة الساعة فيدوران مع اتجاهها
            في الوضع الطولي يدور المحتوى 90°، لذا يُرتب الشعار والزر أفقياً
            ليبديا الزر تحت الشعار باتجاه نصوص الشاشة بعد الدوران */}
        <div
          className="absolute top-4 right-4 z-50"
          ref={menuContainerRef}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
        >
          <div className={`flex items-center gap-2 ${rotateForPortrait ? 'flex-row' : 'flex-col'}`}>
            <img
              src="/logo_MANARAH_25.svg"
              alt="شعار منارة — افتح القائمة"
              onClick={() => setShowMenu((v) => !v)}
              className={`w-12 h-12 md:w-16 md:h-16 lg:w-20 lg:h-20 object-contain drop-shadow-2xl cursor-pointer ${rotateForPortrait ? 'rotate-90' : ''}`}
              style={{ filter: 'drop-shadow(0 0 10px rgba(0, 0, 0, 0.5))' }}
            />
            <button
              onClick={() => setShowMenu((v) => !v)}
              className={`p-2.5 bg-black/30 hover:bg-black/50 backdrop-blur-sm rounded-full border border-white/20 transition-all duration-300 ${rotateForPortrait ? 'rotate-90' : ''}`}
              title="القائمة"
            >
              <Menu className="w-5 h-5 text-white" />
            </button>
          </div>

          {showMenu && (
            <div className={`absolute right-0 top-full mt-1 w-52 rounded-xl overflow-hidden border border-white/20 backdrop-blur-md bg-black/60 shadow-2xl ${rotateForPortrait ? 'rotate-90 origin-top-right' : ''}`}>
              <button
                onClick={() => { setShowMenu(false); handleSettingsClick(); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-white hover:bg-white/10 transition-colors text-sm"
              >
                <SettingsIcon className="w-5 h-5" />
                <span>الإعدادات</span>
              </button>
              <button
                onClick={() => { setShowMenu(false); toggleFullscreen(); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-white hover:bg-white/10 transition-colors text-sm"
              >
                {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
                <span>{isFullscreen ? 'الخروج من ملء الشاشة' : 'ملء الشاشة'}</span>
              </button>
              <button
                onClick={() => { setShowMenu(false); navigate('/set-time'); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-white hover:bg-white/10 transition-colors text-sm"
              >
                <Clock className="w-5 h-5" />
                <span>ضبط الوقت</span>
              </button>
              <button
                onClick={() => { setShowMenu(false); navigate('/'); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-white hover:bg-white/10 transition-colors text-sm border-t border-white/10"
              >
                <Home className="w-5 h-5" />
                <span>العودة للصفحة الرئيسية</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* تحذير انحراف الساعة */}
      {showClockWarning && !clockWarningDismissed && (
        <div className="fixed top-0 inset-x-0 z-[60] bg-red-600/95 backdrop-blur-md text-white px-4 py-3 flex items-center justify-between gap-4 shadow-2xl" style={{ fontFamily: 'Cairo, sans-serif' }}>
          <div className="flex items-center gap-3 flex-1">
            <AlertTriangle className="w-6 h-6 text-yellow-300 shrink-0" />
            <div className="flex-1">
              <p className="font-bold text-sm md:text-base">يبدو أن ساعة الجهاز غير صحيحة</p>
              <p className="text-red-100 text-xs md:text-sm">أوقات الصلاة قد تكون خاطئة — اضبط الوقت لإصلاحها</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => navigate('/set-time')}
              className="flex items-center gap-2 px-4 py-2 bg-white text-red-700 font-bold rounded-xl hover:bg-red-50 transition-all duration-200 text-sm whitespace-nowrap"
            >
              <Clock className="w-4 h-4" />
              <span>ضبط الوقت</span>
            </button>
            <button
              onClick={() => { setClockWarningDismissed(true); setShowClockWarning(false); }}
              className="p-2 text-white/80 hover:text-white transition-colors"
              title="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

    </>
  );
};

function App() {
  return (
    <Router>
      <Suspense fallback={
        <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-green-500/30 border-t-green-500 rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-xl font-medium text-gray-700">جاري التحميل...</p>
          </div>
        </div>
      }>
        <Routes>
          <Route path="/" element={<MosquesLandingPage />} />
          <Route path="/tv" element={<TVDisplayPage />} />
          <Route path="/pair" element={<PairPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/set-time" element={<TimeSetup />} />
          <Route path="/admin-login" element={<AdminLogin onLoginSuccess={(user) => window.location.href = '/admin-panel'} onBack={() => window.location.href = '/'} />} />
          <Route path="/admin-panel" element={<AdminPanel user={null} onLogout={() => { signOut(auth); window.location.href = '/'; }} onBack={() => window.location.href = '/'} />} />
          <Route path="/display" element={<MainApp />} />
          <Route path="/mosque/:mosqueId" element={<MainApp />} />
        </Routes>
      </Suspense>
    </Router>
  );
}

export default App;
