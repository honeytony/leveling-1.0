import * as fs from 'expo-file-system/legacy';

const dir = fs.documentDirectory + 'library-v1/';
export function localPage(page) {
  return dir + page.path;
}
export async function present(page) {
  const info = await fs.getInfoAsync(localPage(page));
  return info.exists && info.size === page.size;
}
export async function savePage(page, url) {
  const dest = localPage(page);
  await fs.makeDirectoryAsync(dest.slice(0,dest.lastIndexOf('/')), {intermediates:true});
  const tmp = dest + '.part';
  try {
    const res = await fs.downloadAsync(url,tmp);
    if (res.status !== 200 || (await fs.getInfoAsync(tmp)).size !== page.size) {
      throw Error('Проверьте адрес и версию библиотеки.');
    }
    await fs.deleteAsync(dest,{idempotent:true});
    await fs.moveAsync({from:tmp,to:dest});
  } finally {
    await fs.deleteAsync(tmp,{idempotent:true});
  }
}
export const removePage = page => fs.deleteAsync(localPage(page),{idempotent:true});
export const inventory = () => require('react-native').NativeModules.LibraryImport.inventory();
