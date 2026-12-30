// Keep startup selection separate from the most recently read chapter.
export function getPreference(key) {
  try { return JSON.parse(localStorage.getItem('mangabox:'+key)); }
  catch { return null; }
}

export function savePreference(key,value) {
  try {
    localStorage.setItem('mangabox:'+key,JSON.stringify(value));
    return true;
  } catch { return false; }
}
