import {clone, normalize, uid} from './flags.js';

const legacyKey = 'bannerbench:v1';
const activeKey = 'glavier:active-project';
const objectStore = 'projects';

function requestResult(request) {
  return new Promise((resolve,reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function finished(transaction) {
  return new Promise((resolve,reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = transaction.onerror = () => reject(transaction.error);
  });
}

export async function openLibrary() {
  const request = indexedDB.open('glavier',1);
  request.onupgradeneeded = () => request.result.createObjectStore(objectStore,{keyPath:'id'});
  return requestResult(request);
}

export function projectList(db) {
  return requestResult(db.transaction(objectStore).objectStore(objectStore).getAll());
}

export async function writeProject(db,project) {
  const transaction = db.transaction(objectStore,'readwrite');
  const done = finished(transaction);
  transaction.objectStore(objectStore).put(project);
  await done;
}

export function makeProject(doc) { return {id:uid(),doc:clone(doc),updated:Date.now(),deleted:false}; }
export function setActive(id) {
  try { localStorage.setItem(activeKey,id); } catch { /* IndexedDB remains the source of truth. */ }
}

export async function restoreProject(db,initial) {
  const projects = (await projectList(db)).filter((p) => !p.deleted).sort((a,b) => b.updated-a.updated);
  let preferred=null, legacy=null;
  try {
    preferred = localStorage.getItem(activeKey);
    legacy = localStorage.getItem(legacyKey);
  } catch { /* Projects work without the localStorage index. */ }
  const saved = projects.find((p) => p.id === preferred) || projects[0];
  if (saved) return {...saved,doc: normalize(saved.doc)};
  if (legacy) initial = normalize(JSON.parse(legacy));
  const record = makeProject(initial);
  await writeProject(db,record);
  setActive(record.id);
  return record;
}
