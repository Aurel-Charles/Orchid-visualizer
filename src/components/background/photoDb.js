// Your background photo is kept in this browser (IndexedDB), so it is still there after a reload.
// (Same database as the single-file page.)
function open() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('orchid-pixel-screen', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

export async function savePhoto(file) {
  const db = await open();
  db.transaction('files', 'readwrite').objectStore('files').put({ blob: file, name: file.name }, 'bgPhoto');
}

// → { blob, name } or null
export async function loadPhoto() {
  const db = await open();
  return new Promise(res => {
    const q = db.transaction('files').objectStore('files').get('bgPhoto');
    q.onsuccess = () => res(q.result || null);
    q.onerror = () => res(null);
  });
}
