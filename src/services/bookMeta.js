import * as fs from 'expo-file-system/legacy';
const file=key=>fs.documentDirectory+key+'.json';
export const writeMeta=(key,text)=>fs.writeAsStringAsync(file(key),text);
export const readMeta=key=>fs.readAsStringAsync(file(key));
export const removeMeta=key=>fs.deleteAsync(file(key),{idempotent:true});
