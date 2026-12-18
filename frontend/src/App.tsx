import { flushSync } from 'react-dom';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useEffect, useState } from 'react';
import { AppPage, ThemePreference } from './data/whiteoutData';
import { LandingScreen } from './screens/LandingScreen';
import { Journey } from './Journey';

import { ResearchScreen } from './screens/ResearchScreen';

function getInitialPage(): AppPage {
  const hash = window.location.hash.replace('#', '');
  if (hash === 'planner' || hash === 'comparison' || hash === 'research' || hash === 'landing') {
    return hash;
  }
  return 'landing';
}

function getInitialTheme(): ThemePreference {
  try {
    const saved = window.localStorage.getItem('whiteout-theme');
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>(getInitialPage);
  const [theme, setTheme] = useState<ThemePreference>(getInitialTheme);
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : false
  );

  // Shared Journey State across Landing, Planner, and Comparison
  const [origin, setOrigin] = useState<string>('New Delhi');
  const [destination, setDestination] = useState<string>('Chandigarh');
  const [departureTime, setDepartureTime] = useState<string>('04:30');

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const isDark = theme === 'dark' || (theme === 'system' && systemDark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem('whiteout-theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [isDark, theme]);

  useEffect(() => {
    const onHashChange = () => {
      const page = getInitialPage();
      if (page === currentPage) return;
      const show = () => {
        flushSync(() => setCurrentPage(page));
        window.scrollTo({ top: 0, behavior: 'instant' });
      };
      if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.startViewTransition(show);
      } else show();
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [currentPage]);

  const handleNavigate = (page: AppPage) => {
    if (window.location.hash !== '#'+page) window.location.hash = page;
    else window.scrollTo({top:0, behavior:'instant'});
  };

  const handleLaunchPlanner = (nextOrigin: string, nextDest: string, nextTime: string) => {
    setOrigin(nextOrigin);
    setDestination(nextDest);
    setDepartureTime(nextTime);
    handleNavigate('planner');
  };

  if (currentPage === 'planner' || currentPage === 'comparison') {
    return <Journey currentPage={currentPage} onNavigate={handleNavigate}
      theme={theme} onThemeChange={setTheme} origin={origin} destination={destination}
      departure={departureTime} />;
  }

  if (currentPage === 'research') {
    return (
      <ResearchScreen
        onNavigate={handleNavigate}
        theme={theme}
        isDark={isDark}
        onThemeChange={setTheme}
      />
    );
  }

  return (
    <LandingScreen
      onNavigate={handleNavigate}
      theme={theme}
      isDark={isDark}
      onThemeChange={setTheme}
      origin={origin}
      destination={destination}
      departureTime={departureTime}
      onLaunchPlanner={handleLaunchPlanner}
    />
  );
}