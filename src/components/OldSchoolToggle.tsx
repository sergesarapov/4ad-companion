import React, { useState, useEffect } from 'react';

const FONT_LINK_ID = 'oldschool-fonts';
const FONT_URL =
  'https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400..700&family=Press+Start+2P&display=swap';

// Fonts are only requested once the player opts into the old-school style.
const ensureOldSchoolFonts = (): void => {
  if (document.getElementById(FONT_LINK_ID)) return;
  const link = document.createElement('link');
  link.id = FONT_LINK_ID;
  link.rel = 'stylesheet';
  link.href = FONT_URL;
  document.head.appendChild(link);
};

export const OldSchoolToggle: React.FC = () => {
  const savedStyle = localStorage.getItem('uiStyle') === 'oldschool';
  const [isOldSchool, setIsOldSchool] = useState<boolean>(savedStyle);

  useEffect(() => {
    if (isOldSchool) {
      ensureOldSchoolFonts();
      document.documentElement.classList.add('oldschool');
      localStorage.setItem('uiStyle', 'oldschool');
    } else {
      document.documentElement.classList.remove('oldschool');
      localStorage.setItem('uiStyle', 'modern');
    }
  }, [isOldSchool]);

  return (
    <button
      onClick={() => setIsOldSchool(!isOldSchool)}
      className="p-2 rounded bg-gray-200 text-black dark:bg-gray-800 dark:text-white"
      title="Toggle old-school style"
    >
      <span className="mr-2 text-sm text-gray-700 dark:text-gray-300">
        {isOldSchool ? 'Old-school' : 'Modern'}
      </span>
      {isOldSchool ? '⚔️' : '📄'}
    </button>
  );
};
