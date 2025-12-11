import React, { useRef, useCallback } from 'react';
import { UI_SOUNDS } from '../constants';

export const useSoundEffects = () => {
  const clickOnRef = useRef<HTMLAudioElement | null>(null);
  const clickOffRef = useRef<HTMLAudioElement | null>(null);
  const modeSwitchRef = useRef<HTMLAudioElement | null>(null);

  const playSound = useCallback((audioRef: React.MutableRefObject<HTMLAudioElement | null>, soundUrl: string) => {
    // Lazy initialization: create the Audio object on the first play request.
    if (!audioRef.current) {
        if (typeof Audio !== 'undefined') {
            const audio = new Audio(soundUrl);
            audio.preload = 'auto';
            audio.volume = 0.3;
            audio.crossOrigin = 'anonymous';
            audioRef.current = audio;
        }
    }
    
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(error => {
        // Ignore errors, especially on browsers that block autoplay
        if (error.name !== 'NotAllowedError') {
          console.error("Error playing sound effect:", error);
        }
      });
    }
  }, []);

  const playClickOn = useCallback(() => playSound(clickOnRef, UI_SOUNDS.clickOn), [playSound]);
  const playClickOff = useCallback(() => playSound(clickOffRef, UI_SOUNDS.clickOff), [playSound]);
  const playModeSwitch = useCallback(() => playSound(modeSwitchRef, UI_SOUNDS.modeSwitch), [playSound]);
  
  return { playClickOn, playClickOff, playModeSwitch };
};
