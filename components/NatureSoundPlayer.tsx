import React, { useRef, useEffect } from 'react';
import type { NatureSound } from '../types';
import { NATURE_SOUNDS } from '../constants';

interface NatureSoundPlayerProps {
    activeSoundId: string | null;
    setActiveSoundId: (id: string | null) => void;
    isPlaying: boolean;
    setIsPlaying: (isPlaying: boolean | ((prevState: boolean) => boolean)) => void;
    connectAudioNode: (element: HTMLAudioElement) => void;
    disconnectAudioNode: () => void;
    initAudio: () => void;
    playClickOn: () => void;
    playClickOff: () => void;
}

const NatureSoundPlayer: React.FC<NatureSoundPlayerProps> = ({ activeSoundId, setActiveSoundId, isPlaying, setIsPlaying, connectAudioNode, disconnectAudioNode, initAudio, playClickOn, playClickOff }) => {
    const audioRef = useRef<HTMLAudioElement>(null);

    useEffect(() => {
        if (audioRef.current) {
            connectAudioNode(audioRef.current);
        }
        return () => {
            disconnectAudioNode();
        };
    }, [connectAudioNode, disconnectAudioNode]);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        const sound = NATURE_SOUNDS.find(s => s.id === activeSoundId);

        if (sound && audio.src !== sound.url) {
            audio.src = sound.url;
        } else if (!sound) {
            audio.pause();
            audio.removeAttribute('src');
            setIsPlaying(false);
            return;
        }

        const playAudio = async () => {
            try {
                await audio.play();
            } catch (error: any) {
                if (error.name !== 'AbortError') {
                    console.error("Error playing audio:", error);
                }
            }
        };

        if (isPlaying) {
            if (audio.readyState < HTMLMediaElement.HAVE_ENOUGH_DATA) {
                const canPlayListener = () => playAudio();
                audio.addEventListener('canplay', canPlayListener, { once: true });
            } else {
                playAudio();
            }
        } else {
            audio.pause();
        }

    }, [isPlaying, activeSoundId, setIsPlaying]);

    const handleSelectSound = (sound: NatureSound) => {
        initAudio();
        if (activeSoundId === sound.id) {
            // Toggle off if clicking same sound
            setActiveSoundId(null);
            setIsPlaying(false);
            playClickOff();
        } else {
            playClickOn();
            setActiveSoundId(sound.id);
            setIsPlaying(true);
        }
    };

    return (
        <div className="flex overflow-x-auto gap-3 pb-2 -mx-6 px-6 no-scrollbar">
            {NATURE_SOUNDS.map(sound => (
                <button
                    key={sound.id}
                    onClick={() => handleSelectSound(sound)}
                    className={`flex-shrink-0 px-4 py-3 rounded-xl border transition-all duration-300 flex flex-col items-center min-w-[80px] ${
                        activeSoundId === sound.id
                            ? 'bg-gray-800 border-gray-500 text-white'
                            : 'bg-transparent text-gray-500 border-gray-800 hover:bg-gray-900'
                    }`}
                >
                    <span className="text-xs font-medium">{sound.name}</span>
                    {activeSoundId === sound.id && isPlaying && (
                        <div className="flex gap-0.5 mt-2 h-2 items-end">
                            <div className="w-0.5 bg-white animate-[bounce_1s_infinite]"></div>
                            <div className="w-0.5 bg-white animate-[bounce_1.2s_infinite]"></div>
                            <div className="w-0.5 bg-white animate-[bounce_0.8s_infinite]"></div>
                        </div>
                    )}
                </button>
            ))}
            <audio ref={audioRef} loop crossOrigin="anonymous" />
        </div>
    );
};

export default NatureSoundPlayer;