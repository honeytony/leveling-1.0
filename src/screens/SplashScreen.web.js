import {preloadShelf} from '../hooks/useShelf';
import React, {useEffect} from 'react';
import './splash.css';

export default function SplashScreen({navigation}) {
  useEffect(() => {
    preloadShelf();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => navigation.replace('Shelf'), reduced ? 220 : 450);
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <div className="mb-intro">
      <Wordmark/>
    </div>
  );
}

export function Wordmark(){
  return (
    <svg viewBox="0 0 680 150" role="img" aria-label="MangaBox" fill="none" strokeWidth="25" strokeLinecap="round" strokeLinejoin="round">
      <g className="mb-manga" stroke="#fffaf3">
        <path d="M24 100Q22 22 34 22C46 22 53 60 62 60S79 22 90 22Q102 22 100 100"/>
        <path d="M178 53V100M178 76C178 42 134 44 134 77S178 110 178 76"/>
        <path d="M214 100V54M214 78C214 44 258 41 258 75V100"/>
        <path d="M336 53V99Q336 143 295 127M336 75C336 42 291 44 291 76S336 108 336 75"/>
        <path d="M414 53V100M414 76C414 42 370 44 370 77S414 110 414 76"/>
      </g>
      <g className="mb-box" stroke="#ff594d">
        <path d="M458 99V23C531 13 519 60 458 60C527 55 537 109 458 99Z"/>
        <ellipse cx="571" cy="76" rx="23" ry="25"/>
        <path d="M628 54Q645 76 658 100M659 54Q641 77 628 100"/>
      </g>
    </svg>
  );
}
