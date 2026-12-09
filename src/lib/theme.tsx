import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ThemeId = 'hibir' | 'navy' | 'forest' | 'gold';

export interface ThemeOption {
  id: ThemeId;
  name: string;
  description: string;
  isLight: boolean;
  swatchBg: string;
  swatchAccent: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'hibir',
    name: 'Hibir Classic',
    description: 'White & ivory with navy #0B1F3A, teal & gold',
    isLight: true,
    swatchBg: '#FFFFFF',
    swatchAccent: '#00A86B',
  },
  {
    id: 'navy',
    name: 'Royal Navy',
    description: 'Ethiopian navy blue with teal & gold',
    isLight: false,
    swatchBg: '#0B1F3A',
    swatchAccent: '#00A86B',
  },
  {
    id: 'forest',
    name: 'Highland Forest',
    description: 'Deep highland green with olive & lime',
    isLight: false,
    swatchBg: '#091811',
    swatchAccent: '#B2D235',
  },
  {
    id: 'gold',
    name: 'Imperial Gold',
    description: 'Warm bronze espresso with Ethiopian gold',
    isLight: false,
    swatchBg: '#1D170C',
    swatchAccent: '#D4AF37',
  },
];

const STORAGE_KEY = 'hibir_ui_theme';

function isValidTheme(value: string | null): value is ThemeId {
  return value === 'hibir' || value === 'navy' || value === 'forest' || value === 'gold';
}

export function getInitialTheme(): ThemeId {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'black') return 'hibir';
    if (isValidTheme(saved)) return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'hibir';
}

function applyThemeToDocument(themeId: ThemeId) {
  const root = document.documentElement;
  root.setAttribute('data-theme', themeId);
  root.style.colorScheme = themeId === 'hibir' ? 'light' : 'dark';
}

interface ThemeContextValue {
  theme: ThemeId;
  activeOption: ThemeOption;
  isLight: boolean;
  setTheme: (theme: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'hibir',
  activeOption: THEME_OPTIONS[0],
  isLight: true,
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(() => {
    const initial = getInitialTheme();
    if (typeof document !== 'undefined') {
      applyThemeToDocument(initial);
    }
    return initial;
  });

  useEffect(() => {
    applyThemeToDocument(theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const activeOption = THEME_OPTIONS.find((opt) => opt.id === theme) ?? THEME_OPTIONS[0];

  return (
    <ThemeContext.Provider
      value={{
        theme,
        activeOption,
        isLight: activeOption.isLight,
        setTheme: setThemeState,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
