// store/theme.store.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, ThemeName } from '../constants/design-tokens';

interface ThemeState {
  themeName: ThemeName;
  colors: typeof Colors['galaxy'];
  isDark: boolean;
  setTheme: (name: ThemeName) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      themeName: 'galaxy',
      colors: Colors.galaxy,
      isDark: true,
      setTheme: (name) => set({
        themeName: name,
        colors: Colors[name],
        isDark: Colors[name].isDark,
      }),
    }),
    {
      name: 'kokab-theme',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ themeName: state.themeName }),
      onRehydrateStorage: () => (state) => {
        if (state?.themeName) {
          state.colors = Colors[state.themeName];
          state.isDark  = Colors[state.themeName].isDark;
        }
      },
    }
  )
);
