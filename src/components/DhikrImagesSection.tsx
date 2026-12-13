import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Upload, Image as ImageIcon, Loader } from 'lucide-react';
import { Settings } from '../types';
import { saveSettings, uploadDhikrImage } from '../utils/storage';
import { cacheDhikrImage } from '../utils/dhikrImageCache';

interface DhikrImagesSectionProps {
  settings: Settings;
  user: User | null;
  onSettingsChange: (updates: Partial<Settings>) => void;
  onSaved: () => void;
  onError: (message: string) => void;
}

type Orientation = 'portrait' | 'landscape';

const DEFAULT_IMAGES: Record<Orientation, string> = {
  portrait: '/adhkar/portrait.png',
  landscape: '/adhkar/landscape.png'
};

const ORIENTATION_LABELS: Record<Orientation, string> = {
  portrait: 'صورة أذكار ما بعد الصلاة بالطول',
  landscape: 'صورة أذكار ما بعد الصلاة بالعرض'
};

const DhikrImagesSection: React.FC<DhikrImagesSectionProps> = ({
  settings,
  user,
  onSettingsChange,
  onSaved,
  onError
}) => {
  const [uploadingOrientation, setUploadingOrientation] = useState<Orientation | null>(null);

  const getUrl = (orientation: Orientation): string | undefined =>
    orientation === 'portrait'
      ? settings.postPrayerDhikrImages?.portraitUrl
      : settings.postPrayerDhikrImages?.landscapeUrl;

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>, orientation: Orientation) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      onError('يُقبل رفع الصور فقط. مقاطع الفيديو والملفات الأخرى غير مقبولة.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onError('حجم الصورة يتجاوز الحد الأقصى وهو 5 ميغابايت. يرجى اختيار صورة أصغر.');
      return;
    }
    if (!user) {
      onError('يجب تسجيل الدخول لرفع الصورة.');
      return;
    }

    onError('');
    setUploadingOrientation(orientation);
    try {
      const url = await uploadDhikrImage(file, orientation, user);
      const updatedImages =
        orientation === 'portrait'
          ? { ...settings.postPrayerDhikrImages, portraitUrl: url }
          : { ...settings.postPrayerDhikrImages, landscapeUrl: url };
      const updatedSettings = { ...settings, postPrayerDhikrImages: updatedImages };
      onSettingsChange({ postPrayerDhikrImages: updatedImages });
      await saveSettings(updatedSettings, user);
      // حفظ نسخة محلية للاستخدام بدون إنترنت (في الخلفية)
      cacheDhikrImage(url);
      onSaved();
    } catch (error: any) {
      onError(error?.message || 'فشل في رفع الصورة. يرجى المحاولة مرة أخرى.');
    } finally {
      setUploadingOrientation(null);
    }
  };

  return (
    <div>
      <h3 className="text-xl font-semibold mb-2">صور أذكار ما بعد الصلاة</h3>
      <p className="text-white/70 text-sm mb-6">
        تُعرض هذه الصورة على شاشة الأذكار بعد كل صلاة حسب اتجاه الشاشة. الصور الافتراضية تُستخدم تلقائياً إذا لم ترفع صورة خاصة بمسجدك أو تعذر تحميلها.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {(['portrait', 'landscape'] as Orientation[]).map((orientation) => {
          const url = getUrl(orientation);
          const isUploading = uploadingOrientation === orientation;
          return (
            <div key={orientation} className="p-4 bg-white/5 rounded-xl border border-white/10">
              <h4 className="font-medium text-white mb-3 flex items-center gap-2">
                <ImageIcon className="w-4 h-4" />
                {ORIENTATION_LABELS[orientation]}
              </h4>
              <div
                className={`mb-4 flex items-center justify-center overflow-hidden rounded-lg bg-black/40 border border-white/10 ${
                  orientation === 'portrait' ? 'h-64' : 'h-40'
                }`}
              >
                <img
                  src={url || DEFAULT_IMAGES[orientation]}
                  alt={ORIENTATION_LABELS[orientation]}
                  className="max-w-full max-h-full w-auto h-auto object-contain"
                  onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_IMAGES[orientation]; }}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-white/60">
                  {url ? 'صورة خاصة بهذا المسجد' : 'الصورة الافتراضية'}
                </span>
                <label className={`inline-flex items-center gap-2 px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/30 text-blue-200 rounded-lg transition-all duration-300 cursor-pointer ${
                  isUploading || !user ? 'opacity-50 pointer-events-none' : ''
                }`}>
                  {isUploading ? (
                    <Loader className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>{isUploading ? 'جاري الرفع...' : 'استبدال الصورة'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={isUploading || !user}
                    onChange={(e) => handleFileSelect(e, orientation)}
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
        <p className="text-blue-200 text-sm">
          <strong>ملاحظة:</strong> يُقبل رفع الصور فقط بحجم أقصى 5 ميغابايت. رفع صورة جديدة يستبدل الصورة السابقة، وتتحدث الشاشة تلقائياً بعد الحفظ.
        </p>
      </div>
    </div>
  );
};

export default DhikrImagesSection;
