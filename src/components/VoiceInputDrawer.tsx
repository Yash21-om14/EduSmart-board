import { useEffect, useRef, useState } from 'react';
import {
  parseBoardRepeaterCommand,
  type BoardRepeaterCommand,
} from '../utils/numberTableGenerator';
import { speakAlphabetPhrase } from './AlphabetPictureArt';

export type VoiceInputMode = 'auto' | 'text' | 'math' | 'hindi';

interface VoiceInputDrawerProps {
  open: boolean;
  onClose: () => void;
  onInsertVoiceResult: (text: string, target: 'text' | 'equation' | 'sticky') => void;
  onInsertRepeaterCommand: (command: BoardRepeaterCommand) => void;
  onRecordingStateChange?: (recording: boolean) => void;
}

const VOICE_PRESETS: { label: string; mode: VoiceInputMode; sample: string }[] = [
  { label: 'Quadratic', mode: 'math', sample: 'x = (-b ± √(b² - 4ac)) / 2a' },
  { label: 'Pythagoras', mode: 'math', sample: 'a² + b² = c²' },
  { label: 'Hindi Vowel', mode: 'hindi', sample: 'अ से अनार, आ से आम' },
  { label: 'Hindi Math', mode: 'hindi', sample: 'दो और दो चार होते हैं।' },
];

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read audio data.'));
    reader.readAsDataURL(blob);
  });
}

