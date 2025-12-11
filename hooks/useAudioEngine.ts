
import { useRef, useCallback, useEffect, useState } from 'react';
import type { Volumes } from '../types';

export const useAudioEngine = () => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const toneGainRef = useRef<GainNode | null>(null);
  const natureGainRef = useRef<GainNode | null>(null);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  const leftOscillatorRef = useRef<OscillatorNode | null>(null);
  const rightOscillatorRef = useRef<OscillatorNode | null>(null);
  const natureSourceRef = useRef<MediaElementAudioSourceNode | null>(null);

  const isPlayingRef = useRef(false);

  const initAudio = useCallback(() => {
    if (!audioContextRef.current) {
      // FIX: Cast window to `any` to support `webkitAudioContext` for older browsers without TypeScript errors.
      const context = new (window.AudioContext || (window as any).webkitAudioContext)();
      const masterGain = context.createGain();
      const toneGain = context.createGain();
      const natureGain = context.createGain();
      const analyser = context.createAnalyser();

      analyser.fftSize = 2048;

      masterGain.connect(context.destination);
      toneGain.connect(analyser);
      natureGain.connect(analyser);
      analyser.connect(masterGain);

      audioContextRef.current = context;
      masterGainRef.current = masterGain;
      toneGainRef.current = toneGain;
      natureGainRef.current = natureGain;
      setAnalyserNode(analyser);
    }

    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
  }, []);
  
  const stop = useCallback(() => {
    if (leftOscillatorRef.current) {
      try {
        leftOscillatorRef.current.stop();
      } catch (e) {
        // Ignore error if oscillator is already stopped
      }
      leftOscillatorRef.current.disconnect();
      leftOscillatorRef.current = null;
    }
    if (rightOscillatorRef.current) {
      try {
        rightOscillatorRef.current.stop();
      } catch (e) {
        // Ignore error if oscillator is already stopped
      }
      rightOscillatorRef.current.disconnect();
      rightOscillatorRef.current = null;
    }
    isPlayingRef.current = false;
  }, []);

  const playChakra = useCallback((frequency: number, waveType: OscillatorType = 'sine') => {
    if (!audioContextRef.current || !toneGainRef.current) return;
    stop();
    const context = audioContextRef.current;
    const toneGain = toneGainRef.current;

    const oscillator = context.createOscillator();
    oscillator.type = waveType;
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    oscillator.connect(toneGain);
    oscillator.start();
    
    leftOscillatorRef.current = oscillator;
    isPlayingRef.current = true;
  }, [stop]);

  const playBinaural = useCallback((baseFrequency: number, beatFrequency: number, waveType: OscillatorType = 'sine') => {
    if (!audioContextRef.current || !toneGainRef.current) return;
    stop();
    const context = audioContextRef.current;
    const toneGain = toneGainRef.current;

    const leftFreq = baseFrequency - (beatFrequency / 2);
    const rightFreq = baseFrequency + (beatFrequency / 2);

    const merger = context.createChannelMerger(2);
    merger.connect(toneGain);

    const leftOsc = context.createOscillator();
    leftOsc.type = waveType;
    leftOsc.frequency.setValueAtTime(leftFreq, context.currentTime);
    const leftPanner = context.createStereoPanner();
    leftPanner.pan.setValueAtTime(-1, context.currentTime);
    leftOsc.connect(leftPanner).connect(merger, 0, 0);
    leftOsc.start();

    const rightOsc = context.createOscillator();
    rightOsc.type = waveType;
    rightOsc.frequency.setValueAtTime(rightFreq, context.currentTime);
    const rightPanner = context.createStereoPanner();
    rightPanner.pan.setValueAtTime(1, context.currentTime);
    rightOsc.connect(rightPanner).connect(merger, 0, 1);
    rightOsc.start();

    leftOscillatorRef.current = leftOsc;
    rightOscillatorRef.current = rightOsc;
    isPlayingRef.current = true;
  }, [stop]);
  
  const setVolumes = useCallback((volumes: Volumes) => {
      if(masterGainRef.current && toneGainRef.current && natureGainRef.current && audioContextRef.current) {
          masterGainRef.current.gain.setValueAtTime(volumes.master, audioContextRef.current.currentTime);
          toneGainRef.current.gain.setValueAtTime(volumes.tone, audioContextRef.current.currentTime);
          natureGainRef.current.gain.setValueAtTime(volumes.nature, audioContextRef.current.currentTime);
      }
  }, []);

  const connectAudioElement = useCallback((element: HTMLAudioElement) => {
    const context = audioContextRef.current;
    const natureInput = natureGainRef.current;

    if (context && natureInput && element && !natureSourceRef.current) {
        const source = context.createMediaElementSource(element);
        source.connect(natureInput);
        natureSourceRef.current = source;
    }
  }, [analyserNode]);
  
  const disconnectAudioElement = useCallback(() => {
    if (natureSourceRef.current) {
        natureSourceRef.current.disconnect();
        natureSourceRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stop();
      if (audioContextRef.current) {
        audioContextRef.current.close().then(() => {
            audioContextRef.current = null;
            masterGainRef.current = null;
            toneGainRef.current = null;
            natureGainRef.current = null;
            setAnalyserNode(null);
            leftOscillatorRef.current = null;
            rightOscillatorRef.current = null;
            natureSourceRef.current = null;
        });
      }
    };
  }, [stop]);

  return { playChakra, playBinaural, stop, setVolumes, analyserNode, isEnginePlaying: isPlayingRef.current, connectAudioElement, initAudio, disconnectAudioElement };
};