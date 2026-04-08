'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

type Mode = 'pomodoro' | 'stopwatch' | 'countdown';

export default function TimerPage() {
  const [mode, setMode] = useState<Mode>('pomodoro');
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(25 * 60); // 25 min default
  const [elapsed, setElapsed] = useState(0); // for stopwatch
  const [pomodoroMinutes, setPomodoroMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [isBreak, setIsBreak] = useState(false);
  const [sessions, setSessions] = useState(0);
  const [countdownInput, setCountdownInput] = useState('5');
  const intervalRef = useRef<NodeJS.Timeout>(null);

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const notify = useCallback((title: string) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('BOSS Timer', { body: title, icon: '⏱️' });
    }
    // Also play a beep
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      osc.frequency.value = 800;
      osc.connect(ctx.destination);
      osc.start();
      setTimeout(() => osc.stop(), 200);
    } catch { /* */ }
  }, []);

  useEffect(() => {
    if ('Notification' in window) Notification.requestPermission();
  }, []);

  useEffect(() => {
    if (!running) { if (intervalRef.current) clearInterval(intervalRef.current); return; }

    intervalRef.current = setInterval(() => {
      if (mode === 'stopwatch') {
        setElapsed((e) => e + 1);
      } else {
        setSeconds((s) => {
          if (s <= 1) {
            setRunning(false);
            if (mode === 'pomodoro') {
              if (!isBreak) {
                setSessions((p) => p + 1);
                notify('Focus session complete! Take a break.');
                setIsBreak(true);
                return breakMinutes * 60;
              } else {
                notify('Break over! Time to focus.');
                setIsBreak(false);
                return pomodoroMinutes * 60;
              }
            } else {
              notify('Timer finished!');
              return 0;
            }
          }
          return s - 1;
        });
      }
    }, 1000);

    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running, mode, isBreak, pomodoroMinutes, breakMinutes, notify]);

  const reset = () => {
    setRunning(false);
    if (mode === 'pomodoro') { setSeconds(pomodoroMinutes * 60); setIsBreak(false); }
    else if (mode === 'stopwatch') setElapsed(0);
    else setSeconds(parseInt(countdownInput) * 60 || 300);
  };

  const switchMode = (m: Mode) => {
    setRunning(false);
    setMode(m);
    if (m === 'pomodoro') setSeconds(pomodoroMinutes * 60);
    else if (m === 'stopwatch') setElapsed(0);
    else setSeconds(parseInt(countdownInput) * 60 || 300);
  };

  const progress = mode === 'pomodoro'
    ? 1 - seconds / ((isBreak ? breakMinutes : pomodoroMinutes) * 60)
    : mode === 'countdown'
    ? 1 - seconds / (parseInt(countdownInput) * 60 || 300)
    : 0;

  const displayTime = mode === 'stopwatch' ? formatTime(elapsed) : formatTime(seconds);

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-md mx-auto px-4 py-8">
        {/* Mode tabs */}
        <div className="flex gap-1 mb-8 bg-gray-100 p-1 rounded-lg">
          {([['pomodoro', '🍅 Pomodoro'], ['stopwatch', '⏱ Stopwatch'], ['countdown', '⏳ Countdown']] as [Mode, string][]).map(([m, label]) => (
            <button key={m} onClick={() => switchMode(m)}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${mode === m ? 'bg-white shadow-sm' : 'text-gray-500'}`}>
              {label}
            </button>
          ))}
        </div>

        {/* Timer display */}
        <div className="text-center mb-8">
          {/* Progress ring */}
          <div className="relative inline-flex items-center justify-center mb-4">
            <svg width="220" height="220" className="-rotate-90">
              <circle cx="110" cy="110" r="100" fill="none" stroke="#e5e7eb" strokeWidth="6" />
              {(mode === 'pomodoro' || mode === 'countdown') && (
                <circle cx="110" cy="110" r="100" fill="none"
                  stroke={isBreak ? '#6B5CE7' : '#5DCAA5'} strokeWidth="6" strokeLinecap="round"
                  strokeDasharray={628} strokeDashoffset={628 * (1 - progress)}
                  className="transition-all duration-1000" />
              )}
            </svg>
            <div className="absolute">
              <div className="text-5xl font-mono font-bold tracking-tight tabular-nums">{displayTime}</div>
              {mode === 'pomodoro' && (
                <div className={`text-sm font-medium mt-1 ${isBreak ? 'text-[#6B5CE7]' : 'text-[#5DCAA5]'}`}>
                  {isBreak ? 'Break' : 'Focus'} · Session {sessions + 1}
                </div>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-3">
            <button onClick={reset}
              className="px-5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold hover:bg-gray-50 transition-colors">
              Reset
            </button>
            <button onClick={() => setRunning(!running)}
              className={`px-8 py-2.5 rounded-xl text-sm font-bold transition-colors ${running ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-[#5DCAA5] text-white hover:bg-[#0F8A8A]'}`}>
              {running ? '⏸ Pause' : '▶ Start'}
            </button>
          </div>
        </div>

        {/* Settings */}
        {mode === 'pomodoro' && !running && (
          <div className="flex gap-3 justify-center">
            <label className="flex items-center gap-2 text-xs text-gray-500">
              Focus
              <select value={pomodoroMinutes} onChange={(e) => { setPomodoroMinutes(Number(e.target.value)); if (!isBreak) setSeconds(Number(e.target.value) * 60); }}
                className="border border-gray-200 rounded px-2 py-1 text-xs">
                {[15, 20, 25, 30, 45, 60].map((m) => <option key={m} value={m}>{m}min</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs text-gray-500">
              Break
              <select value={breakMinutes} onChange={(e) => { setBreakMinutes(Number(e.target.value)); if (isBreak) setSeconds(Number(e.target.value) * 60); }}
                className="border border-gray-200 rounded px-2 py-1 text-xs">
                {[3, 5, 10, 15].map((m) => <option key={m} value={m}>{m}min</option>)}
              </select>
            </label>
          </div>
        )}
        {mode === 'countdown' && !running && (
          <div className="flex justify-center">
            <label className="flex items-center gap-2 text-xs text-gray-500">
              Minutes
              <input type="number" value={countdownInput} onChange={(e) => { setCountdownInput(e.target.value); setSeconds(parseInt(e.target.value) * 60 || 0); }}
                className="border border-gray-200 rounded px-2 py-1 text-xs w-16" min={1} />
            </label>
          </div>
        )}

        {/* Session history */}
        {sessions > 0 && (
          <div className="mt-8 text-center text-sm text-gray-400">
            {sessions} focus session{sessions > 1 ? 's' : ''} completed today 🎯
          </div>
        )}
      </div>
    </div>
  );
}
