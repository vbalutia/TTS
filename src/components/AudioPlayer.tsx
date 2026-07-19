import React, { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  Download,
  Volume2,
  VolumeX,
  RotateCcw,
  AudioLines,
  Gauge,
  Sparkles
} from "lucide-react";

interface AudioPlayerProps {
  audioUrl: string | null;
  isLoading: boolean;
  loadingMessage?: string;
  onDownloadName?: string;
}

export default function AudioPlayer({
  audioUrl,
  isLoading,
  loadingMessage = "Synthesizing voice...",
  onDownloadName = "gemini-speech.wav"
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isLooping, setIsLooping] = useState(false);

  // Reset audio states when the URL changes
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.load();
    }

    // Clean up AudioContext source to prevent duplicate connections
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [audioUrl]);

  // Audio Context & Analyser Initialization (deferred until user interaction)
  const initAudioContext = () => {
    if (!audioRef.current || audioCtxRef.current) return;

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;

      const source = ctx.createMediaElementSource(audioRef.current);
      source.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      sourceRef.current = source;
    } catch (e) {
      console.warn("Failed to initialize Web Audio API:", e);
    }
  };

  // Handle Play/Pause
  const togglePlay = async () => {
    if (!audioRef.current || !audioUrl) return;

    initAudioContext();

    if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
      await audioCtxRef.current.resume();
    }

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
          startVisualizer();
        })
        .catch((err) => {
          console.error("Audio playback failed:", err);
        });
    }
  };

  // Start Canvas animation
  const startVisualizer = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const analyser = analyserRef.current;
    const bufferLength = analyser ? analyser.frequencyBinCount : 64;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;

      // Request next frame
      animationRef.current = requestAnimationFrame(draw);

      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(dataArray);
      } else {
        // If not playing, slowly decay any active visuals
        for (let i = 0; i < bufferLength; i++) {
          dataArray[i] = Math.max(0, dataArray[i] - 4);
        }
      }

      ctx.clearRect(0, 0, width, height);

      // Draw beautiful modern symmetric wave visualizer
      const barWidth = (width / bufferLength) * 1.5;
      let barHeight;
      let x = 0;

      const centerY = height / 2;

      for (let i = 0; i < bufferLength; i++) {
        // Normalize frequency values
        const normalized = dataArray[i] / 255;
        // Make sure there is always a slight idle movement if playing but silent
        const idleFactor = isPlaying ? Math.sin(Date.now() * 0.003 + i * 0.1) * 0.05 : 0;
        const amplitude = Math.max(0.02, normalized + idleFactor);
        
        barHeight = amplitude * (height * 0.7);

        // Gradient for bars
        const gradient = ctx.createLinearGradient(0, centerY - barHeight / 2, 0, centerY + barHeight / 2);
        gradient.addColorStop(0, "rgba(56, 189, 248, 0.95)");  // Sky Blue
        gradient.addColorStop(0.5, "rgba(168, 85, 247, 0.85)"); // Purple
        gradient.addColorStop(1, "rgba(56, 189, 248, 0.95)");  // Sky Blue

        ctx.fillStyle = gradient;

        // Draw rounded pill bars symmetrically from the center
        const rx = x;
        const ry = centerY - barHeight / 2;
        const rw = barWidth - 2;
        const rh = barHeight;

        // Draw pill shapes (capsule bars)
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(rx, ry, rw, rh, 4);
        } else {
          ctx.rect(rx, ry, rw, rh);
        }
        ctx.fill();

        x += barWidth;
      }
    };

    // Trigger loop
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    draw();
  };

  // Initialize visualizer with a stationary pattern on mount/audioUrl change
  useEffect(() => {
    startVisualizer();
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [audioUrl, isPlaying]);

  // Audio Event Listeners
  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }
  };

  // Controls Handlers
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    setIsMuted(val === 0);
    if (audioRef.current) {
      audioRef.current.volume = val;
      audioRef.current.muted = val === 0;
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (audioRef.current) {
      audioRef.current.muted = nextMuted;
      audioRef.current.volume = nextMuted ? 0 : volume;
    }
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeed(speed);
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  };

  const toggleLoop = () => {
    const nextLoop = !isLooping;
    setIsLooping(nextLoop);
    if (audioRef.current) {
      audioRef.current.loop = nextLoop;
    }
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  return (
    <div className="w-full bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-xl shadow-2xl relative overflow-hidden transition-all duration-300">
      {/* Background radial soft light */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-40 bg-purple-500/10 blur-[80px] pointer-events-none rounded-full" />

      {/* Hidden native audio tag */}
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={handleAudioEnded}
        />
      )}

      {/* Loading overlay / state */}
      {isLoading && (
        <div className="flex flex-col items-center justify-center py-10 text-center animate-fade-in">
          {/* Wave Ripple Animation */}
          <div className="relative flex items-center justify-center w-24 h-24 mb-6">
            <div className="absolute w-16 h-16 bg-sky-500/20 rounded-full voice-pulse-ripple" />
            <div className="absolute w-16 h-16 bg-purple-500/25 rounded-full voice-pulse-ripple [animation-delay:0.6s]" />
            <div className="absolute w-16 h-16 bg-pink-500/20 rounded-full voice-pulse-ripple [animation-delay:1.2s]" />
            <div className="relative z-10 w-12 h-12 bg-gradient-to-br from-sky-400 to-purple-600 rounded-full flex items-center justify-center shadow-lg">
              <Sparkles className="w-5 h-5 text-white animate-spin [animation-duration:4s]" />
            </div>
          </div>
          <p className="text-sm font-medium text-slate-200 tracking-wide mb-1">
            {loadingMessage}
          </p>
          <p className="text-xs text-slate-400 max-w-sm">
            Gemini is sculpting high-fidelity acoustic wave forms and setting speech timbres...
          </p>
        </div>
      )}

      {/* Empty / Inactive State */}
      {!isLoading && !audioUrl && (
        <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500">
          <div className="w-16 h-16 rounded-2xl bg-slate-800/40 border border-slate-700/30 flex items-center justify-center mb-4 text-slate-400">
            <AudioLines className="w-8 h-8" />
          </div>
          <p className="text-sm font-medium text-slate-300">No Speech Generated Yet</p>
          <p className="text-xs text-slate-500 max-w-xs mt-1">
            Configure your speech profile above, enter some text, and generate custom natural-sounding audio.
          </p>
        </div>
      )}

      {/* Active Audio State */}
      {!isLoading && audioUrl && (
        <div className="space-y-6 animate-fade-in">
          {/* Waveform Canvas */}
          <div className="relative w-full h-24 bg-slate-950/50 rounded-xl border border-slate-800/50 overflow-hidden flex items-center justify-center">
            <canvas
              ref={canvasRef}
              width={640}
              height={96}
              className="w-full h-full opacity-90 transition-opacity"
            />
            {/* Visual indicator lines */}
            <div className="absolute inset-x-0 top-1/2 h-px bg-slate-800/40 pointer-events-none" />
          </div>

          {/* Time and Progress Seekbar */}
          <div className="space-y-1.5">
            <div className="relative">
              <input
                type="range"
                min="0"
                max={duration || 100}
                value={currentTime}
                onChange={handleSeek}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400 focus:outline-none focus:ring-0"
                style={{
                  background: `linear-gradient(to right, #38bdf8 0%, #38bdf8 ${
                    (currentTime / (duration || 100)) * 100
                  }%, #1e293b ${(currentTime / (duration || 100)) * 100}%, #1e293b 100%)`
                }}
              />
            </div>
            <div className="flex justify-between items-center text-xs font-mono text-slate-400">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Control Deck */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            {/* Left Deck: Play/Pause/Loop */}
            <div className="flex items-center gap-3">
              <button
                onClick={togglePlay}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                  isPlaying
                    ? "bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-500/20 scale-105"
                    : "bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-lg shadow-sky-500/20 hover:scale-105"
                }`}
                title={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
              </button>

              <button
                onClick={toggleLoop}
                className={`p-2.5 rounded-lg border transition-all ${
                  isLooping
                    ? "bg-purple-500/10 border-purple-500/40 text-purple-400"
                    : "border-slate-800 text-slate-400 hover:text-slate-300 hover:bg-slate-800/40"
                }`}
                title="Toggle Loop"
              >
                <RotateCcw className={`w-4 h-4 ${isLooping ? "animate-spin" : ""}`} style={{ animationDuration: '8s' }} />
              </button>
            </div>

            {/* Middle Deck: Playback Speed Selector */}
            <div className="flex items-center gap-1 bg-slate-950/40 p-1 rounded-lg border border-slate-800/60">
              <div className="px-2 text-slate-500 flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider">
                <Gauge className="w-3.5 h-3.5" />
                <span>Speed:</span>
              </div>
              {[0.5, 1, 1.25, 1.5, 2].map((speed) => (
                <button
                  key={speed}
                  onClick={() => handleSpeedChange(speed)}
                  className={`px-2 py-1 text-xs rounded font-mono font-medium transition-all ${
                    playbackSpeed === speed
                      ? "bg-slate-800 text-sky-400 border border-slate-700/50"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>

            {/* Right Deck: Volume and Download */}
            <div className="flex items-center gap-4">
              {/* Volume Slider */}
              <div className="flex items-center gap-2 group">
                <button
                  onClick={toggleMute}
                  className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 rounded-lg transition-colors"
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-20 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400 focus:outline-none transition-all group-hover:w-24"
                />
              </div>

              {/* Download WAV */}
              <a
                href={audioUrl}
                download={onDownloadName}
                className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold border border-slate-700/50 transition-all hover:shadow-lg"
              >
                <Download className="w-4 h-4" />
                <span>Download WAV</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
