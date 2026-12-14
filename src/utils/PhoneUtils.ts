export const isTouchDevice = (): boolean => {
  return window.matchMedia('(pointer: coarse)').matches;
};

export const vibrate = (ms: number): void => {
  if ('vibrate' in navigator) navigator.vibrate(ms);
}

