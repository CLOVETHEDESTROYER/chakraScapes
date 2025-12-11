import React from 'react';

interface SleepTimerProps {
  duration: number; // in minutes
  setDuration: (duration: number) => void;
  remainingTime: number | null; // in seconds
  playClickOn: () => void;
  playClickOff: () => void;
}

const TIMER_OPTIONS = [15, 30, 45, 60];

const SleepTimer: React.FC<SleepTimerProps> = ({ duration, setDuration, remainingTime, playClickOn, playClickOff }) => {
  const formatTime = (seconds: number) => {
    if (seconds < 0) seconds = 0;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSetDuration = (newDuration: number) => {
    if (newDuration === 0) {
      playClickOff();
    } else {
      playClickOn();
    }
    setDuration(newDuration);
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <label className="text-xs text-gray-500 uppercase tracking-wider font-bold">Sleep Timer</label>
        {remainingTime !== null && (
          <span className="text-xs font-mono text-white bg-gray-800 px-2 py-0.5 rounded">{formatTime(remainingTime)}</span>
        )}
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => handleSetDuration(0)}
          className={`flex-1 py-2 text-xs rounded-lg border transition-all duration-200 ${
            duration === 0
              ? 'bg-gray-800 border-gray-600 text-white'
              : 'bg-transparent text-gray-600 border-gray-800 hover:border-gray-700'
          }`}
        >
          Off
        </button>
        {TIMER_OPTIONS.map(opt => (
          <button
            key={opt}
            onClick={() => handleSetDuration(opt)}
            className={`flex-1 py-2 text-xs rounded-lg border transition-all duration-200 ${
              duration === opt
                ? 'bg-gray-800 border-gray-600 text-white'
                : 'bg-transparent text-gray-600 border-gray-800 hover:border-gray-700'
            }`}
          >
            {opt}m
          </button>
        ))}
      </div>
    </div>
  );
};

export default SleepTimer;