// تخزين نسخة محلية من صور أذكار ما بعد الصلاة لضمان استمرار العرض بدون إنترنت
const DB_NAME = 'manarah-dhikr-cache';
const STORE_NAME = 'dhikr-images';
const DB_VERSION = 1;

type CachedDhikrImage = { url: string; blob: Blob };

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// حفظ نسخة محلية من الصورة بعد تحميلها بنجاح
export async function cacheDhikrImage(url: string): Promise<boolean> {
  try {
    const response = await fetch(url);
    if (!response.ok) return false;
    const blob = await response.blob();
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const record: CachedDhikrImage = { url, blob };
    tx.objectStore(STORE_NAME).put(record, url);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

// إرجاع رابط النسخة المحلية إن طابقت الرابط المطلوب
export async function getCachedDhikrImage(url: string): Promise<string | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).get(url);
    const record = await new Promise<CachedDhikrImage | undefined>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result as CachedDhikrImage | undefined);
      request.onerror = () => reject(request.error);
    });
    db.close();
    if (record && record.url === url && record.blob) return URL.createObjectURL(record.blob);
    return null;
  } catch {
    return null;
  }
}
