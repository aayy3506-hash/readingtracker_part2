const DB_NAME = 'booktime-offline';
const DB_VERSION = 1;

interface PendingChange {
  id: string;
  type: 'create' | 'update' | 'delete';
  endpoint: string;
  method: string;
  data?: any;
  timestamp: number;
}

let db: IDBDatabase | null = null;

export async function initDB(): Promise<IDBDatabase> {
  if (db) return db;
  
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onerror = () => reject(request.error);
    
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };
    
    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;
      
      if (!database.objectStoreNames.contains('books')) {
        database.createObjectStore('books', { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains('sessions')) {
        database.createObjectStore('sessions', { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains('genres')) {
        database.createObjectStore('genres', { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains('settings')) {
        database.createObjectStore('settings', { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains('pendingChanges')) {
        database.createObjectStore('pendingChanges', { keyPath: 'id' });
      }
    };
  });
}

export async function saveToLocal<T>(storeName: string, data: T[]): Promise<void> {
  const database = await initDB();
  const transaction = database.transaction(storeName, 'readwrite');
  const store = transaction.objectStore(storeName);
  
  await new Promise<void>((resolve, reject) => {
    store.clear();
    data.forEach(item => store.put(item));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}

export async function getFromLocal<T>(storeName: string): Promise<T[]> {
  const database = await initDB();
  const transaction = database.transaction(storeName, 'readonly');
  const store = transaction.objectStore(storeName);
  
  return new Promise((resolve, reject) => {
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function addPendingChange(change: Omit<PendingChange, 'id' | 'timestamp'>): Promise<void> {
  const database = await initDB();
  const transaction = database.transaction('pendingChanges', 'readwrite');
  const store = transaction.objectStore('pendingChanges');
  
  const pendingChange: PendingChange = {
    ...change,
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    timestamp: Date.now(),
  };
  
  await new Promise<void>((resolve, reject) => {
    const request = store.add(pendingChange);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getPendingChanges(): Promise<PendingChange[]> {
  const database = await initDB();
  const transaction = database.transaction('pendingChanges', 'readonly');
  const store = transaction.objectStore('pendingChanges');
  
  return new Promise((resolve, reject) => {
    const request = store.getAll();
    request.onsuccess = () => {
      const changes = request.result as PendingChange[];
      changes.sort((a, b) => a.timestamp - b.timestamp);
      resolve(changes);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function clearPendingChange(id: string): Promise<void> {
  const database = await initDB();
  const transaction = database.transaction('pendingChanges', 'readwrite');
  const store = transaction.objectStore('pendingChanges');
  
  await new Promise<void>((resolve, reject) => {
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function syncPendingChanges(): Promise<{ success: number; failed: number }> {
  const pendingChanges = await getPendingChanges();
  let success = 0;
  let failed = 0;
  
  for (const change of pendingChanges) {
    try {
      const response = await fetch(change.endpoint, {
        method: change.method,
        headers: change.data ? { 'Content-Type': 'application/json' } : undefined,
        body: change.data ? JSON.stringify(change.data) : undefined,
        credentials: 'include',
      });
      
      if (response.ok) {
        await clearPendingChange(change.id);
        success++;
      } else {
        failed++;
      }
    } catch (error) {
      failed++;
    }
  }
  
  return { success, failed };
}

export function isOnline(): boolean {
  return navigator.onLine;
}
