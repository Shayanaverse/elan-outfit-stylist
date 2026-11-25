import { useTheme } from '@/context/ThemeContext';
import colors from '@/constants/colors';

/** Uses the app's saved appearance choice, independently of device settings. */
export function useColors() {
  const { theme } = useTheme();
  const palette = colors[theme];
  return { ...palette, radius: colors.radius };
}
