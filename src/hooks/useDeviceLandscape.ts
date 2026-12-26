import { useState, useEffect } from 'react';

// هل شاشة الجهاز الفعلية عريضة (أفقية)؟
// على التلفزيونات والشاشات المثبتة عمودياً يبقى المتصفح يرى الشاشة عريضة،
// لذا يبقى الدوران قائماً عندها دون تغيير.
export const useDeviceLandscape = (): boolean => {
  const [isLandscape, setIsLandscape] = useState(
    () => window.innerWidth >= window.innerHeight
  );

  useEffect(() => {
    const update = () => setIsLandscape(window.innerWidth >= window.innerHeight);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return isLandscape;
};
