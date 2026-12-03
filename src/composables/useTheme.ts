import { ref } from 'vue';

export type AppTheme = 'dark' | 'light';

const STORAGE_KEY = 'jt-theme';
const currentTheme = ref<AppTheme>('dark');
let initialized = false;

function applyTheme(theme: AppTheme): void {
  currentTheme.value = theme;
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme);
  }
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, theme);
  }
}

export function initTheme(): void {
  if (initialized) {
    return;
  }
  initialized = true;
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
  applyTheme(saved === 'light' ? 'light' : 'dark');
}

export function useTheme() {
  initTheme();

  function toggleTheme(): void {
    applyTheme(currentTheme.value === 'dark' ? 'light' : 'dark');
  }

  return {
    theme: currentTheme,
    toggleTheme,
    setTheme: applyTheme,
  };
}
