import catalog from './chapters.json';

const chapters = Object.keys(catalog).map(Number).sort((a,b)=>a-b);
export const getAllChapters = () => chapters;
export const getChapterImages = chapter => catalog[chapter] || [];
export const chapterSize = c => getChapterImages(c).reduce((sum,p)=>sum+p.size,0);
export const megabytes = bytes => (bytes / 1048576).toFixed(1) + ' МБ';
