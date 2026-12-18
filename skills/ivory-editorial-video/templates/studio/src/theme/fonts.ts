import { continueRender, delayRender, staticFile } from 'remotion';
import { loadFont } from '@remotion/fonts';

let fontsLoaded = false;

/**
 * Load bundled local studio fonts via @remotion/fonts so renders never
 * silently fall back across different machines.
 */
export function loadStudioFonts(): void {
  if (fontsLoaded || typeof window === 'undefined') {
    return;
  }
  fontsLoaded = true;

  const handle = delayRender('Loading bundled studio fonts');
  Promise.allSettled([
    loadFont({
      family: 'JetBrains Mono Studio',
      url: staticFile('fonts/JetBrainsMono-Bold.woff2'),
      weight: '700',
      format: 'woff2',
    }),
    loadFont({
      family: 'Alibaba PuHuiTi Studio',
      url: staticFile('fonts/Alibaba-PuHuiTi-Regular.otf'),
      weight: '400 800',
      format: 'opentype',
    }),
    loadFont({
      family: 'Noto Sans SC Studio',
      url: staticFile('fonts/NotoSansSC-VF.ttf'),
      weight: '100 900',
      format: 'truetype',
    }),
  ]).finally(() => {
    continueRender(handle);
  });
}
