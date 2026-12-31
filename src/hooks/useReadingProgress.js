import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState, useCallback } from 'react';

export function useReadingProgress(id) {
  const suffix=id?'/'+id:'';
  const STORAGE_KEY='@reading_progress'+suffix;
  const READ_CHAPTERS_KEY='@read_chapters'+suffix;
  const [ready,setReady] = useState(false);
  const [lastRead, setLastRead] = useState({ chapter: 0, imageIndex: 0 });
  const [readChapters, setReadChapters] = useState([]);

  const loadProgress = useCallback(async () => {
    try {
      const savedProgress = await AsyncStorage.getItem(STORAGE_KEY);
      if (savedProgress) {
        setLastRead(JSON.parse(savedProgress));
      }

      const savedReadChapters = await AsyncStorage.getItem(READ_CHAPTERS_KEY);
      if (savedReadChapters) {
        setReadChapters(JSON.parse(savedReadChapters));
      }
      
    } catch (error) {
      console.error('Ошибка загрузки прогресса:', error);
    } finally { setReady(true); }
  }, [id]);

  // Загрузка при монтировании
  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  const saveProgress = useCallback(async (chapter, imageIndex, fraction=0, mode='vertical') => {
    try {
      const progress = { chapter, imageIndex, fraction, mode };
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
      setLastRead(progress);
    } catch (error) {
      console.error('Ошибка сохранения прогресса:', error);
    }
  }, [id]);

  const markChapterAsRead = useCallback(async (chapter) => {
    try {
      if (!readChapters.includes(chapter)) {
        const updated = [...readChapters, chapter];
        await AsyncStorage.setItem(READ_CHAPTERS_KEY, JSON.stringify(updated));
        setReadChapters(updated);
      }
    } catch (error) {
      console.error('Ошибка отметки главы:', error);
    }
  }, [readChapters,id]);

  return {
    ready, lastRead,
    readChapters,
    saveProgress,
    markChapterAsRead,
    loadProgress, // Экспортируем метод перезагрузки
  };
}

