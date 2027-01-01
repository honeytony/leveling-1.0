import {NativeModules,DeviceEventEmitter} from 'react-native';
import catalog from '../utils/chapters.json';
import checks from '../utils/checks.json';
const importer = NativeModules.LibraryImport;
export function cancelImport(){ importer.cancel(); }
export async function importFile(progress,preview){
  const sub = DeviceEventEmitter.addListener('libraryProgress',progress);
  const coverSub = preview && DeviceEventEmitter.addListener('libraryCover',cover=>preview({cover}));
  try {
    return await importer.pick(JSON.stringify(Object.values(catalog).flat()),JSON.stringify(checks));
  } finally {sub.remove();coverSub?.remove()}
}
