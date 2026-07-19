import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Mic,
  Volume2,
  Sparkles,
  Settings2,
  Users,
  User,
  Plus,
  Trash2,
  AudioLines,
  MessageSquare,
  Check,
  AlertCircle,
  HelpCircle,
  Wand2,
  Play,
  PlaySquare,
  Radio,
  FileAudio
} from "lucide-react";
import {
  PREBUILT_VOICES,
  EMOTIONAL_STYLES,
  SPEED_OPTIONS,
  PITCH_OPTIONS,
  SAMPLE_PRESETS,
  VoiceProfile,
  DialogueTurn
} from "./types";
import AudioPlayer from "./components/AudioPlayer";

export default function App() {
  // Navigation tabs: 'solo' | 'dialogue'
  const [activeTab, setActiveTab] = useState<"solo" | "dialogue">("solo");

  // Error boundary indicator
  const [error, setError] = useState<string | null>(null);

  // -----------------------------------------------------------------
  // STATE: SOLO NARRATOR
  // -----------------------------------------------------------------
  const [soloText, setSoloText] = useState(
    "Welcome to the Gemini Voice Studio. You can customize my voice, pitch, pacing, and emotional style. Try choosing different voice cards on the left or polishing this text with the AI assistant above!"
  );
  const [selectedVoice, setSelectedVoice] = useState("Kore");
  const [selectedStyle, setSelectedStyle] = useState("none");
  const [customStyle, setCustomStyle] = useState("");
  const [selectedSpeed, setSelectedSpeed] = useState<"slow" | "normal" | "fast">("normal");
  const [selectedPitch, setSelectedPitch] = useState<"low" | "normal" | "high">("normal");

  const [soloAudioUrl, setSoloAudioUrl] = useState<string | null>(null);
  const [isSoloLoading, setIsSoloLoading] = useState(false);
  const [soloLoadingMsg, setSoloLoadingMsg] = useState("");
  const [isPolishing, setIsPolishing] = useState(false);

  // -----------------------------------------------------------------
  // STATE: DIALOGUE STUDIO
  // -----------------------------------------------------------------
  const [speakerA, setSpeakerA] = useState({ name: "Alex", voice: "Kore", style: "none" });
  const [speakerB, setSpeakerB] = useState({ name: "Taylor", voice: "Puck", style: "none" });
  const [topicPrompt, setTopicPrompt] = useState("A lively debate about whether robots will ever enjoy eating pizza.");
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [dialogueAudioUrl, setDialogueAudioUrl] = useState<string | null>(null);
  const [isDialogueLoading, setIsDialogueLoading] = useState(false);
  const [dialogueLoadingMsg, setDialogueLoadingMsg] = useState("");

  const [turns, setTurns] = useState<DialogueTurn[]>([
    { id: "1", speaker: "A", text: "Alex here! Have you ever wondered if an AI could ever truly understand the sheer delight of a hot, cheesy pizza?", style: "excited" },
    { id: "2", speaker: "B", text: "Taylor here! Well, Alex, biologically, no. But from a computational standpoint, we could simulate the exact molecular taste profile!", style: "cheerful" },
    { id: "3", speaker: "A", text: "Simulated taste? Come on, Taylor! The crispy crust and melting cheese are matters of the heart, not code.", style: "calm" },
    { id: "4", speaker: "B", text: "True. Perhaps our pizza is just a beautiful stream of high-fidelity bytes. Now, shall we make some music?", style: "whispering" }
  ]);

  // -----------------------------------------------------------------
  // STATE: VOICE PREVIEWS
  // -----------------------------------------------------------------
  const [previewingVoiceId, setPreviewingVoiceId] = useState<string | null>(null);

  // Clear errors automatically
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 8000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  // -----------------------------------------------------------------
  // ACTION: SOLO TTS GENERATION
  // -----------------------------------------------------------------
  const handleGenerateSoloTts = async () => {
    if (!soloText.trim()) {
      setError("Please enter some text for the narrator to speak.");
      return;
    }

    setIsSoloLoading(true);
    setSoloLoadingMsg("Sculpting vocal cords and synthesising speech stream...");
    setError(null);

    try {
      const response = await fetch("/api/tts/solo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: soloText,
          voice: selectedVoice,
          style: selectedStyle,
          customStyle: selectedStyle === "custom" ? customStyle : undefined,
          speed: selectedSpeed,
          pitch: selectedPitch
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate text-to-speech audio.");
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      setSoloAudioUrl(audioUrl);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Something went wrong while generating speech.");
    } finally {
      setIsSoloLoading(false);
    }
  };

  // -----------------------------------------------------------------
  // ACTION: AI TEXT POLISHER
  // -----------------------------------------------------------------
  const handlePolishText = async (tone: string) => {
    if (!soloText.trim()) {
      setError("Please enter some text to polish first.");
      return;
    }

    setIsPolishing(true);
    setError(null);

    try {
      const response = await fetch("/api/text/polish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: soloText,
          targetTone: tone
        })
      });

      if (!response.ok) {
        throw new Error("Failed to refine text style using Gemini AI.");
      }

      const data = await response.json();
      if (data.polished) {
        setSoloText(data.polished);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to polish text.");
    } finally {
      setIsPolishing(false);
    }
  };

  // -----------------------------------------------------------------
  // ACTION: QUICK VOICE PREVIEW
  // -----------------------------------------------------------------
  const handlePlayVoicePreview = async (voice: VoiceProfile) => {
    if (previewingVoiceId) return;

    setPreviewingVoiceId(voice.id);
    setError(null);

    try {
      const response = await fetch("/api/tts/solo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: voice.sampleQuote,
          voice: voice.id,
          style: "none",
          speed: "normal",
          pitch: "normal"
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to generate a preview for voice ${voice.id}`);
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      const audio = new Audio(audioUrl);
      audio.onended = () => {
        setPreviewingVoiceId(null);
      };
      await audio.play();
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Voice preview generation failed.");
      setPreviewingVoiceId(null);
    }
  };

  // -----------------------------------------------------------------
  // ACTION: DIALOGUE SCRIPT GENERATION
  // -----------------------------------------------------------------
  const handleGenerateScript = async () => {
    if (!topicPrompt.trim()) {
      setError("Please supply a topic or conversational prompt first.");
      return;
    }

    setIsGeneratingScript(true);
    setError(null);

    try {
      const response = await fetch("/api/dialogue/script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topicPrompt,
          speakerAName: speakerA.name,
          speakerBName: speakerB.name,
          style: "engaging, entertaining, and articulate dialogue"
        })
      });

      if (!response.ok) {
        throw new Error("Failed to generate dialogue script using Gemini AI.");
      }

      const scriptData = await response.json();
      if (scriptData.turns && Array.isArray(scriptData.turns)) {
        const formattedTurns = scriptData.turns.map((turn: any, index: number) => ({
          id: String(index + 1),
          speaker: turn.speaker as "A" | "B",
          text: turn.text,
          style: turn.style || "none"
        }));
        setTurns(formattedTurns);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to auto-generate script. Try again.");
    } finally {
      setIsGeneratingScript(false);
    }
  };

  // -----------------------------------------------------------------
  // ACTION: GENERATE DIALOGUE SPEECH
  // -----------------------------------------------------------------
  const handleGenerateDialogueTts = async () => {
    if (turns.length === 0) {
      setError("The script is empty. Please add some speech turns.");
      return;
    }

    setIsDialogueLoading(true);
    setDialogueLoadingMsg("Combining voice timbres, mapping speaker cues, and synthesizing duet conversation stream...");
    setError(null);

    try {
      // Prepare body according to DialogueTtsRequest schema
      const formattedTurns = turns.map((t) => ({
        speaker: t.speaker,
        text: t.text,
        style: t.style
      }));

      const response = await fetch("/api/tts/dialogue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          turns: formattedTurns,
          speakerA,
          speakerB
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate multi-speaker speech.");
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      setDialogueAudioUrl(audioUrl);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Dual-speaker speech generation failed.");
    } finally {
      setIsDialogueLoading(false);
    }
  };

  // -----------------------------------------------------------------
  // SCRIPT MANIPULATIONS (DIALOGUE STUDIO)
  // -----------------------------------------------------------------
  const handleAddTurn = () => {
    const lastTurn = turns[turns.length - 1];
    const nextSpeaker = lastTurn ? (lastTurn.speaker === "A" ? "B" : "A") : "A";
    const newTurn: DialogueTurn = {
      id: String(Date.now()),
      speaker: nextSpeaker,
      text: "",
      style: "none"
    };
    setTurns([...turns, newTurn]);
  };

  const handleUpdateTurnText = (id: string, text: string) => {
    setTurns(turns.map((t) => (t.id === id ? { ...t, text } : t)));
  };

  const handleUpdateTurnStyle = (id: string, style: string) => {
    setTurns(turns.map((t) => (t.id === id ? { ...t, style } : t)));
  };

  const handleToggleSpeaker = (id: string) => {
    setTurns(
      turns.map((t) => {
        if (t.id === id) {
          const nextSpeaker = t.speaker === "A" ? "B" : "A";
          return { ...t, speaker: nextSpeaker };
        }
        return t;
      })
    );
  };

  const handleDeleteTurn = (id: string) => {
    setTurns(turns.filter((t) => t.id !== id));
  };

  const loadPreset = (preset: typeof SAMPLE_PRESETS[0]) => {
    setSoloText(preset.text);
    setSelectedVoice(preset.voice);
    setSelectedStyle(preset.style);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#0b0f14] text-slate-100 flex flex-col selection:bg-sky-500/30 selection:text-white">
      
      {/* 1. TOP HEADER BRAND */}
      <header className="border-b border-slate-800/80 bg-slate-950/60 backdrop-blur-md px-6 py-4 sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-400 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-sky-500/10">
            <Radio className="w-5 h-5 text-slate-950 animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
              Gemini Voice Studio
            </h1>
            <p className="text-xs text-slate-500 font-medium">Text-to-Speech Engine</p>
          </div>
        </div>

        {/* Info & Badges */}
        <div className="hidden md:flex items-center gap-3 text-xs font-mono">
          <div className="flex items-center gap-1.5 bg-sky-950/40 border border-sky-800/30 px-3 py-1 rounded-full text-sky-400 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
            TTS Model: gemini-3.1-flash-tts-preview
          </div>
          <div className="flex items-center gap-1.5 bg-purple-950/40 border border-purple-800/30 px-3 py-1 rounded-full text-purple-400 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
            Agent: gemini-3.5-flash
          </div>
        </div>
      </header>

      {/* 2. ERROR DISPLAY */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-red-900/40 border-b border-red-800/50 text-red-200 px-6 py-3 flex items-center gap-3 text-sm font-medium backdrop-blur-sm z-25 relative"
          >
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
            <p className="flex-1">{error}</p>
            <button
              onClick={() => setError(null)}
              className="text-xs bg-red-800/40 hover:bg-red-800/80 px-2 py-1 rounded text-red-300 transition-all"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. MAIN WORKSPACE GRID */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: CONTROLS & NAVIGATION (Span 5) */}
        <section className="lg:col-span-5 space-y-6">
          
          {/* A. Mode Switcher Panel */}
          <div className="bg-slate-900/50 border border-slate-800 p-1.5 rounded-xl flex gap-1 shadow-inner">
            <button
              onClick={() => setActiveTab("solo")}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                activeTab === "solo"
                  ? "bg-slate-800 text-white shadow border border-slate-700/50"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <User className="w-4 h-4" />
              <span>Solo Narrator</span>
            </button>
            <button
              onClick={() => setActiveTab("dialogue")}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                activeTab === "dialogue"
                  ? "bg-slate-800 text-white shadow border border-slate-700/50"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Dialogue Studio</span>
            </button>
          </div>

          {/* B. Dynamic Settings Workspace */}
          {activeTab === "solo" ? (
            /* =======================================================
               SOLO NARRATOR SETTINGS
               ======================================================= */
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-6"
            >
              {/* Voice profiles card list */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold tracking-wide text-slate-400 uppercase flex items-center gap-2">
                    <Mic className="w-4 h-4 text-sky-400" />
                    Customizable Voice Profiles
                  </h3>
                  <span className="text-xs text-slate-500 font-mono">Select 1 of 5</span>
                </div>

                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                  {PREBUILT_VOICES.map((voice) => {
                    const isSelected = selectedVoice === voice.id;
                    const isPreviewing = previewingVoiceId === voice.id;

                    return (
                      <div
                        key={voice.id}
                        onClick={() => setSelectedVoice(voice.id)}
                        className={`group relative rounded-xl border p-3 transition-all cursor-pointer ${
                          isSelected
                            ? "bg-sky-500/10 border-sky-500/50 ring-1 ring-sky-500/30 shadow-md"
                            : "bg-slate-900/40 border-slate-800 hover:bg-slate-800/40 hover:border-slate-700/60"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                                isSelected
                                  ? "bg-sky-500 text-slate-950"
                                  : "bg-slate-800 text-slate-300"
                              }`}
                            >
                              {voice.name[0]}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-sm">{voice.name}</span>
                                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-medium ${
                                  voice.gender === "Female" 
                                    ? "bg-pink-500/10 text-pink-400 border border-pink-500/20" 
                                    : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                                }`}>
                                  {voice.gender}
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">
                                {voice.description}
                              </p>
                            </div>
                          </div>

                          {/* Quick Voice Preview Button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePlayVoicePreview(voice);
                            }}
                            disabled={previewingVoiceId !== null}
                            className={`p-1.5 rounded-lg border flex items-center justify-center transition-all ${
                              isPreviewing
                                ? "bg-purple-600 border-purple-500 text-white animate-pulse"
                                : "bg-slate-800/50 border-slate-700/60 text-slate-400 hover:text-slate-200 hover:border-slate-600 disabled:opacity-40"
                            }`}
                            title="Hear brief voice preview"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Speech Characteristics Settings */}
              <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-4 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold tracking-wide text-slate-300">
                  <Settings2 className="w-4 h-4 text-purple-400" />
                  Speech Timbre & Pacing
                </div>

                <div className="space-y-4 text-xs">
                  {/* Style/Emotion Selector */}
                  <div className="space-y-1.5">
                    <label className="text-slate-400 font-medium">Emotional Tone Style</label>
                    <select
                      value={selectedStyle}
                      onChange={(e) => setSelectedStyle(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-300 focus:outline-none focus:border-sky-500 cursor-pointer"
                    >
                      {EMOTIONAL_STYLES.map((style) => (
                        <option key={style.id} value={style.id}>
                          {style.label} - {style.desc}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Custom Style Input */}
                  {selectedStyle === "custom" && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="space-y-1.5"
                    >
                      <label className="text-slate-400 font-medium">Custom Style Instructions</label>
                      <input
                        type="text"
                        placeholder="e.g., highly sarcastic, robotic but warm, whispering with panic"
                        value={customStyle}
                        onChange={(e) => setCustomStyle(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-300 focus:outline-none focus:border-sky-500"
                      />
                    </motion.div>
                  )}

                  {/* Speed & Pitch Row */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-slate-400 font-medium">Pacing/Speed</label>
                      <select
                        value={selectedSpeed}
                        onChange={(e) => setSelectedSpeed(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-2 text-slate-300 focus:outline-none focus:border-sky-500 cursor-pointer"
                      >
                        {SPEED_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-slate-400 font-medium">Vocal Pitch</label>
                      <select
                        value={selectedPitch}
                        onChange={(e) => setSelectedPitch(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-2 text-slate-300 focus:outline-none focus:border-sky-500 cursor-pointer"
                      >
                        {PITCH_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Presets Cards Quick Load */}
              <div className="space-y-2">
                <label className="text-xs font-semibold tracking-wide text-slate-500 uppercase block">
                  Quick Load Script Presets
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {SAMPLE_PRESETS.map((preset) => (
                    <button
                      key={preset.title}
                      onClick={() => loadPreset(preset)}
                      className="text-left bg-slate-900/30 hover:bg-slate-800/30 border border-slate-800/80 hover:border-slate-700 rounded-xl p-2.5 transition-all"
                    >
                      <div className="font-semibold text-xs text-sky-400">{preset.title}</div>
                      <div className="text-[10px] text-slate-400 line-clamp-1 mt-1">
                        Voice: {preset.voice} • Style: {preset.style}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : (
            /* =======================================================
               DIALOGUE STUDIO SETTINGS
               ======================================================= */
            <motion.div
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-6"
            >
              {/* Speaker Configurations Card */}
              <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-4 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold tracking-wide text-slate-300">
                  <Settings2 className="w-4 h-4 text-purple-400" />
                  Speaker Configurations
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Speaker A Config */}
                  <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-400">
                      <User className="w-3.5 h-3.5" />
                      <span>Speaker A (A)</span>
                    </div>

                    <div className="space-y-2 text-[11px]">
                      <div>
                        <label className="text-slate-400 block mb-1">Name</label>
                        <input
                          type="text"
                          value={speakerA.name}
                          onChange={(e) => setSpeakerA({ ...speakerA, name: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-slate-300 text-xs focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-slate-400 block mb-1">Voice</label>
                        <select
                          value={speakerA.voice}
                          onChange={(e) => setSpeakerA({ ...speakerA, voice: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-1.5 py-1 text-slate-300 text-xs focus:outline-none cursor-pointer"
                        >
                          {PREBUILT_VOICES.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name} ({v.gender[0]})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Speaker B Config */}
                  <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-purple-400">
                      <User className="w-3.5 h-3.5" />
                      <span>Speaker B (B)</span>
                    </div>

                    <div className="space-y-2 text-[11px]">
                      <div>
                        <label className="text-slate-400 block mb-1">Name</label>
                        <input
                          type="text"
                          value={speakerB.name}
                          onChange={(e) => setSpeakerB({ ...speakerB, name: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-slate-300 text-xs focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-slate-400 block mb-1">Voice</label>
                        <select
                          value={speakerB.voice}
                          onChange={(e) => setSpeakerB({ ...speakerB, voice: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-1.5 py-1 text-slate-300 text-xs focus:outline-none cursor-pointer"
                        >
                          {PREBUILT_VOICES.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name} ({v.gender[0]})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* AI Dialogue Script Generator */}
              <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-4 space-y-3.5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-purple-500/10 to-transparent blur-xl pointer-events-none" />
                
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    Duet Script Generator
                  </h4>
                  <span className="text-[10px] bg-purple-500/10 border border-purple-500/20 text-purple-400 px-2 py-0.5 rounded font-mono font-semibold">
                    POWERED BY AI
                  </span>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  Provide an interesting topic, scenario, or debate prompt, and let Gemini 3.5-flash draft a tailored conversation script in seconds.
                </p>

                <div className="space-y-2.5">
                  <textarea
                    rows={3}
                    placeholder="Enter dialogue script prompt..."
                    value={topicPrompt}
                    onChange={(e) => setTopicPrompt(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800/80 rounded-xl p-3 text-xs text-slate-300 placeholder-slate-500 focus:outline-none focus:border-purple-500 resize-none leading-relaxed"
                  />

                  <button
                    onClick={handleGenerateScript}
                    disabled={isGeneratingScript || !topicPrompt.trim()}
                    className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-gradient-to-r from-purple-600 to-sky-500 hover:from-purple-500 hover:to-sky-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-40 disabled:pointer-events-none"
                  >
                    {isGeneratingScript ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                        <span>Crafting custom dialogue...</span>
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-3.5 h-3.5 fill-current" />
                        <span>Draft Duo Script</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </section>

        {/* RIGHT COLUMN: INPUT EDITORS & PLAYBACK (Span 7) */}
        <section className="lg:col-span-7 space-y-6">
          
          {/* A. Speech Input/Script Deck */}
          <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-5 shadow-xl min-h-[440px] flex flex-col justify-between">
            
            {activeTab === "solo" ? (
              /* =======================================================
                 SOLO NARRATOR INPUT AREA
                 ======================================================= */
              <div className="space-y-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold tracking-wide text-slate-300 uppercase flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-sky-400" />
                      Narrator Script Text
                    </h3>
                    
                    {/* Gemini style-polish pill triggers */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-mono hidden sm:inline">AI Refine Tone:</span>
                      {["Cheerful", "Calm", "Dramatic", "Authoritative"].map((tone) => (
                        <button
                          key={tone}
                          disabled={isPolishing || !soloText.trim()}
                          onClick={() => handlePolishText(tone)}
                          className="text-[10px] bg-slate-800/60 hover:bg-slate-700/80 border border-slate-700/50 text-slate-300 font-semibold px-2 py-0.5 rounded transition-all disabled:opacity-40"
                        >
                          {tone}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Script Input Editor Area */}
                  <div className="relative">
                    <textarea
                      rows={9}
                      maxLength={1000}
                      placeholder="Type or paste the narration script to synthesise into voice audio here..."
                      value={soloText}
                      onChange={(e) => setSoloText(e.target.value)}
                      className="w-full bg-slate-950/40 border border-slate-800 rounded-xl p-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-sky-500 resize-none leading-relaxed"
                    />
                    
                    {/* Indicator panel */}
                    <div className="absolute bottom-3 right-3 text-[10px] font-mono text-slate-500 flex items-center gap-2">
                      <span>{soloText.length}/1000 chars</span>
                      {isPolishing && (
                        <span className="text-sky-400 font-semibold flex items-center gap-1 animate-pulse">
                          <Sparkles className="w-3 h-3 fill-current animate-spin" />
                          Polishing...
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Submit Action Block */}
                <div className="pt-4 flex items-center gap-4 border-t border-slate-800/60 mt-auto">
                  <div className="text-xs text-slate-400 hidden sm:block">
                    Confirm your configuration, and click generate to process text-to-speech.
                  </div>
                  
                  <button
                    onClick={handleGenerateSoloTts}
                    disabled={isSoloLoading || !soloText.trim()}
                    className="ml-auto flex items-center gap-2.5 px-6 py-3 bg-gradient-to-r from-sky-400 to-purple-500 hover:from-sky-300 hover:to-purple-400 text-slate-950 font-extrabold text-sm rounded-xl transition-all shadow-lg hover:shadow-xl disabled:opacity-40 disabled:pointer-events-none active:scale-95"
                  >
                    {isSoloLoading ? (
                      <>
                        <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                        <span>Synthesizing...</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4 text-slate-950 fill-current" />
                        <span>Generate Solo Speech</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              /* =======================================================
                 DIALOGUE STUDIO SCRIPT BUILDER
                 ======================================================= */
              <div className="space-y-4 flex-1 flex flex-col">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold tracking-wide text-slate-300 uppercase flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-purple-400" />
                    Duet Script Editor
                  </h3>
                  <button
                    onClick={handleAddTurn}
                    className="flex items-center gap-1 text-[11px] font-bold text-sky-400 hover:text-sky-300 bg-sky-950/20 border border-sky-800/30 px-2.5 py-1 rounded-lg transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Turn
                  </button>
                </div>

                {/* Interleaved Turns List */}
                <div className="space-y-3.5 max-h-[340px] overflow-y-auto pr-1 flex-1">
                  {turns.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500">
                      <p className="text-xs">No speech turns in script.</p>
                      <p className="text-[10px] text-slate-600 mt-0.5">Click "Add Turn" or use the script generator on the left.</p>
                    </div>
                  ) : (
                    turns.map((turn, index) => {
                      const isA = turn.speaker === "A";
                      const spConfig = isA ? speakerA : speakerB;

                      return (
                        <div
                          key={turn.id}
                          className={`rounded-xl border p-3 flex gap-3 items-start transition-all ${
                            isA
                              ? "bg-sky-950/5 border-sky-800/20"
                              : "bg-purple-950/5 border-purple-800/20"
                          }`}
                        >
                          {/* Speaker toggle badge */}
                          <button
                            onClick={() => handleToggleSpeaker(turn.id)}
                            className={`w-10 h-10 rounded-lg flex flex-col items-center justify-center font-bold text-xs flex-shrink-0 border transition-all ${
                              isA
                                ? "bg-sky-500/10 border-sky-500/30 text-sky-400"
                                : "bg-purple-500/10 border-purple-500/30 text-purple-400"
                            }`}
                            title="Click to toggle speaker"
                          >
                            <span className="text-[10px] font-mono opacity-60">Spk</span>
                            <span>{turn.speaker}</span>
                          </button>

                          {/* Text input & settings */}
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-xs text-slate-300">
                                {spConfig.name} ({spConfig.voice})
                              </span>

                              {/* Turn style emotion selection */}
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] text-slate-500">Emotion:</span>
                                <select
                                  value={turn.style}
                                  onChange={(e) => handleUpdateTurnStyle(turn.id, e.target.value)}
                                  className="bg-slate-900 border border-slate-800 text-[10px] text-slate-300 rounded px-1.5 py-0.5 focus:outline-none cursor-pointer"
                                >
                                  <option value="none">Default</option>
                                  <option value="excitedly">Excitedly</option>
                                  <option value="cheerfully">Cheerfully</option>
                                  <option value="calmly">Calmly</option>
                                  <option value="whispering">Whispering</option>
                                  <option value="thoughtfully">Thoughtfully</option>
                                  <option value="angrily">Angrily</option>
                                  <option value="fearfully">Fearfully</option>
                                </select>
                              </div>
                            </div>

                            <textarea
                              rows={2}
                              value={turn.text}
                              onChange={(e) => handleUpdateTurnText(turn.id, e.target.value)}
                              placeholder={`Enter speech text for ${spConfig.name}...`}
                              className="w-full bg-slate-950 border border-slate-800/60 rounded-lg p-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-slate-700 resize-none leading-relaxed"
                            />
                          </div>

                          {/* Delete turn */}
                          <button
                            onClick={() => handleDeleteTurn(turn.id)}
                            className="p-1.5 rounded text-slate-500 hover:text-red-400 hover:bg-slate-800/50 transition-all flex-shrink-0"
                            title="Delete turn"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Submit Action Block */}
                <div className="pt-4 flex items-center gap-4 border-t border-slate-800/60 mt-auto">
                  <div className="text-xs text-slate-400 hidden sm:block">
                    Duet synthesis creates one seamless conversational WAV track.
                  </div>

                  <button
                    onClick={handleGenerateDialogueTts}
                    disabled={isDialogueLoading || turns.length === 0}
                    className="ml-auto flex items-center gap-2.5 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-400 hover:to-pink-400 text-slate-950 font-extrabold text-sm rounded-xl transition-all shadow-lg hover:shadow-xl disabled:opacity-40 disabled:pointer-events-none active:scale-95"
                  >
                    {isDialogueLoading ? (
                      <>
                        <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                        <span>Synthesizing duet...</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4 text-slate-950 fill-current" />
                        <span>Generate Duet Dialogue</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* B. Centered Dynamic Playback Stage */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase flex items-center gap-2 px-1">
              <FileAudio className="w-3.5 h-3.5" />
              Acoustic Playback Output Stage
            </h4>
            <AudioPlayer
              audioUrl={activeTab === "solo" ? soloAudioUrl : dialogueAudioUrl}
              isLoading={activeTab === "solo" ? isSoloLoading : isDialogueLoading}
              loadingMessage={activeTab === "solo" ? soloLoadingMsg : dialogueLoadingMsg}
              onDownloadName={
                activeTab === "solo"
                  ? `narrator-${selectedVoice.toLowerCase()}-speech.wav`
                  : `duet-${speakerA.name.toLowerCase()}-${speakerB.name.toLowerCase()}-dialogue.wav`
              }
            />
          </div>
        </section>
      </main>

      {/* 4. DESIGN FOOTER */}
      <footer className="border-t border-slate-800 bg-slate-950/60 p-4 text-center text-slate-600 text-xs mt-12 font-mono">
        <p>© 2026 Gemini Voice Studio. Natural speech generated with 24kHz 16-bit Mono fidelity via Google GenAI.</p>
      </footer>
    </div>
  );
}