export function VoiceInputDrawer({
  open,
  onClose,
  onInsertVoiceResult,
  onInsertRepeaterCommand,
  onRecordingStateChange,
}: VoiceInputDrawerProps) {
  const [voiceMode, setVoiceMode] = useState<VoiceInputMode>('auto');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceRawTranscript, setVoiceRawTranscript] = useState('');
  const [voiceFormattedText, setVoiceFormattedText] = useState('');
  const [voiceSuggestedTarget, setVoiceSuggestedTarget] = useState<'text' | 'equation'>('text');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const speechRecRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    onRecordingStateChange?.(isRecording);
  }, [isRecording, onRecordingStateChange]);

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      speechRecRef.current?.stop();
    };
  }, []);

  if (!open) return null;

  async function formatTranscriptOnServer(transcript: string, targetMode: VoiceInputMode) {
    if (!transcript.trim()) return;
    setIsTranscribing(true);
    setVoiceError(null);
    try {
      const res = await fetch('/api/format-voice-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: transcript.trim(), mode: targetMode }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not format voice text.');
      }
      setVoiceFormattedText(data.formattedText || transcript.trim());
      setVoiceSuggestedTarget(data.suggestedElement === 'equation' ? 'equation' : 'text');
    } catch (err: unknown) {
      setVoiceError(err instanceof Error ? err.message : 'Formatting failed.');
    } finally {
      setIsTranscribing(false);
    }
  }

  function startWebSpeechFallback(targetMode: VoiceInputMode) {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: (event: { error: string }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: (event: { error: string }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError('Microphone access is unavailable. You can type or paste speech below and convert it.');
      setIsRecording(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = targetMode === 'hindi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    speechRecRef.current = rec;
    setIsRecording(true);
    setVoiceError(null);

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript.trim()) {
        setVoiceRawTranscript(transcript.trim());
        formatTranscriptOnServer(transcript.trim(), targetMode);
      }
    };
    rec.onerror = (event) => {
      setVoiceError(`Speech recognition error: ${event.error}`);
      setIsRecording(false);
    };
    rec.onend = () => {
      setIsRecording(false);
      speechRecRef.current = null;
    };
    rec.start();
  }

  async function handleToggleRecording() {
    if (isRecording) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (speechRecRef.current) {
        speechRecRef.current.stop();
      }
      setIsRecording(false);
      return;
    }

    setVoiceError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      startWebSpeechFallback(voiceMode);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        setIsRecording(false);

        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        audioChunksRef.current = [];

        if (blob.size < 250) {
          setVoiceError('Recording was too short. Tap mic and speak clearly.');
          return;
        }

        setIsTranscribing(true);
        try {
          const audioBase64 = await blobToBase64(blob);
          const cleanMime = mimeType.split(';')[0] || 'audio/webm';
          const res = await fetch('/api/voice-transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64,
              mimeType: cleanMime,
              mode: voiceMode,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Voice transcription failed.');
          }
          setVoiceRawTranscript(data.rawTranscript || '');
          setVoiceFormattedText(data.formattedText || data.rawTranscript || '');
          setVoiceSuggestedTarget(data.suggestedElement === 'equation' ? 'equation' : 'text');
        } catch (err: unknown) {
          setVoiceError(err instanceof Error ? err.message : 'Unable to transcribe audio.');
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      startWebSpeechFallback(voiceMode);
    }
  }

  const matchedRepeater = parseBoardRepeaterCommand(voiceFormattedText);

  return (
    <div
      id="voice-panel"
      role="dialog"
      aria-label="Voice Input Studio"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className="absolute right-4 top-4 w-80 sm:w-96 max-h-[calc(100%-2rem)] rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-2.5 z-30 shadow-xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[19px] text-light-primary dark:text-dark-primary">
            {isRecording ? 'graphic_eq' : 'mic'}
          </span>
          <div className="flex flex-col">
            <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface leading-tight">
              Voice Input Studio
            </span>
            <span className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              English · Math Formulas · हिन्दी
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close voice input"
          className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-4 p-1 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-1 shrink-0">
        {(
          [
            { id: 'auto', label: 'Auto' },
            { id: 'text', label: 'Text' },
            { id: 'math', label: 'Math' },
            { id: 'hindi', label: 'हिन्दी' },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setVoiceMode(m.id)}
            className={`py-1 rounded-sm font-label text-[11px] transition-colors ${
              voiceMode === m.id
                ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-on-surface dark:text-dark-on-surface'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 flex flex-col gap-2.5">
        <button
          type="button"
          disabled={isTranscribing}
          onClick={handleToggleRecording}
          className={`w-full py-2.5 px-3 rounded-md border flex items-center justify-center gap-2 font-label text-label-lg transition-colors ${
            isRecording
              ? 'bg-rose-600 border-rose-500 text-white'
              : 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary/40 dark:border-dark-primary/40 text-light-on-primary-container dark:text-dark-on-primary-container'
          } disabled:opacity-60`}
        >
          <span className="material-symbols-outlined text-[20px]">
            {isRecording ? 'stop_circle' : isTranscribing ? 'hourglass_top' : 'mic'}
          </span>
          <span>
            {isRecording
              ? 'Stop Recording & Transcribe'
              : isTranscribing
                ? 'Transcribing & Formatting...'
                : 'Start Voice Recording'}
          </span>
        </button>

        <p className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant px-0.5">
          Speak in English, Hindi, or dictate math terms &amp; formulas (e.g. &ldquo;x squared plus y squared equals r squared&rdquo; or &ldquo;table of 5&rdquo;).
        </p>

        {voiceError && (
          <div className="p-2 rounded bg-rose-500/15 border border-rose-500/40 font-body text-[11px] text-rose-400">
            {voiceError}
          </div>
        )}

        {voiceRawTranscript && (
          <div className="px-2 py-1.5 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            <span className="block font-mono text-[10px] uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Heard Speech
            </span>
            <p className="font-body text-[12px] text-light-on-surface dark:text-dark-on-surface">
              {voiceRawTranscript}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Board Output (Editable)
            </span>
            {voiceFormattedText.trim() && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => formatTranscriptOnServer(voiceFormattedText, 'math')}
                  className="px-1.5 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[10px] text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary"
                >
                  To Math
                </button>
                <button
                  type="button"
                  onClick={() => formatTranscriptOnServer(voiceFormattedText, 'hindi')}
                  className="px-1.5 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[10px] text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary"
                >
                  To हिन्दी
                </button>
                <button
                  type="button"
                  onClick={() =>
                    speakAlphabetPhrase(
                      voiceFormattedText,
                      /[\u0900-\u097F]/.test(voiceFormattedText) ? 'hi-IN' : 'en-US'
                    )
                  }
                  title="Read aloud"
                  className="p-0.5 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary"
                >
                  <span className="material-symbols-outlined text-[15px]">volume_up</span>
                </button>
              </div>
            )}
          </div>
          <textarea
            rows={3}
            value={voiceFormattedText}
            onChange={(e) => setVoiceFormattedText(e.target.value)}
            placeholder="Dictated text, math formula, or Hindi (हिन्दी) appears here..."
            className="w-full px-2.5 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[13px] text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary resize-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <span className="font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Quick Examples
          </span>
          <div className="flex flex-wrap gap-1">
            {VOICE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setVoiceMode(preset.mode);
                  setVoiceFormattedText(preset.sample);
                  setVoiceSuggestedTarget(preset.mode === 'math' ? 'equation' : 'text');
                }}
                className="px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary font-label text-[11px] text-light-on-surface dark:text-dark-on-surface"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Footer Insert Actions */}
      <div className="flex flex-col gap-1.5 pt-1.5 border-t border-light-outline-variant dark:border-dark-outline-variant shrink-0">
        {matchedRepeater && (
          <button
            type="button"
            onClick={() => {
              onInsertRepeaterCommand(matchedRepeater);
              onClose();
            }}
            className="w-full py-1.5 px-2.5 rounded bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm flex items-center justify-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">format_list_numbered</span>
            <span>Print Spoken Count / Table Command</span>
          </button>
        )}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            disabled={!voiceFormattedText.trim()}
            onClick={() => {
              onInsertVoiceResult(voiceFormattedText.trim(), 'text');
              onClose();
            }}
            className={`py-1.5 px-2 rounded font-label text-[11px] disabled:opacity-40 transition-colors ${
              voiceSuggestedTarget === 'text'
                ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            + Text
          </button>
          <button
            type="button"
            disabled={!voiceFormattedText.trim()}
            onClick={() => {
              onInsertVoiceResult(voiceFormattedText.trim(), 'equation');
              onClose();
            }}
            className={`py-1.5 px-2 rounded font-label text-[11px] disabled:opacity-40 transition-colors ${
              voiceSuggestedTarget === 'equation'
                ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            + Formula
          </button>
          <button
            type="button"
            disabled={!voiceFormattedText.trim()}
            onClick={() => {
              onInsertVoiceResult(voiceFormattedText.trim(), 'sticky');
              onClose();
            }}
            className="py-1.5 px-2 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-[11px] disabled:opacity-40"
          >
            + Sticky
          </button>
        </div>
      </div>
    </div>
  );
}
