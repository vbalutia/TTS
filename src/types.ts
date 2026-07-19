export interface VoiceProfile {
  id: string;
  name: string;
  gender: "Female" | "Male";
  description: string;
  sampleQuote: string;
}

export interface SoloTtsRequest {
  text: string;
  voice: string;
  style: string;
  customStyle?: string;
  speed: "slow" | "normal" | "fast";
  pitch: "low" | "normal" | "high";
}

export interface DialogueSpeaker {
  name: string;
  voice: string;
  style: string;
}

export interface DialogueTurn {
  id: string;
  speaker: "A" | "B";
  text: string;
  style: string; // emotion cue, e.g. "excitedly", "calmly", "none"
}

export interface DialogueTtsRequest {
  turns: Omit<DialogueTurn, "id">[];
  speakerA: DialogueSpeaker;
  speakerB: DialogueSpeaker;
}

export const PREBUILT_VOICES: VoiceProfile[] = [
  {
    id: "Kore",
    name: "Kore",
    gender: "Female",
    description: "Warm, professional, and natural-sounding. Perfect for narratives and guides.",
    sampleQuote: "The stars are beautiful, aren't they? They remind us of the vast horizons still left to explore."
  },
  {
    id: "Zephyr",
    name: "Zephyr",
    gender: "Female",
    description: "Clear, modern, and highly articulate. Excellent for newscasts or detailed reading.",
    sampleQuote: "Welcome to the future of speech synthesis. Every syllable is sculpted with pure precision."
  },
  {
    id: "Puck",
    name: "Puck",
    gender: "Male",
    description: "Youthful, energetic, and highly expressive. Ideal for dialogues and games.",
    sampleQuote: "Hey! What if we could build a world entirely out of sound and imagination? Let's try it!"
  },
  {
    id: "Charon",
    name: "Charon",
    gender: "Male",
    description: "Deep, resonant, and calm. Great for heavy narratives, audiobooks, or solemn tones.",
    sampleQuote: "There is a silent beauty in the depths of the ocean, where the noise of the world fades into peace."
  },
  {
    id: "Fenrir",
    name: "Fenrir",
    gender: "Male",
    description: "Strong, commanding, and rich. Ideal for powerful announcements or dramatic styles.",
    sampleQuote: "Listen closely. The power of voice is the power to inspire, to lead, and to transform."
  }
];

export const EMOTIONAL_STYLES = [
  { id: "none", label: "Default (Neutral)", desc: "Standard flat delivery" },
  { id: "cheerful", label: "Cheerful & Warm", desc: "Happy, friendly, and smiling delivery" },
  { id: "excited", label: "Excited & Energetic", desc: "High energy, enthusiastic pace" },
  { id: "calm", label: "Calm & Serene", desc: "Soft, gentle, peaceful delivery" },
  { id: "whispering", label: "Whispering", desc: "Intimate, low volume airiness" },
  { id: "dramatic", label: "Dramatic & Intense", desc: "Theatrical, highly expressive emphasis" },
  { id: "newscaster", label: "Newscaster", desc: "Professional, authoritative news broadcast" },
  { id: "storyteller", label: "Storyteller", desc: "Whimsical narrator style for fairy tales" },
  { id: "robot", label: "Robot", desc: "Monotonic, mechanical computerized voice" },
  { id: "custom", label: "Custom Style...", desc: "Write your own custom tone instructions" }
];

export const SPEED_OPTIONS = [
  { id: "slow", label: "Slow", desc: "Deliberate and spaced" },
  { id: "normal", label: "Normal", desc: "Standard natural tempo" },
  { id: "fast", label: "Fast", desc: "Brisk and energetic" }
];

export const PITCH_OPTIONS = [
  { id: "low", label: "Deep/Low", desc: "Adds gravity to the tone" },
  { id: "normal", label: "Normal", desc: "Standard voice baseline" },
  { id: "high", label: "Bright/High", desc: "Adds brightness and youth" }
];

export const SAMPLE_PRESETS = [
  {
    title: "Documentary Voiceover",
    text: "Deep in the heart of the ancient forest, creatures of the night begin their search for sustenance. Here, time moves at a different pace, governed only by the rising and setting of the crimson moon.",
    voice: "Charon",
    style: "dramatic"
  },
  {
    title: "E-Learning Welcome",
    text: "Welcome back! Today we are diving into advanced quantum computing mechanics. Don't worry if it sounds complex at first—we'll break every core concept down together, step by simple step.",
    voice: "Kore",
    style: "cheerful"
  },
  {
    title: "Urgent News Report",
    text: "Breaking news tonight. Scientists have successfully received a structured, repeating radio signal from the Andromeda galaxy, raising profound questions about the existence of interstellar intelligence.",
    voice: "Zephyr",
    style: "newscaster"
  },
  {
    title: "Sci-Fi Video Game Intro",
    text: "Systems online. Antimatter thrusters stabilized at ninety-four percent. Commander, we are entering the asteroid belt. Please ensure defensive shields are fully charged before warp sequence begins.",
    voice: "Fenrir",
    style: "robot"
  }
];
