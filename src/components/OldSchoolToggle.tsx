import React, { useState, useEffect } from 'react';

export const OldSchoolToggle: React.FC = () => {
  const savedStyle = localStorage.getItem('uiStyle') === 'oldschool';
  const [isOldSchool, setIsOldSchool] = useState<boolean>(savedStyle);

  useEffect(() => {
    if (isOldSchool) {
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
