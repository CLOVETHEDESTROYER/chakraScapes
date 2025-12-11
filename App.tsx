
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CHAKRAS, BINAURAL_PRESETS } from './constants';
import type { Chakra, Volumes, BinauralPreset } from './types';
import { Mode } from './types';
import { useAudioEngine } from './hooks/useAudioEngine';
import { useSoundEffects } from './hooks/useSoundEffects';
import Visualizer, { VisualizerMode } from './components/Visualizer';
import { PlayIcon, PauseIcon, EyeIcon } from './components/icons';
import NatureSoundPlayer from './components/NatureSoundPlayer';
import SleepTimer from './components/SleepTimer';

const WAVE_TYPES: OscillatorType[] = ['sine', 'square', 'sawtooth', 'triangle'];

// Icons for Tab Navigation
const ToneIcon = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
    </svg>
);
const MixIcon = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
    </svg>
);

enum Tab {
    Tones = 'TONES',
    Mix = 'MIX',
    Visuals = 'VISUALS',
}

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>(Tab.Tones);
  const [mode, setMode] = useState<Mode>(Mode.Chakra);
  const [activeChakra, setActiveChakra] = useState<Chakra | null>(CHAKRAS[0]);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [waveType, setWaveType] = useState<OscillatorType>('sine');
  
  // Visualizer State
  const [visualizerMode, setVisualizerMode] = useState<VisualizerMode>('fractal');
  const [symmetryLevel, setSymmetryLevel] = useState<number>(6);

  const [activeBinauralPreset, setActiveBinauralPreset] = useState<BinauralPreset | null>(BINAURAL_PRESETS[2]); 
  const [binauralBaseFreq, setBinauralBaseFreq] = useState<number>(136.1);
  const [binauralBeatFreq, setBinauralBeatFreq] = useState<number>(BINAURAL_PRESETS[2].beatFrequency);
  
  const [volumes, setVolumes] = useState<Volumes>({ master: 0.7, tone: 0.8, nature: 0.5 });
  const [activeNatureSoundId, setActiveNatureSoundId] = useState<string | null>(null);
  const [isNatureSoundPlaying, setIsNatureSoundPlaying] = useState<boolean>(false);

  const [sleepTimerDuration, setSleepTimerDuration] = useState(0); 
  const [sleepTimerRemaining, setSleepTimerRemaining] = useState<number | null>(null);
  const timerIdRef = useRef<number | null>(null);
  const preFadeVolumesRef = useRef<Volumes | null>(null);

  const { playChakra, playBinaural, stop, setVolumes: setEngineVolumes, analyserNode, connectAudioElement, initAudio, disconnectAudioElement } = useAudioEngine();
  const { playClickOn, playClickOff, playModeSwitch } = useSoundEffects();

  useEffect(() => {
    setEngineVolumes(volumes);
  }, [volumes, setEngineVolumes]);
  
  useEffect(() => {
    if (isNatureSoundPlaying) {
        initAudio();
    }
  }, [isNatureSoundPlaying, initAudio]);

  const stopAllAudio = useCallback(() => {
    stop(); 
    setIsPlaying(false);
    setIsNatureSoundPlaying(false);
  }, [stop]);

  const handlePlayPause = useCallback(() => {
    initAudio(); 
    isPlaying ? playClickOff() : playClickOn();
    setIsPlaying(prev => !prev);
  }, [isPlaying, playClickOn, playClickOff, initAudio]);

  useEffect(() => {
    if (isPlaying) {
      initAudio();
      if (mode === Mode.Chakra && activeChakra) {
        playChakra(activeChakra.frequency, waveType);
      } else if (mode === Mode.Binaural) {
        playBinaural(binauralBaseFreq, binauralBeatFreq, waveType);
      }
    } else {
      stop();
    }
  }, [isPlaying, mode, activeChakra, binauralBaseFreq, binauralBeatFreq, waveType, playChakra, playBinaural, stop, initAudio]);
  
  const selectMode = (newMode: Mode) => {
    playModeSwitch();
    stop();
    setIsPlaying(false);
    setMode(newMode);
  };
  
  const selectChakra = (chakra: Chakra) => {
    selectMode(Mode.Chakra);
    setActiveChakra(chakra);
    if(isPlaying) playChakra(chakra.frequency, waveType);
  }
  
  const selectBinauralMode = () => {
    selectMode(Mode.Binaural);
    setActiveChakra(null);
    if (!activeBinauralPreset) {
        const defaultPreset = BINAURAL_PRESETS[2]; 
        setActiveBinauralPreset(defaultPreset);
        setBinauralBeatFreq(defaultPreset.beatFrequency);
    }
  }

  const handleSelectBinauralPreset = (preset: BinauralPreset) => {
    playClickOn();
    setActiveBinauralPreset(preset);
    setBinauralBeatFreq(preset.beatFrequency);
  };
  
  const handleSetTimer = useCallback((duration: number) => {
    if (duration > 0 && !isPlaying && !isNatureSoundPlaying) {
      initAudio();
    }
    if (timerIdRef.current) {
      clearInterval(timerIdRef.current);
      timerIdRef.current = null;
    }
    if (preFadeVolumesRef.current) {
        setVolumes(preFadeVolumesRef.current);
        preFadeVolumesRef.current = null;
    }
    setSleepTimerDuration(duration);
    if (duration > 0) setSleepTimerRemaining(duration * 60);
    else setSleepTimerRemaining(null);
  }, [isPlaying, isNatureSoundPlaying, initAudio]);
  
  useEffect(() => {
    if (sleepTimerDuration > 0 && !isPlaying && !isNatureSoundPlaying) {
      if (activeNatureSoundId) setIsNatureSoundPlaying(true);
      else setIsPlaying(true);
    }
  }, [sleepTimerDuration, isPlaying, isNatureSoundPlaying, activeNatureSoundId]);

  useEffect(() => {
    if (sleepTimerDuration > 0) {
      timerIdRef.current = window.setInterval(() => {
        setSleepTimerRemaining(prev => (prev !== null && prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (timerIdRef.current) {
        clearInterval(timerIdRef.current);
        timerIdRef.current = null;
      }
    };
  }, [sleepTimerDuration]);

  useEffect(() => {
    if (sleepTimerRemaining === null) return;
    const FADE_DURATION = 30;
    if (sleepTimerRemaining > 0 && sleepTimerRemaining <= FADE_DURATION) {
        setVolumes(currentVolumes => {
            if (!preFadeVolumesRef.current) preFadeVolumesRef.current = currentVolumes;
            const fadeRatio = sleepTimerRemaining / FADE_DURATION;
            const baseVols = preFadeVolumesRef.current;
            if (baseVols) {
                return {
                    master: baseVols.master * fadeRatio,
                    tone: baseVols.tone,
                    nature: baseVols.nature,
                };
            }
            return currentVolumes;
        });
    }
    if (sleepTimerRemaining <= 0) {
        stopAllAudio();
        if (preFadeVolumesRef.current) {
            setVolumes(preFadeVolumesRef.current);
            preFadeVolumesRef.current = null;
        }
        setSleepTimerDuration(0);
        setSleepTimerRemaining(null);
    }
  }, [sleepTimerRemaining, stopAllAudio]);

  const getCurrentColor = () => {
      if (mode === Mode.Chakra && activeChakra) return activeChakra.color;
      return '#ffffff';
  };

  const getCurrentFrequency = () => {
      if (mode === Mode.Chakra && activeChakra) return activeChakra.frequency;
      if (mode === Mode.Binaural) return binauralBaseFreq;
      return 432; // Fallback
  };

  return (
    <div className="fixed inset-0 bg-black text-white font-sans overflow-hidden flex flex-col">
      
      {/* VISUALIZER / HEADER SECTION */}
      <div className="relative flex-1 w-full flex flex-col items-center justify-center bg-gradient-to-b from-black via-gray-900 to-black">
        <div className="absolute inset-0 z-0 opacity-80 transition-all duration-1000">
            <Visualizer 
                analyserNode={analyserNode} 
                isPlaying={isPlaying || isNatureSoundPlaying} 
                primaryColor={getCurrentColor()} 
                mode={visualizerMode}
                frequency={getCurrentFrequency()}
                beatFrequency={mode === Mode.Binaural ? binauralBeatFreq : 0}
                symmetryLevel={symmetryLevel}
            />
        </div>
        
        {/* Overlay Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10">
            <div className="absolute top-6 w-full text-center px-4">
                <h1 className="text-xs tracking-[0.4em] uppercase text-gray-400">Chakra Soundscapes</h1>
            </div>

            <div className="text-center space-y-2 px-6">
                 {mode === Mode.Chakra && activeChakra ? (
                     <>
                        <div className="text-6xl font-thin tracking-wider opacity-90" style={{ textShadow: `0 0 30px ${activeChakra.color}55` }}>
                            {activeChakra.frequency}
                            <span className="text-2xl ml-2 text-gray-500">Hz</span>
                        </div>
                        <div className="text-lg font-light tracking-wide text-gray-300 uppercase">{activeChakra.name}</div>
                     </>
                 ) : (
                     <>
                        <div className="text-5xl font-thin tracking-wider opacity-90">
                            Binaural
                        </div>
                        <div className="text-sm font-light tracking-wide text-gray-400 uppercase mt-2">
                            Base: {binauralBaseFreq}Hz | Beat: {binauralBeatFreq}Hz
                        </div>
                     </>
                 )}
            </div>

            {/* Main Play Button */}
            <div className="mt-12 pointer-events-auto">
                <button 
                    onClick={handlePlayPause} 
                    className="w-24 h-24 rounded-full bg-white/5 backdrop-blur-sm border border-white/20 flex items-center justify-center transition-all duration-500 hover:scale-105 active:scale-95 hover:bg-white/10 group"
                    style={{ boxShadow: isPlaying ? `0 0 50px ${getCurrentColor()}33` : 'none' }}
                >
                    {isPlaying ? 
                        <PauseIcon className="w-8 h-8 text-white opacity-80 group-hover:opacity-100"/> : 
                        <PlayIcon className="w-8 h-8 text-white opacity-80 group-hover:opacity-100 ml-1"/>
                    }
                </button>
            </div>
        </div>
      </div>

      {/* CONTROLS PANEL (Bottom Sheet) */}
      <div className="bg-black/80 backdrop-blur-xl border-t border-gray-800 pb-6 flex-shrink-0 z-20 rounded-t-3xl -mt-6 relative shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
          
          {/* TABS HEADER */}
          <div className="flex justify-center gap-12 pt-6 pb-4">
              <button 
                onClick={() => setActiveTab(Tab.Tones)} 
                className={`flex flex-col items-center gap-1 transition-colors duration-300 ${activeTab === Tab.Tones ? 'text-white' : 'text-gray-600'}`}
              >
                  <ToneIcon className="w-6 h-6" />
                  <span className="text-[10px] uppercase tracking-wider font-bold">Generator</span>
              </button>
              <button 
                onClick={() => setActiveTab(Tab.Mix)} 
                className={`flex flex-col items-center gap-1 transition-colors duration-300 ${activeTab === Tab.Mix ? 'text-white' : 'text-gray-600'}`}
              >
                  <MixIcon className="w-6 h-6" />
                  <span className="text-[10px] uppercase tracking-wider font-bold">Mixer</span>
              </button>
              <button 
                onClick={() => setActiveTab(Tab.Visuals)} 
                className={`flex flex-col items-center gap-1 transition-colors duration-300 ${activeTab === Tab.Visuals ? 'text-white' : 'text-gray-600'}`}
              >
                  <EyeIcon className="w-6 h-6" />
                  <span className="text-[10px] uppercase tracking-wider font-bold">Visuals</span>
              </button>
          </div>

          {/* SCROLLABLE CONTENT AREA */}
          <div className="px-6 h-64 overflow-y-auto custom-scrollbar">
              
              {/* TONES TAB */}
              {activeTab === Tab.Tones && (
                  <div className="space-y-6 animate-fade-in">
                      
                      {/* Chakra Selector */}
                      <div className="space-y-2">
                          <label className="text-xs text-gray-500 uppercase tracking-wider font-bold">Frequencies</label>
                          <div className="flex overflow-x-auto gap-3 pb-2 -mx-6 px-6 no-scrollbar">
                              {CHAKRAS.map(chakra => (
                                  <button 
                                    key={chakra.id} 
                                    onClick={() => selectChakra(chakra)}
                                    className={`flex-shrink-0 w-12 h-12 rounded-full border transition-all duration-300 flex items-center justify-center relative ${mode === Mode.Chakra && activeChakra?.id === chakra.id ? 'border-white bg-white text-black' : 'border-gray-800 bg-gray-900 text-gray-500 hover:border-gray-600'}`}
                                  >
                                      <span className="text-xs font-bold">{chakra.symbol.charAt(0)}</span>
                                      {mode === Mode.Chakra && activeChakra?.id === chakra.id && (
                                          <span className="absolute inset-0 rounded-full animate-ping opacity-20" style={{ backgroundColor: chakra.color }}></span>
                                      )}
                                  </button>
                              ))}
                              <button 
                                onClick={selectBinauralMode}
                                className={`flex-shrink-0 px-4 h-12 rounded-full border transition-all duration-300 flex items-center justify-center ${mode === Mode.Binaural ? 'border-white bg-white text-black' : 'border-gray-800 bg-gray-900 text-gray-500'}`}
                              >
                                  <span className="text-xs font-bold">Binaural</span>
                              </button>
                          </div>
                      </div>

                      {/* Mode Specific Controls */}
                      {mode === Mode.Chakra && activeChakra && (
                          <div className="p-4 rounded-2xl bg-gray-900/50 border border-gray-800/50">
                              <p className="text-sm text-gray-400 leading-relaxed">{activeChakra.description}</p>
                          </div>
                      )}

                      {mode === Mode.Binaural && (
                           <div className="space-y-4">
                               <div className="flex overflow-x-auto gap-2 pb-1 -mx-6 px-6 no-scrollbar">
                                    {BINAURAL_PRESETS.map(preset => (
                                        <button
                                            key={preset.id}
                                            onClick={() => handleSelectBinauralPreset(preset)}
                                            className={`px-3 py-1.5 text-xs rounded-lg border whitespace-nowrap transition-colors ${
                                                activeBinauralPreset?.id === preset.id
                                                ? 'bg-gray-700 border-gray-600 text-white'
                                                : 'bg-transparent text-gray-500 border-gray-800'
                                            }`}
                                        >
                                            {preset.name} ({preset.range})
                                        </button>
                                    ))}
                               </div>
                               <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-gray-900/50 p-3 rounded-xl border border-gray-800/50">
                                        <label className="block text-xs text-gray-500 mb-1">Carrier</label>
                                        <input type="range" min="30" max="500" step="0.1" value={binauralBaseFreq} onChange={e => setBinauralBaseFreq(parseFloat(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-white"/>
                                        <div className="text-right text-xs text-white mt-1 font-mono">{binauralBaseFreq.toFixed(1)}Hz</div>
                                    </div>
                                    <div className="bg-gray-900/50 p-3 rounded-xl border border-gray-800/50">
                                        <label className="block text-xs text-gray-500 mb-1">Beat</label>
                                        <input type="range" min="0.5" max="40" step="0.1" value={binauralBeatFreq} onChange={e => setBinauralBeatFreq(parseFloat(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-white"/>
                                        <div className="text-right text-xs text-white mt-1 font-mono">{binauralBeatFreq.toFixed(1)}Hz</div>
                                    </div>
                               </div>
                           </div>
                      )}

                        {/* Wave Type */}
                        <div className="space-y-2">
                           <label className="text-xs text-gray-500 uppercase tracking-wider font-bold">Waveform</label>
                           <div className="grid grid-cols-4 gap-2">
                               {WAVE_TYPES.map(type => (
                                   <button
                                       key={type}
                                       onClick={() => setWaveType(type)}
                                       className={`py-2 text-[10px] uppercase tracking-wider rounded-lg border transition-all ${
                                           waveType === type
                                           ? 'bg-gray-800 border-gray-600 text-white'
                                           : 'bg-transparent text-gray-600 border-gray-800 hover:border-gray-700'
                                       }`}
                                   >
                                       {type}
                                   </button>
                               ))}
                           </div>
                        </div>
                  </div>
              )}

              {/* MIX TAB */}
              {activeTab === Tab.Mix && (
                  <div className="space-y-8 animate-fade-in">
                      
                      {/* Volume Sliders */}
                      <div className="space-y-4">
                          <div className="flex items-center gap-3">
                              <span className="text-xs font-bold w-12 text-gray-500 uppercase">Master</span>
                              <input type="range" min="0" max="1" step="0.01" value={volumes.master} onChange={e => setVolumes({...volumes, master: parseFloat(e.target.value)})} className="flex-1 h-1 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-white"/>
                          </div>
                          <div className="flex items-center gap-3">
                              <span className="text-xs font-bold w-12 text-gray-500 uppercase">Tone</span>
                              <input type="range" min="0" max="1" step="0.01" value={volumes.tone} onChange={e => setVolumes({...volumes, tone: parseFloat(e.target.value)})} className="flex-1 h-1 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-white"/>
                          </div>
                          <div className="flex items-center gap-3">
                              <span className="text-xs font-bold w-12 text-gray-500 uppercase">Nature</span>
                              <input type="range" min="0" max="1" step="0.01" value={volumes.nature} onChange={e => setVolumes({...volumes, nature: parseFloat(e.target.value)})} className="flex-1 h-1 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-white"/>
                          </div>
                      </div>

                      <hr className="border-gray-800" />

                      {/* Nature Sounds */}
                      <div className="space-y-2">
                          <div className="flex justify-between items-center">
                             <label className="text-xs text-gray-500 uppercase tracking-wider font-bold">Ambience</label>
                             <div className="flex items-center gap-2">
                                 <span className="text-[10px] text-gray-500">{isNatureSoundPlaying ? 'Playing' : 'Paused'}</span>
                                 <button onClick={() => setIsNatureSoundPlaying(!isNatureSoundPlaying)} disabled={!activeNatureSoundId} className="w-6 h-6 rounded-full bg-gray-800 flex items-center justify-center disabled:opacity-30">
                                     {isNatureSoundPlaying ? <PauseIcon className="w-3 h-3"/> : <PlayIcon className="w-3 h-3"/>}
                                 </button>
                             </div>
                          </div>
                          <NatureSoundPlayer 
                            activeSoundId={activeNatureSoundId} 
                            setActiveSoundId={setActiveNatureSoundId} 
                            isPlaying={isNatureSoundPlaying}
                            setIsPlaying={setIsNatureSoundPlaying}
                            connectAudioNode={connectAudioElement}
                            disconnectAudioNode={disconnectAudioElement}
                            initAudio={initAudio}
                            playClickOn={playClickOn}
                            playClickOff={playClickOff}
                          />
                      </div>

                      <hr className="border-gray-800" />

                      {/* Sleep Timer */}
                      <SleepTimer 
                        duration={sleepTimerDuration} 
                        setDuration={handleSetTimer} 
                        remainingTime={sleepTimerRemaining} 
                        playClickOn={playClickOn}
                        playClickOff={playClickOff}
                      />
                  </div>
              )}

              {/* VISUALS TAB */}
              {activeTab === Tab.Visuals && (
                  <div className="space-y-8 animate-fade-in">
                      <div className="p-4 rounded-2xl bg-gray-900/50 border border-gray-800/50 space-y-4">
                          <div className="space-y-2">
                              <label className="text-xs text-gray-500 uppercase tracking-wider font-bold">Mode</label>
                              <div className="grid grid-cols-2 gap-3">
                                  <button
                                      onClick={() => setVisualizerMode('fractal')}
                                      className={`py-3 px-4 rounded-xl border text-sm font-medium transition-all duration-300 ${
                                          visualizerMode === 'fractal'
                                          ? 'bg-gray-800 border-gray-600 text-white shadow-lg shadow-white/5'
                                          : 'bg-transparent text-gray-500 border-gray-800 hover:bg-gray-800/50'
                                      }`}
                                  >
                                      Fractal
                                      <span className="block text-[10px] font-normal text-gray-500 mt-1">Kaleidoscope Geometry</span>
                                  </button>
                                  <button
                                      onClick={() => setVisualizerMode('cymatics')}
                                      className={`py-3 px-4 rounded-xl border text-sm font-medium transition-all duration-300 ${
                                          visualizerMode === 'cymatics'
                                          ? 'bg-gray-800 border-gray-600 text-white shadow-lg shadow-white/5'
                                          : 'bg-transparent text-gray-500 border-gray-800 hover:bg-gray-800/50'
                                      }`}
                                  >
                                      Cymatics
                                      <span className="block text-[10px] font-normal text-gray-500 mt-1">Physics Simulation</span>
                                  </button>
                              </div>
                          </div>
                          
                          {visualizerMode === 'fractal' && (
                            <div className="pt-4 border-t border-gray-800">
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-xs text-gray-500 uppercase tracking-wider font-bold">Symmetry</label>
                                    <span className="text-[10px] font-mono text-white bg-gray-800 px-2 py-0.5 rounded">{symmetryLevel}x</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="3" 
                                    max="12" 
                                    step="1" 
                                    value={symmetryLevel} 
                                    onChange={(e) => setSymmetryLevel(parseInt(e.target.value))}
                                    className="w-full h-1 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-white"
                                />
                            </div>
                          )}

                          {visualizerMode === 'cymatics' && (
                              <div className="text-[10px] text-gray-500 leading-relaxed pt-2 border-t border-gray-800">
                                  <p>
                                      Simulates "Chladni Figures" (sand on a vibrating plate). 
                                      Particles migrate to nodal lines based on the current frequency ({Math.round(getCurrentFrequency())}Hz).
                                  </p>
                              </div>
                          )}
                      </div>
                  </div>
              )}
          </div>
      </div>
    </div>
  );
};

export default App;
