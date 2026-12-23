// Keep large binary attachments outside the localStorage metadata quota.
let database;
function open() {
  return (database ??= new Promise((resolve, reject) => {
    const r = indexedDB.open("campora-media", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  }));
}
export async function keepFile(file) {
  const db = await open(),
    key = crypto.randomUUID();
  await new Promise((resolve, reject) => {
    const tx = db.transaction("files", "readwrite");
    tx.objectStore("files").put(file, key);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
  return { key, name: file.name, type: file.type, size: file.size };
}
export async function loadFile(file) {
  if (file.url) return file.url;
  const db = await open();
  const blob = await new Promise((resolve, reject) => {
    const r = db.transaction("files").objectStore("files").get(file.key);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  return blob ? URL.createObjectURL(blob) : "";
}
