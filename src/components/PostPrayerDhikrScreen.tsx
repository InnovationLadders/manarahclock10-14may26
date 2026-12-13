import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Settings } from '../types';
import { getCachedDhikrImage } from '../utils/dhikrImageCache';

interface PostPrayerDhikrScreenProps {
  settings: Settings;
  remainingTime: number; // بالثواني
  onExit?: () => void;
}

const DEFAULT_DHIKR_IMAGES: Record<'portrait' | 'landscape', string> = {
  portrait: '/adhkar/portrait.png',
  landscape: '/adhkar/landscape.png'
};

const PostPrayerDhikrScreen: React.FC<PostPrayerDhikrScreenProps> = ({
  settings,
  remainingTime,
  onExit
}) => {
  const isPortrait = settings.displayMode === 'portrait';
  const orientation: 'portrait' | 'landscape' = isPortrait ? 'portrait' : 'landscape';

  const [displaySrc, setDisplaySrc] = useState<string>(DEFAULT_DHIKR_IMAGES[orientation]);

  const customUrl = isPortrait
    ? settings.postPrayerDhikrImages?.portraitUrl
    : settings.postPrayerDhikrImages?.landscapeUrl;

  // تحميل الصورة: المخصصة إن وُجدت (مع نسخة مخزنة محلياً للعمل بدون إنترنت)، وإلا الافتراضية
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!customUrl) {
        setDisplaySrc(DEFAULT_DHIKR_IMAGES[orientation]);
        return;
      }
      // محاولة استخدام النسخة المحلية المخزنة أولاً (تعمل بدون إنترنت)
      const cached = await getCachedDhikrImage(customUrl);
      if (!cancelled && cached) {
        setDisplaySrc(cached);
        return;
      }
      if (!cancelled) setDisplaySrc(customUrl);
    };
    load();
    return () => { cancelled = true; };
  }, [customUrl, orientation]);

  // عند تعذر تحميل الصورة المعروضة (مثلاً رابط مخصص معطل) نعود للصورة الافتراضية
  const handleError = () => {
    setDisplaySrc((current) =>
      current === DEFAULT_DHIKR_IMAGES[orientation] ? current : DEFAULT_DHIKR_IMAGES[orientation]
    );
  };

  return (
    <div className={`h-screen w-screen bg-black flex items-center justify-center relative overflow-hidden ${
      isPortrait ? 'main-display-portrait' : ''
    }`}>
      {/* زر الخروج */}
      {onExit && (
        <button
          onClick={onExit}
          className={`fixed z-50 p-3 bg-black/30 hover:bg-black/50 backdrop-blur-sm rounded-full border border-white/20 transition-all duration-300 ${
            isPortrait
              ? 'top-24 right-8 transform -rotate-90 origin-top-right'
              : 'top-4 right-4'
          }`}
          title="العودة للشاشة الرئيسية"
        >
          <X className={`w-6 h-6 text-white ${isPortrait ? 'transform rotate-90' : ''}`} />
        </button>
      )}

      {/* الصورة كاملة بدون تشويه أو قص */}
      <img
        src={displaySrc}
        alt="أذكار ما بعد الصلاة"
        onError={handleError}
        className="max-w-full max-h-full w-auto h-auto object-contain select-none"
        draggable={false}
      />
    </div>
  );
};

export default PostPrayerDhikrScreen;
