import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { getChapterImages, getAllChapters } from '../utils/assetsMap';
import { inventory, present, savePage, removePage, localPage } from './storage';

const web = Platform.OS === 'web';
const fallback = process.env.EXPO_PUBLIC_LIBRARY_URL || '';
export let base = fallback.replace(/\/+$/, '');
export async function loadBase() {
  base = (await AsyncStorage.getItem('library-url')) || base;
}
export async function setBase(value) {
  if (!value.trim()) {base=''; await AsyncStorage.removeItem('library-url'); return;}
  const url = value.trim().replace(/\/+$/, '');
  if (!/^https:\/\/[^/\s?#]+[^\s?#]*$/i.test(url)) throw Error('Введите HTTPS-адрес папки с главами');
  const response = await fetch(url+'/chapters.json');
  if (!response.ok) throw Error('Файл chapters.json недоступен');
  const data = await response.json();
  if (!getAllChapters().every(c => data[c]?.length === getChapterImages(c).length &&
    data[c].every((p,i)=>p.size===getChapterImages(c)[i].size && p.path===getChapterImages(c)[i].path))) {
    throw Error('Каталог не совпадает с этой версией читалки');
  }
  await AsyncStorage.setItem('library-url',url);
  base = url;
}
export async function pageUri(page) {
  try {
    if (await present(page)) return await localPage(page);
  } catch {}
  if (!base) throw Error('Импортируйте Leveling.webtoon');
  return base+'/'+page.path;
}
export async function savedChapters() {
  const sizes = await inventory();
  return getAllChapters().filter(c=>getChapterImages(c).every(p=>sizes[p.path]===p.size));
}
export async function download(c,progress,stopped) {
  if (!base) throw Error('Укажите адрес библиотеки');
  if (web && !window.caches) throw Error('Для скачивания нужен HTTPS');
  const pages = getChapterImages(c);
  for (const [i,page] of pages.entries()) {
    if (stopped()) return false;
    if (!await present(page)) await savePage(page,base+'/'+page.path);
    progress(Math.round(100*(i+1)/pages.length));
  }
  return true;
}
export async function remove(c) {
  for (const page of getChapterImages(c)) await removePage(page);
}

