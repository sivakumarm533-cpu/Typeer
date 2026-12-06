import { useEffect } from 'react';
import useLocalStorage from './useLocalStorage.js';

const preferred = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

export default function useTheme() {
  const [theme, setTheme] = useLocalStorage('tm:theme', preferred());
  const [style, setStyle] = useLocalStorage('tm:style', 'sticker');
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);
  useEffect(() => {
    document.documentElement.setAttribute('data-style', style);
  }, [style]);
  const toggle = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  return { theme, toggle, style, setStyle };
}
