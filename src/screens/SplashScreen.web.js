import React, {useEffect} from 'react';
import './splash.css';

export default function SplashScreen({navigation}) {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => navigation.replace('Shelf'), reduced ? 220 : 1000);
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
      <svg viewBox="0 0 690 180" role="img" aria-label="MangaBox" fillRule="evenodd">
        <g transform="translate(48 36) skewX(-16)">
          <g className="mb-manga" fill="#fffaf3">
            <path d="M0 117V0H32L46 52 61 0H94V98H68V40L48 98H38L24 40V95Z"/>
            <path id="mb-a" d="M106 22H153Q165 22 165 36V98H141V92Q135 98 124 98H111Q98 98 98 84V66Q98 50 115 50H141V46Q141 41 136 41H106ZM141 65H127Q122 65 122 70V76Q122 81 127 81H134Q141 81 141 74Z"/>
            <path d="M171 22H195V29Q201 22 211 22H222Q238 22 238 38V98H214V48Q214 42 208 42H202Q195 42 195 49V98H171Z"/>
            <path d="M310 22V104Q310 126 286 126H240L254 106H280Q286 106 286 100V91Q280 97 271 97H260Q244 97 244 81V39Q244 22 261 22H273Q281 22 286 28V22ZM286 49Q286 42 280 42H274Q268 42 268 48V72Q268 78 274 78H280Q286 78 286 72Z"/>
            <use href="#mb-a" x="218"/>
          </g>
          <g className="mb-box" fill="#ff2915">
            <path d="M389 0H448Q469 0 469 19V32Q469 44 457 48Q470 51 470 65V78Q470 98 448 98H411L389 107ZM416 20V39H436Q443 39 443 32V26Q443 20 436 20ZM416 58V78H437Q444 78 444 72V64Q444 58 437 58Z"/>
            <path d="M475 40Q475 22 493 22H522Q540 22 540 40V80Q540 98 522 98H493Q475 98 475 80ZM499 48V72Q499 79 505 79H511Q517 79 517 72V48Q517 41 511 41H505Q499 41 499 48Z"/>
            <path d="M540 22H569L580 43 593 22H621L596 59 619 98H590L579 77 564 101 527 123 563 59Z"/>
          </g>
        </g>
        <path className="mb-streak" fill="#ff2915" d="M24 165L218 137 199 145 256 139Z M372 33L656 4 553 23 565 17Z"/>
      </svg>
  );
}
