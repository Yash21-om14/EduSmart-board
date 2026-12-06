import { useId } from 'react';
import type { AlphabetArtKind, AlphabetItem } from '../data/alphabetCatalog';

let activeTtsAudio: HTMLAudioElement | null = null;

export async function speakAlphabetPhrase(
  phrase: string,
  lang: 'en-US' | 'hi-IN' = 'en-US'
): Promise<void> {
  if (activeTtsAudio) {
    activeTtsAudio.pause();
    activeTtsAudio = null;
  }

  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: phrase,
        style:
          lang === 'hi-IN'
            ? 'Warm, clear, cheerful teacher pronouncing Hindi alphabet and word slowly for young children'
            : 'Warm, clear, cheerful teacher pronouncing English alphabet and word for young children',
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data?.audioBase64) {
        const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
        activeTtsAudio = audio;
        await audio.play();
        return;
      }
    }
  } catch {
    // Fallback cleanly to browser speech synthesis
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(phrase);
    utter.lang = lang;
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
  }
}

interface ArtProps {
  artKind: AlphabetArtKind;
  colors: AlphabetItem['colors'];
  gradPrefix: string;
}

function renderPictureShapes({ artKind, colors, gradPrefix }: ArtProps) {
  const gMain = `${gradPrefix}-m`;
  const gAlt = `${gradPrefix}-a`;
  const gGold = `${gradPrefix}-g`;
  const gWood = `${gradPrefix}-w`;
  const gLeaf = `${gradPrefix}-l`;
  const gSky = `${gradPrefix}-s`;
  const gFur = `${gradPrefix}-f`;

  const shadowEllipse = <ellipse cx="60" cy="90" rx="34" ry="6" fill="rgba(15,23,42,0.28)" />;

  switch (artKind) {
    case 'apple':
      return (
        <>
          {shadowEllipse}
          <path d="M59 24 C59 16, 67 12, 70 14" stroke={`url(#${gWood})`} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M61 20 C72 10, 82 14, 78 24 C70 27, 63 24, 61 20 Z" fill={`url(#${gLeaf})`} />
          <path
            d="M60 28 C44 22, 26 34, 28 56 C30 78, 46 88, 56 84 C59 83, 61 83, 64 84 C74 88, 90 78, 92 56 C94 34, 76 22, 60 28 Z"
            fill={`url(#${gMain})`}
          />
          <ellipse cx="44" cy="43" rx="7" ry="12" transform="rotate(-18 44 43)" fill="rgba(255,255,255,0.42)" />
        </>
      );

    case 'ball':
      return (
        <>
          {shadowEllipse}
          <circle cx="60" cy="52" r="34" fill={`url(#${gMain})`} />
          <path d="M31 35 C48 44, 72 44, 89 35" stroke="#FFFBEB" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.85" />
          <path d="M29 66 C48 56, 72 56, 91 66" stroke={`url(#${gGold})`} strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="46" cy="36" r="10" fill="rgba(255,255,255,0.42)" />
        </>
      );

    case 'cat':
      return (
        <>
          {shadowEllipse}
          <path d="M84 74 C98 70, 102 52, 92 46" stroke={`url(#${gGold})`} strokeWidth="6" fill="none" strokeLinecap="round" />
          <ellipse cx="60" cy="68" rx="24" ry="19" fill={`url(#${gGold})`} />
          <polygon points="36,36 33,14 51,28" fill={`url(#${gGold})`} />
          <polygon points="84,36 87,14 69,28" fill={`url(#${gGold})`} />
          <polygon points="38,32 36,19 48,28" fill="#FDA4AF" />
          <polygon points="82,32 84,19 72,28" fill="#FDA4AF" />
          <ellipse cx="60" cy="42" rx="23" ry="19" fill={`url(#${gGold})`} />
          <circle cx="51" cy="40" r="3.2" fill="#0F172A" />
          <circle cx="69" cy="40" r="3.2" fill="#0F172A" />
          <circle cx="50" cy="39" r="1" fill="#FFFFFF" />
          <circle cx="68" cy="39" r="1" fill="#FFFFFF" />
          <polygon points="57,46 63,46 60,50" fill="#FB7185" />
          <path d="M40 44 L28 42 M40 48 L28 50 M80 44 L92 42 M80 48 L92 50" stroke="#78350F" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );

    case 'dog':
      return (
        <>
          {shadowEllipse}
          <ellipse cx="60" cy="69" rx="23" ry="18" fill={`url(#${gWood})`} />
          <ellipse cx="34" cy="44" rx="8" ry="16" transform="rotate(14 34 44)" fill="#78350F" />
          <ellipse cx="86" cy="44" rx="8" ry="16" transform="rotate(-14 86 44)" fill="#78350F" />
          <ellipse cx="60" cy="42" rx="22" ry="19" fill={`url(#${gWood})`} />
          <ellipse cx="60" cy="49" rx="12" ry="9" fill="#FDE68A" />
          <circle cx="51" cy="38" r="3" fill="#0F172A" />
          <circle cx="69" cy="38" r="3" fill="#0F172A" />
          <ellipse cx="60" cy="46" rx="4.5" ry="3" fill="#0F172A" />
          <path d="M56 54 Q60 60 64 54" stroke="#FB7185" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      );

    case 'elephant':
      return (
        <>
          {shadowEllipse}
          <ellipse cx="32" cy="45" rx="16" ry="20" fill={`url(#${gSky})`} />
          <ellipse cx="88" cy="45" rx="16" ry="20" fill={`url(#${gSky})`} />
          <ellipse cx="32" cy="46" rx="10" ry="13" fill="#BAE6FD" opacity="0.55" />
          <ellipse cx="88" cy="46" rx="10" ry="13" fill="#BAE6FD" opacity="0.55" />
          <ellipse cx="60" cy="65" rx="22" ry="20" fill={`url(#${gSky})`} />
          <circle cx="60" cy="43" r="21" fill={`url(#${gSky})`} />
          <path d="M60 47 C60 66, 76 74, 80 62" stroke={`url(#${gSky})`} strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M48 48 Q42 54 44 58" stroke="#FFFBEB" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M72 48 Q78 54 76 58" stroke="#FFFBEB" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <circle cx="51" cy="38" r="3" fill="#0F172A" />
          <circle cx="69" cy="38" r="3" fill="#0F172A" />
        </>
      );

    case 'fish':
      return (
        <>
          {shadowEllipse}
          <polygon points="84,52 106,33 106,71" fill={`url(#${gGold})`} />
          <ellipse cx="56" cy="52" rx="33" ry="22" fill={`url(#${gMain})`} />
          <path d="M48 30 L60 17 L68 31 Z" fill={`url(#${gGold})`} />
          <path d="M52 40 C60 46, 60 58, 52 64" stroke="rgba(255,255,255,0.65)" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M66 42 C72 47, 72 57, 66 62" stroke="rgba(255,255,255,0.45)" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <circle cx="38" cy="46" r="5" fill="#FFFFFF" />
          <circle cx="37" cy="46" r="2.5" fill="#0F172A" />
          <ellipse cx="47" cy="38" rx="10" ry="4" fill="rgba(255,255,255,0.35)" />
        </>
      );

    case 'grapes':
      return (
        <>
          {shadowEllipse}
          <path d="M60 15 L60 28" stroke={`url(#${gWood})`} strokeWidth="4" strokeLinecap="round" />
          <path d="M60 22 C73 14, 83 18, 76 26 Z" fill={`url(#${gLeaf})`} />
          {[
            [46, 36], [60, 34], [74, 36],
            [40, 49], [53, 49], [67, 49], [80, 49],
            [47, 62], [60, 62], [73, 62],
            [53, 74], [67, 74],
            [60, 84],
          ].map(([cx, cy], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r="9" fill={`url(#${gMain})`} />
              <circle cx={cx - 3} cy={cy - 3} r="2.6" fill="rgba(255,255,255,0.48)" />
            </g>
          ))}
        </>
      );

    case 'house':
      return (
        <>
          {shadowEllipse}
          <polygon points="80,18 90,18 90,34 80,28" fill={`url(#${gWood})`} />
          <rect x="30" y="45" width="60" height="42" rx="4" fill="#FEF3C7" />
          <polygon points="20,48 60,17 100,48" fill={`url(#${gMain})`} />
          <rect x="52" y="60" width="16" height="27" rx="3" fill={`url(#${gWood})`} />
          <circle cx="64" cy="74" r="2" fill="#FDE047" />
          <rect x="35" y="55" width="12" height="12" rx="2" fill={`url(#${gSky})`} />
          <rect x="73" y="55" width="12" height="12" rx="2" fill={`url(#${gSky})`} />
        </>
      );

    case 'icecream':
      return (
        <>
          {shadowEllipse}
          <polygon points="40,50 80,50 60,90" fill={`url(#${gGold})`} />
          <path d="M46 58 L74 58 M50 68 L70 68 M55 78 L65 78" stroke="#B45309" strokeWidth="1.8" opacity="0.5" />
          <circle cx="50" cy="43" r="14" fill={`url(#${gMain})`} />
          <circle cx="70" cy="43" r="14" fill={`url(#${gSky})`} />
          <circle cx="60" cy="29" r="15" fill="#FDF2F8" />
          <circle cx="60" cy="14" r="5" fill="#EF4444" />
          <circle cx="55" cy="24" r="4" fill="rgba(255,255,255,0.7)" />
        </>
      );

    case 'jug':
      return (
        <>
          {shadowEllipse}
          <path d="M77 42 C96 40, 96 72, 76 70" stroke={`url(#${gMain})`} strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M42 26 L78 26 L74 36 C84 48, 84 74, 72 86 L48 86 C36 74, 36 48, 46 36 Z" fill={`url(#${gMain})`} />
          <ellipse cx="60" cy="26" rx="18" ry="5" fill={`url(#${gAlt})`} />
          <ellipse cx="51" cy="56" rx="5" ry="15" fill="rgba(255,255,255,0.4)" />
        </>
      );

    case 'kite':
      return (
        <>
          <path d="M60 76 C50 86, 72 88, 66 95" stroke={`url(#${gGold})`} strokeWidth="3" fill="none" />
          <polygon points="60,12 94,44 60,78 26,44" fill={`url(#${gMain})`} />
          <polygon points="60,12 94,44 60,44" fill={`url(#${gGold})`} opacity="0.88" />
          <polygon points="26,44 60,44 60,78" fill={`url(#${gSky})`} opacity="0.72" />
          <line x1="60" y1="12" x2="60" y2="78" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="26" y1="44" x2="94" y2="44" stroke="#FFFFFF" strokeWidth="2" />
        </>
      );

    case 'lion':
      return (
        <>
          {shadowEllipse}
          <circle cx="60" cy="48" r="32" fill={`url(#${gWood})`} />
          {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
            <circle
              key={deg}
              cx={60 + 29 * Math.cos((deg * Math.PI) / 180)}
              cy={48 + 29 * Math.sin((deg * Math.PI) / 180)}
              r="9"
              fill={`url(#${gWood})`}
            />
          ))}
          <circle cx="60" cy="49" r="22" fill={`url(#${gGold})`} />
          <circle cx="52" cy="45" r="3" fill="#0F172A" />
          <circle cx="68" cy="45" r="3" fill="#0F172A" />
          <polygon points="56,52 64,52 60,57" fill="#78350F" />
          <path d="M54 60 Q60 65 66 60" stroke="#78350F" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </>
      );

    case 'moon':
      return (
        <>
          <path
            d="M72 16 C44 18, 28 42, 34 68 C40 86, 64 92, 84 80 C62 84, 48 68, 50 48 C52 32, 62 22, 72 16 Z"
            fill={`url(#${gGold})`}
          />
          <polygon points="82,25 85,32 92,33 86,38 88,45 82,41 76,45 78,38 72,33 79,32" fill="#FEF08A" />
          <circle cx="94" cy="56" r="3" fill="#FDE047" />
        </>
      );

    case 'nest':
      return (
        <>
          {shadowEllipse}
          <ellipse cx="48" cy="46" rx="9" ry="12" fill="#BAE6FD" />
          <ellipse cx="61" cy="44" rx="9" ry="12" fill="#FEF3C7" />
          <ellipse cx="73" cy="47" rx="9" ry="12" fill="#BAE6FD" />
          <path d="M22 52 C24 84, 96 84, 98 52 Z" fill={`url(#${gWood})`} />
          <ellipse cx="60" cy="52" rx="38" ry="10" fill="#B45309" />
          <path d="M30 62 Q60 72 90 62 M34 72 Q60 80 86 72" stroke="#FDE68A" strokeWidth="2" fill="none" opacity="0.55" />
        </>
      );

    case 'orange':
      return (
        <>
          {shadowEllipse}
          <path d="M60 18 C67 12, 78 14, 74 23 C67 25, 62 23, 60 18 Z" fill={`url(#${gLeaf})`} />
          <circle cx="60" cy="54" r="32" fill={`url(#${gGold})`} />
          <ellipse cx="46" cy="40" rx="8" ry="12" transform="rotate(-24 46 40)" fill="rgba(255,255,255,0.4)" />
          <circle cx="72" cy="64" r="2" fill="#EA580C" opacity="0.45" />
          <circle cx="65" cy="70" r="2" fill="#EA580C" opacity="0.45" />
        </>
      );

    case 'parrot':
      return (
        <>
          {shadowEllipse}
          <rect x="24" y="76" width="72" height="6" rx="3" fill={`url(#${gWood})`} />
          <path d="M48 76 L38 92 L50 92 Z" fill={`url(#${gMain})`} />
          <ellipse cx="58" cy="54" rx="18" ry="25" fill={`url(#${gLeaf})`} />
          <circle cx="61" cy="31" r="14" fill={`url(#${gLeaf})`} />
          <path d="M72 28 C84 28, 84 40, 72 41 Z" fill={`url(#${gGold})`} />
          <ellipse cx="54" cy="56" rx="10" ry="15" transform="rotate(-12 54 56)" fill="#4ADE80" />
          <circle cx="65" cy="28" r="3.5" fill="#FFFFFF" />
          <circle cx="66" cy="28" r="1.8" fill="#0F172A" />
        </>
      );

    case 'queen':
      return (
        <>
          {shadowEllipse}
          <polygon points="24,72 18,32 42,50 60,20 78,50 102,32 96,72" fill={`url(#${gGold})`} />
          <rect x="24" y="68" width="72" height="14" rx="4" fill={`url(#${gGold})`} />
          <circle cx="18" cy="30" r="5" fill={`url(#${gMain})`} />
          <circle cx="60" cy="18" r="6" fill={`url(#${gMain})`} />
          <circle cx="102" cy="30" r="5" fill={`url(#${gMain})`} />
          <circle cx="42" cy="75" r="4" fill="#38BDF8" />
          <circle cx="60" cy="75" r="4.5" fill="#FB7185" />
          <circle cx="78" cy="75" r="4" fill="#34D399" />
        </>
      );

    case 'rabbit':
      return (
        <>
          {shadowEllipse}
          <ellipse cx="48" cy="24" rx="7" ry="19" transform="rotate(-10 48 24)" fill="#F8FAFC" />
          <ellipse cx="72" cy="24" rx="7" ry="19" transform="rotate(10 72 24)" fill="#F8FAFC" />
          <ellipse cx="48" cy="25" rx="3.8" ry="13" transform="rotate(-10 48 25)" fill="#FDA4AF" />
          <ellipse cx="72" cy="25" rx="3.8" ry="13" transform="rotate(10 72 25)" fill="#FDA4AF" />
          <ellipse cx="60" cy="68" rx="22" ry="18" fill="#F1F5F9" />
          <circle cx="60" cy="46" r="18" fill="#FFFFFF" />
          <circle cx="53" cy="43" r="2.8" fill="#0F172A" />
          <circle cx="67" cy="43" r="2.8" fill="#0F172A" />
          <ellipse cx="60" cy="49" rx="3.8" ry="2.6" fill="#FB7185" />
        </>
      );

    case 'sun':
      return (
        <>
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <line
              key={deg}
              x1={60 + 28 * Math.cos((deg * Math.PI) / 180)}
              y1={50 + 28 * Math.sin((deg * Math.PI) / 180)}
              x2={60 + 40 * Math.cos((deg * Math.PI) / 180)}
              y2={50 + 40 * Math.sin((deg * Math.PI) / 180)}
              stroke="#FBBF24"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          ))}
          <circle cx="60" cy="50" r="24" fill={`url(#${gGold})`} />
          <circle cx="52" cy="42" r="7" fill="rgba(255,255,255,0.42)" />
        </>
      );

    case 'tree':
      return (
        <>
          {shadowEllipse}
          <rect x="52" y="56" width="16" height="32" rx="3" fill={`url(#${gWood})`} />
          <circle cx="42" cy="48" r="18" fill={`url(#${gLeaf})`} />
          <circle cx="78" cy="48" r="18" fill={`url(#${gLeaf})`} />
          <circle cx="60" cy="30" r="22" fill={`url(#${gLeaf})`} />
          <circle cx="53" cy="24" r="7" fill="rgba(255,255,255,0.28)" />
        </>
      );

    case 'umbrella':
      return (
        <>
          <path d="M60 16 L60 76 C60 85, 72 85, 72 76" stroke={`url(#${gWood})`} strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <path d="M22 50 C24 20, 96 20, 98 50 Q85 43 72 50 Q60 43 48 50 Q35 43 22 50 Z" fill={`url(#${gMain})`} />
          <path d="M44 25 C46 38, 46 46, 48 50" stroke="rgba(255,255,255,0.38)" strokeWidth="2.5" fill="none" />
          <path d="M76 25 C74 38, 74 46, 72 50" stroke="rgba(255,255,255,0.38)" strokeWidth="2.5" fill="none" />
        </>
      );

    case 'van':
      return (
        <>
          {shadowEllipse}
          <path d="M18 42 C18 32, 24 28, 34 28 L76 28 C86 28, 96 42, 102 50 L102 72 L18 72 Z" fill={`url(#${gGold})`} />
          <rect x="26" y="36" width="20" height="16" rx="3" fill={`url(#${gSky})`} />
          <rect x="50" y="36" width="18" height="16" rx="3" fill={`url(#${gSky})`} />
          <polygon points="73,36 86,36 94,52 73,52" fill={`url(#${gSky})`} />
          <circle cx="38" cy="74" r="10" fill="#1E293B" />
          <circle cx="38" cy="74" r="4.5" fill="#CBD5E1" />
          <circle cx="82" cy="74" r="10" fill="#1E293B" />
          <circle cx="82" cy="74" r="4.5" fill="#CBD5E1" />
        </>
      );

    case 'watch':
      return (
        <>
          {shadowEllipse}
          <rect x="48" y="10" width="24" height="22" rx="4" fill={`url(#${gWood})`} />
          <rect x="48" y="68" width="24" height="22" rx="4" fill={`url(#${gWood})`} />
          <circle cx="60" cy="50" r="25" fill={`url(#${gMain})`} />
          <circle cx="60" cy="50" r="19" fill="#FFFFFF" />
          <line x1="60" y1="50" x2="60" y2="36" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
          <line x1="60" y1="50" x2="71" y2="54" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="60" cy="50" r="2.8" fill="#0F172A" />
        </>
      );

    case 'xylophone':
      return (
        <>
          {shadowEllipse}
          <rect x="18" y="42" width="84" height="8" rx="3" fill={`url(#${gWood})`} />
          <rect x="18" y="64" width="84" height="8" rx="3" fill={`url(#${gWood})`} />
          {[
            { x: 22, h: 48, fill: '#EF4444' },
            { x: 35, h: 44, fill: '#F97316' },
            { x: 48, h: 40, fill: '#FACC15' },
            { x: 61, h: 36, fill: '#22C55E' },
            { x: 74, h: 32, fill: '#3B82F6' },
            { x: 87, h: 28, fill: '#A855F7' },
          ].map((b, idx) => (
            <rect key={idx} x={b.x} y={56 - b.h / 2} width="10" height={b.h} rx="4" fill={b.fill} />
          ))}
        </>
      );

    case 'yacht':
      return (
        <>
          <path d="M16 74 Q60 88 104 74 L92 60 L28 60 Z" fill={`url(#${gMain})`} />
          <line x1="56" y1="16" x2="56" y2="60" stroke={`url(#${gWood})`} strokeWidth="4" />
          <polygon points="58,18 92,55 58,55" fill="#FFFFFF" />
          <polygon points="54,24 30,55 54,55" fill={`url(#${gGold})`} />
          <path d="M12 83 Q36 78 60 83 T108 83" stroke={`url(#${gSky})`} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </>
      );

    case 'zebra':
      return (
        <>
          {shadowEllipse}
          <ellipse cx="62" cy="66" rx="22" ry="15" fill="#F8FAFC" />
          <rect x="44" y="74" width="6" height="14" rx="2" fill="#E2E8F0" />
          <rect x="72" y="74" width="6" height="14" rx="2" fill="#E2E8F0" />
          <path d="M40 60 L44 34 L62 34 L58 60 Z" fill="#FFFFFF" />
          <ellipse cx="44" cy="34" rx="14" ry="12" fill="#FFFFFF" />
          <polygon points="48,24 52,13 56,24" fill="#1E293B" />
          <path d="M48 54 L76 54 M52 62 L78 62 M40 44 L56 44" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="38" cy="32" r="2.6" fill="#0F172A" />
        </>
      );

    case 'pomegranate':
      return (
        <>
          {shadowEllipse}
          <polygon points="50,24 54,14 60,22 66,14 70,24" fill={`url(#${gMain})`} />
          <circle cx="60" cy="54" r="30" fill={`url(#${gMain})`} />
          <circle cx="62" cy="58" r="14" fill="#991B1B" />
          {[[57, 54], [64, 52], [60, 60], [67, 61], [56, 63]].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="3" fill="#FDA4AF" />
          ))}
          <ellipse cx="44" cy="40" rx="6" ry="10" transform="rotate(-20 44 40)" fill="rgba(255,255,255,0.38)" />
        </>
      );

    case 'mango':
      return (
        <>
          {shadowEllipse}
          <path d="M64 16 C75 10, 86 15, 80 24 Z" fill={`url(#${gLeaf})`} />
          <path d="M62 20 C84 22, 92 44, 78 66 C66 84, 42 88, 34 74 C28 62, 42 52, 42 38 C42 26, 52 19, 62 20 Z" fill={`url(#${gGold})`} />
          <ellipse cx="55" cy="36" rx="7" ry="12" transform="rotate(20 55 36)" fill="rgba(255,255,255,0.42)" />
        </>
      );

    case 'tamarind':
      return (
        <>
          {shadowEllipse}
          <path d="M26 56 C30 34, 52 24, 68 32 C82 39, 96 42, 92 56 C88 68, 72 64, 60 56 C46 48, 36 74, 26 56 Z" fill={`url(#${gWood})`} />
          <circle cx="44" cy="45" r="8" fill="#B45309" />
          <circle cx="66" cy="44" r="8" fill="#B45309" />
          <circle cx="82" cy="51" r="7" fill="#B45309" />
        </>
      );

    case 'sugarcane':
      return (
        <>
          {shadowEllipse}
          <path d="M36 22 C44 10, 56 14, 52 26 Z" fill={`url(#${gLeaf})`} />
          <path d="M68 18 C82 12, 90 22, 76 28 Z" fill={`url(#${gLeaf})`} />
          <rect x="44" y="20" width="12" height="68" rx="4" transform="rotate(-12 50 54)" fill={`url(#${gLeaf})`} />
          <rect x="64" y="22" width="12" height="66" rx="4" transform="rotate(10 70 54)" fill={`url(#${gGold})`} />
          <line x1="40" y1="42" x2="54" y2="40" stroke="#166534" strokeWidth="2.5" />
          <line x1="44" y1="62" x2="58" y2="60" stroke="#166534" strokeWidth="2.5" />
        </>
      );

    case 'owl':
      return (
        <>
          {shadowEllipse}
          <ellipse cx="60" cy="55" rx="25" ry="30" fill={`url(#${gWood})`} />
          <ellipse cx="60" cy="64" rx="15" ry="18" fill="#FDE68A" />
          <circle cx="48" cy="40" r="10" fill="#FFFFFF" />
          <circle cx="72" cy="40" r="10" fill="#FFFFFF" />
          <circle cx="48" cy="40" r="4.5" fill="#0F172A" />
          <circle cx="72" cy="40" r="4.5" fill="#0F172A" />
          <polygon points="56,46 64,46 60,55" fill={`url(#${gGold})`} />
          <polygon points="38,24 44,32 50,26" fill={`url(#${gWood})`} />
          <polygon points="82,24 76,32 70,26" fill={`url(#${gWood})`} />
        </>
      );

    case 'wool':
      return (
        <>
          {shadowEllipse}
          <circle cx="60" cy="52" r="30" fill={`url(#${gMain})`} />
          <path d="M34 42 Q60 28 86 42 M32 54 Q60 68 88 54 M44 26 Q56 54 44 78" stroke="rgba(255,255,255,0.45)" strokeWidth="3.5" fill="none" />
          <line x1="24" y1="22" x2="94" y2="78" stroke={`url(#${gGold})`} strokeWidth="4" strokeLinecap="round" />
          <line x1="94" y1="22" x2="24" y2="78" stroke={`url(#${gGold})`} strokeWidth="4" strokeLinecap="round" />
        </>
      );

    case 'sage':
      return (
        <>
          {shadowEllipse}
          <ellipse cx="60" cy="76" rx="30" ry="10" fill={`url(#${gGold})`} />
          <circle cx="60" cy="36" r="16" fill="#FDBA74" />
          <circle cx="60" cy="21" r="7" fill="#451A03" />
          <path d="M46 42 Q60 66 74 42 Z" fill="#F8FAFC" />
          <circle cx="54" cy="35" r="2.2" fill="#0F172A" />
          <circle cx="66" cy="35" r="2.2" fill="#0F172A" />
        </>
      );

    case 'shoe':
      return (
        <>
          {shadowEllipse}
          <path d="M26 36 L48 36 L58 56 L92 60 C98 62, 98 76, 88 76 L26 76 Z" fill={`url(#${gMain})`} />
          <rect x="24" y="72" width="70" height="8" rx="4" fill="#FFFFFF" />
          <line x1="56" y1="48" x2="66" y2="46" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="60" y1="54" x2="70" y2="52" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </>
      );

    case 'glasses':
      return (
        <>
          {shadowEllipse}
          <circle cx="38" cy="54" r="19" fill="rgba(56,189,248,0.28)" stroke={`url(#${gMain})`} strokeWidth="5.5" />
          <circle cx="82" cy="54" r="19" fill="rgba(56,189,248,0.28)" stroke={`url(#${gMain})`} strokeWidth="5.5" />
          <path d="M56 50 Q60 44 64 50" stroke={`url(#${gMain})`} strokeWidth="5" fill="none" />
          <line x1="21" y1="48" x2="36" y2="26" stroke={`url(#${gMain})`} strokeWidth="4" strokeLinecap="round" />
          <line x1="99" y1="48" x2="84" y2="26" stroke={`url(#${gMain})`} strokeWidth="4" strokeLinecap="round" />
        </>
      );

    case 'mortar':
      return (
        <>
          {shadowEllipse}
          <line x1="74" y1="18" x2="54" y2="54" stroke={`url(#${gWood})`} strokeWidth="10" strokeLinecap="round" />
          <path d="M26 42 L94 42 L84 78 L36 78 Z" fill={`url(#${gGold})`} />
          <rect x="34" y="78" width="52" height="8" rx="3" fill={`url(#${gWood})`} />
          <ellipse cx="60" cy="42" rx="34" ry="7" fill="#FEF3C7" opacity="0.65" />
        </>
      );

    case 'flower':
      return (
        <>
          {shadowEllipse}
          <line x1="60" y1="52" x2="60" y2="88" stroke={`url(#${gLeaf})`} strokeWidth="5" strokeLinecap="round" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <circle
              key={deg}
              cx={60 + 20 * Math.cos((deg * Math.PI) / 180)}
              cy={42 + 20 * Math.sin((deg * Math.PI) / 180)}
              r="12"
              fill={`url(#${gMain})`}
            />
          ))}
          <circle cx="60" cy="42" r="11" fill={`url(#${gGold})`} />
        </>
      );

    case 'morning':
      return (
        <>
          <path d="M16 74 L104 74" stroke={`url(#${gLeaf})`} strokeWidth="6" strokeLinecap="round" />
          <path d="M32 74 A28 28 0 0 1 88 74 Z" fill={`url(#${gGold})`} />
          {[210, 240, 270, 300, 330].map((deg) => (
            <line
              key={deg}
              x1={60 + 32 * Math.cos((deg * Math.PI) / 180)}
              y1={74 + 32 * Math.sin((deg * Math.PI) / 180)}
              x2={60 + 43 * Math.cos((deg * Math.PI) / 180)}
              y2={74 + 43 * Math.sin((deg * Math.PI) / 180)}
              stroke="#FBBF24"
              strokeWidth="4"
              strokeLinecap="round"
            />
          ))}
        </>
      );

    case 'pigeon':
      return (
        <>
          {shadowEllipse}
          <ellipse cx="56" cy="58" rx="24" ry="18" fill={`url(#${gSky})`} />
          <polygon points="34,58 18,68 32,74" fill="#475569" />
          <circle cx="72" cy="36" r="12" fill={`url(#${gSky})`} />
          <polygon points="82,34 94,38 82,42" fill={`url(#${gGold})`} />
          <circle cx="74" cy="34" r="2.5" fill="#0F172A" />
          <ellipse cx="52" cy="58" rx="14" ry="9" transform="rotate(-14 52 58)" fill="#E2E8F0" />
        </>
      );

    case 'flowerpot':
      return (
        <>
          {shadowEllipse}
          <line x1="60" y1="30" x2="60" y2="54" stroke={`url(#${gLeaf})`} strokeWidth="4" />
          <circle cx="60" cy="24" r="10" fill={`url(#${gGold})`} />
          <circle cx="48" cy="24" r="7" fill={`url(#${gMain})`} />
          <circle cx="72" cy="24" r="7" fill={`url(#${gMain})`} />
          <polygon points="34,52 86,52 76,86 44,86" fill={`url(#${gWood})`} />
          <rect x="30" y="46" width="60" height="9" rx="3" fill="#EA580C" />
        </>
      );

    case 'spoon':
      return (
        <>
          {shadowEllipse}
          <ellipse cx="38" cy="34" rx="18" ry="13" transform="rotate(-35 38 34)" fill="#CBD5E1" />
          <line x1="49" y1="45" x2="88" y2="84" stroke="#94A3B8" strokeWidth="8" strokeLinecap="round" />
          <ellipse cx="36" cy="32" rx="10" ry="6" transform="rotate(-35 36 32)" fill="#FFFFFF" opacity="0.6" />
        </>
      );

    case 'ship':
      return (
        <>
          <polygon points="18,62 102,62 90,80 30,80" fill={`url(#${gMain})`} />
          <rect x="40" y="42" width="40" height="20" rx="3" fill="#FFFFFF" />
          <rect x="52" y="22" width="12" height="20" rx="2" fill={`url(#${gGold})`} />
          <circle cx="48" cy="52" r="3" fill={`url(#${gSky})`} />
          <circle cx="60" cy="52" r="3" fill={`url(#${gSky})`} />
          <circle cx="72" cy="52" r="3" fill={`url(#${gSky})`} />
          <path d="M12 85 Q36 80 60 85 T108 85" stroke={`url(#${gSky})`} strokeWidth="3.5" fill="none" />
        </>
      );

    case 'flag':
      return (
        <>
          {shadowEllipse}
          <rect x="28" y="14" width="6" height="74" rx="3" fill={`url(#${gWood})`} />
          <rect x="34" y="18" width="56" height="12" fill="#F97316" />
          <rect x="34" y="30" width="56" height="12" fill="#FFFFFF" />
          <rect x="34" y="42" width="56" height="12" fill="#16A34A" />
          <circle cx="62" cy="36" r="4.5" stroke="#1D4ED8" strokeWidth="1.6" fill="none" />
        </>
      );

    case 'tomato':
      return (
        <>
          {shadowEllipse}
          <circle cx="60" cy="56" r="30" fill={`url(#${gMain})`} />
          <polygon points="60,18 65,28 76,26 67,33 70,42 60,36 50,42 53,33 44,26 55,28" fill={`url(#${gLeaf})`} />
          <ellipse cx="44" cy="46" rx="7" ry="11" transform="rotate(-20 44 46)" fill="rgba(255,255,255,0.42)" />
        </>
      );

    case 'cart':
      return (
        <>
          {shadowEllipse}
          <rect x="28" y="40" width="64" height="24" rx="3" fill={`url(#${gWood})`} />
          <line x1="14" y1="62" x2="28" y2="54" stroke={`url(#${gWood})`} strokeWidth="5" strokeLinecap="round" />
          <circle cx="44" cy="72" r="12" fill="#451A03" />
          <circle cx="44" cy="72" r="5" fill="#FDE68A" />
          <circle cx="78" cy="72" r="12" fill="#451A03" />
          <circle cx="78" cy="72" r="5" fill="#FDE68A" />
        </>
      );

    case 'damaru':
      return (
        <>
          {shadowEllipse}
          <polygon points="32,20 88,20 60,50" fill={`url(#${gMain})`} />
          <polygon points="32,80 88,80 60,50" fill={`url(#${gMain})`} />
          <ellipse cx="60" cy="20" rx="28" ry="6" fill="#FEF3C7" />
          <ellipse cx="60" cy="80" rx="28" ry="6" fill="#FEF3C7" />
          <rect x="52" y="46" width="16" height="8" rx="3" fill={`url(#${gGold})`} />
        </>
      );

    case 'drum':
      return (
        <>
          {shadowEllipse}
          <ellipse cx="60" cy="52" rx="34" ry="22" fill={`url(#${gWood})`} />
          <ellipse cx="28" cy="52" rx="8" ry="18" fill="#FEF3C7" />
          <ellipse cx="92" cy="52" rx="8" ry="18" fill="#FEF3C7" />
          <path d="M34 36 L48 68 L62 34 L76 68 L88 38" stroke="#FDE047" strokeWidth="2.5" fill="none" />
        </>
      );

    case 'arrow':
      return (
        <>
          <line x1="20" y1="74" x2="84" y2="24" stroke={`url(#${gGold})`} strokeWidth="6" strokeLinecap="round" />
          <polygon points="74,18 96,15 88,36" fill={`url(#${gMain})`} />
          <polygon points="18,76 28,62 34,76" fill={`url(#${gSky})`} />
        </>
      );

    case 'watermelon':
      return (
        <>
          {shadowEllipse}
          <path d="M22 46 A38 38 0 0 0 98 46 Z" fill={`url(#${gLeaf})`} />
          <path d="M28 46 A32 32 0 0 0 92 46 Z" fill={`url(#${gMain})`} />
          <circle cx="48" cy="56" r="2.2" fill="#0F172A" />
          <circle cx="60" cy="62" r="2.2" fill="#0F172A" />
          <circle cx="72" cy="56" r="2.2" fill="#0F172A" />
        </>
      );

    case 'thermos':
      return (
        <>
          {shadowEllipse}
          <rect x="42" y="28" width="36" height="58" rx="8" fill={`url(#${gMain})`} />
          <rect x="44" y="14" width="32" height="16" rx="5" fill={`url(#${gGold})`} />
          <ellipse cx="52" cy="56" rx="4" ry="18" fill="rgba(255,255,255,0.4)" />
        </>
      );

    case 'inkpot':
      return (
        <>
          {shadowEllipse}
          <line x1="68" y1="36" x2="86" y2="12" stroke="#FDE047" strokeWidth="4" strokeLinecap="round" />
          <rect x="34" y="40" width="52" height="44" rx="10" fill={`url(#${gMain})`} />
          <rect x="44" y="28" width="32" height="14" rx="4" fill="#CBD5E1" />
          <ellipse cx="46" cy="60" rx="5" ry="12" fill="rgba(255,255,255,0.35)" />
        </>
      );

    case 'bow':
      return (
        <>
          <path d="M36 16 C82 28, 82 72, 36 84" stroke={`url(#${gGold})`} strokeWidth="7" fill="none" strokeLinecap="round" />
          <line x1="36" y1="16" x2="36" y2="84" stroke="#E2E8F0" strokeWidth="2.5" />
          <line x1="24" y1="50" x2="88" y2="50" stroke={`url(#${gMain})`} strokeWidth="4" strokeLinecap="round" />
          <polygon points="84,43 96,50 84,57" fill={`url(#${gMain})`} />
        </>
      );

    case 'tap':
      return (
        <>
          {shadowEllipse}
          <path d="M24 38 L68 38 C80 38, 84 48, 84 58 L70 58 L70 50 L24 50 Z" fill="#94A3B8" />
          <rect x="42" y="22" width="24" height="6" rx="3" fill={`url(#${gMain})`} />
          <rect x="51" y="28" width="6" height="10" fill="#64748B" />
          <path d="M77 62 C70 74, 70 84, 77 84 C84 84, 84 74, 77 62 Z" fill={`url(#${gSky})`} />
        </>
      );

    case 'fruitbowl':
      return (
        <>
          {shadowEllipse}
          <circle cx="44" cy="44" r="14" fill="#EF4444" />
          <circle cx="72" cy="44" r="14" fill="#F59E0B" />
          <circle cx="58" cy="36" r="13" fill="#A855F7" />
          <path d="M24 50 C26 84, 94 84, 96 50 Z" fill={`url(#${gSky})`} />
        </>
      );

    case 'duck':
      return (
        <>
          {shadowEllipse}
          <ellipse cx="56" cy="64" rx="26" ry="18" fill="#FFFFFF" />
          <circle cx="74" cy="36" r="13" fill="#FFFFFF" />
          <polygon points="85,34 99,38 85,43" fill={`url(#${gGold})`} />
          <circle cx="77" cy="33" r="2.5" fill="#0F172A" />
          <ellipse cx="52" cy="64" rx="14" ry="8" fill="#E2E8F0" />
        </>
      );

    case 'bear':
      return (
        <>
          {shadowEllipse}
          <circle cx="38" cy="26" r="10" fill={`url(#${gFur})`} />
          <circle cx="82" cy="26" r="10" fill={`url(#${gFur})`} />
          <ellipse cx="60" cy="68" rx="23" ry="18" fill={`url(#${gFur})`} />
          <circle cx="60" cy="44" r="22" fill={`url(#${gFur})`} />
          <ellipse cx="60" cy="50" rx="11" ry="8" fill="#FDE68A" />
          <circle cx="52" cy="39" r="3" fill="#0F172A" />
          <circle cx="68" cy="39" r="3" fill="#0F172A" />
          <ellipse cx="60" cy="47" rx="4" ry="2.8" fill="#0F172A" />
        </>
      );

    case 'yajna':
      return (
        <>
          {shadowEllipse}
          <path d="M58 14 C72 28, 72 44, 58 48 C46 44, 48 28, 58 14 Z" fill="#F97316" />
          <path d="M58 24 C65 32, 65 42, 58 46 C52 42, 52 32, 58 24 Z" fill="#FDE047" />
          <polygon points="28,50 92,50 80,80 40,80" fill={`url(#${gWood})`} />
          <rect x="24" y="48" width="72" height="8" rx="2" fill={`url(#${gGold})`} />
        </>
      );

    case 'chariot':
      return (
        <>
          {shadowEllipse}
          <path d="M32 34 L86 34 L94 64 L32 64 Z" fill={`url(#${gGold})`} />
          <path d="M40 34 C46 16, 78 16, 84 34 Z" fill={`url(#${gMain})`} />
          <circle cx="48" cy="70" r="15" fill={`url(#${gWood})`} />
          <circle cx="48" cy="70" r="6" fill="#FDE68A" />
          <circle cx="80" cy="70" r="15" fill={`url(#${gWood})`} />
          <circle cx="80" cy="70" r="6" fill="#FDE68A" />
        </>
      );

    case 'top':
      return (
        <>
          {shadowEllipse}
          <line x1="60" y1="14" x2="60" y2="88" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
          <path d="M30 42 C30 28, 90 28, 90 42 L60 80 Z" fill={`url(#${gMain})`} />
          <ellipse cx="60" cy="40" rx="30" ry="8" fill={`url(#${gGold})`} />
        </>
      );

    case 'forest':
      return (
        <>
          {shadowEllipse}
          <rect x="34" y="54" width="10" height="30" fill={`url(#${gWood})`} />
          <rect x="74" y="54" width="10" height="30" fill={`url(#${gWood})`} />
          <rect x="54" y="48" width="12" height="38" fill={`url(#${gWood})`} />
          <polygon points="39,20 20,58 58,58" fill={`url(#${gLeaf})`} />
          <polygon points="79,22 60,58 98,58" fill={`url(#${gLeaf})`} />
          <polygon points="60,12 38,54 82,54" fill="#22C55E" />
        </>
      );

    case 'turnip':
      return (
        <>
          {shadowEllipse}
          <path d="M56 30 C46 12, 58 10, 60 28 C64 10, 76 12, 64 30 Z" fill={`url(#${gLeaf})`} />
          <path d="M34 50 C34 32, 86 32, 86 50 C86 68, 66 76, 60 88 C54 76, 34 68, 34 50 Z" fill={`url(#${gMain})`} />
          <path d="M36 56 C44 70, 56 76, 60 88 C64 76, 76 70, 84 56 Z" fill="#F8FAFC" />
        </>
      );

    case 'hexagon':
      return (
        <>
          {shadowEllipse}
          <polygon points="60,14 94,32 94,68 60,86 26,68 26,32" fill={`url(#${gMain})`} />
          <polygon points="60,24 84,37 84,63 60,76 36,63 36,37" fill="rgba(255,255,255,0.22)" />
        </>
      );

    case 'shield':
      return (
        <>
          {shadowEllipse}
          <path d="M28 20 L60 12 L92 20 L88 56 C86 72, 60 86, 60 86 C60 86, 34 72, 32 56 Z" fill={`url(#${gGold})`} />
          <path d="M36 26 L60 20 L84 26 L80 54 C78 66, 60 77, 60 77 C60 77, 42 66, 40 54 Z" fill={`url(#${gMain})`} />
          <circle cx="60" cy="48" r="10" fill="#FDE047" />
        </>
      );

    case 'trident':
      return (
        <>
          <line x1="60" y1="12" x2="60" y2="88" stroke={`url(#${gGold})`} strokeWidth="6" strokeLinecap="round" />
          <path d="M34 24 C34 46, 86 46, 86 24" stroke={`url(#${gGold})`} strokeWidth="6" fill="none" strokeLinecap="round" />
          <polygon points="55,14 60,6 65,14" fill="#FEF08A" />
        </>
      );

    case 'scholar':
      return (
        <>
          {shadowEllipse}
          <path d="M22 30 L58 36 L58 78 L22 70 Z" fill="#FFFFFF" stroke={`url(#${gMain})`} strokeWidth="3" />
          <path d="M98 30 L62 36 L62 78 L98 70 Z" fill="#F8FAFC" stroke={`url(#${gMain})`} strokeWidth="3" />
          <line x1="30" y1="45" x2="50" y2="48" stroke="#94A3B8" strokeWidth="2.5" />
          <line x1="30" y1="55" x2="50" y2="58" stroke="#94A3B8" strokeWidth="2.5" />
          <line x1="70" y1="48" x2="90" y2="45" stroke="#94A3B8" strokeWidth="2.5" />
          <line x1="70" y1="58" x2="90" y2="55" stroke="#94A3B8" strokeWidth="2.5" />
        </>
      );

    case 'blank_gem':
    default:
      return (
        <>
          {shadowEllipse}
          <polygon points="36,24 84,24 98,44 60,84 22,44" fill={`url(#${gMain})`} />
          <polygon points="36,24 84,24 72,44 48,44" fill="rgba(255,255,255,0.4)" />
          <polygon points="48,44 72,44 60,84" fill="rgba(255,255,255,0.18)" />
        </>
      );
  }
}

export function AlphabetPictureArt({
  artKind,
  colors,
}: {
  artKind: AlphabetArtKind;
  colors: AlphabetItem['colors'];
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradPrefix = `art-${uid}`;

  return (
    <svg viewBox="0 0 120 100" className="w-full h-full overflow-visible">
      <defs>
        <radialGradient id={`${gradPrefix}-m`} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="28%" stopColor={colors.secondary} />
          <stop offset="100%" stopColor={colors.primary} />
        </radialGradient>
        <linearGradient id={`${gradPrefix}-a`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={colors.secondary} />
          <stop offset="100%" stopColor={colors.primary} />
        </linearGradient>
        <radialGradient id={`${gradPrefix}-g`} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
        <linearGradient id={`${gradPrefix}-w`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <radialGradient id={`${gradPrefix}-l`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="50%" stopColor="#22C55E" />
          <stop offset="100%" stopColor="#15803D" />
        </radialGradient>
        <radialGradient id={`${gradPrefix}-s`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="50%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </radialGradient>
        <radialGradient id={`${gradPrefix}-f`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#451A03" />
        </radialGradient>
      </defs>
      {renderPictureShapes({ artKind, colors, gradPrefix })}
    </svg>
  );
}

export function Alphabet3DCard({
  item,
  isLightBoard,
  compact = false,
}: {
  item: AlphabetItem;
  isLightBoard: boolean;
  compact?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const cardBg = isLightBoard ? '#FFFFFF' : '#181B23';
  const cardBorder = item.colors.primary;
  const wordColor = isLightBoard ? '#111827' : '#F8FAFC';
  const subColor = isLightBoard ? '#4B5563' : '#94A3B8';

  return (
    <svg
      viewBox="0 0 220 240"
      className="w-full h-full select-none"
      role="img"
      aria-label={`${item.letter} for ${item.word}`}
    >
      <defs>
        <linearGradient id={`card-sheen-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={item.colors.secondary} stopOpacity="0.28" />
          <stop offset="55%" stopColor={item.colors.primary} stopOpacity="0.08" />
          <stop offset="100%" stopColor={item.colors.primary} stopOpacity="0.24" />
        </linearGradient>
        <linearGradient id={`letter-grad-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="35%" stopColor={item.colors.secondary} />
          <stop offset="100%" stopColor={item.colors.primary} />
        </linearGradient>
      </defs>

      {/* 3D Extruded Back Depth */}
      <rect x="10" y="12" width="202" height="222" rx="18" fill={item.colors.primary} opacity="0.32" />

      {/* Main Card Body */}
      <rect
        x="6"
        y="6"
        width="202"
        height="222"
        rx="18"
        fill={cardBg}
        stroke={cardBorder}
        strokeWidth={compact ? '3' : '2.5'}
      />
      <rect x="6" y="6" width="202" height="222" rx="18" fill={`url(#card-sheen-${uid})`} />

      {/* Gloss Highlight Strip */}
      <path d="M22 14 H192" stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" strokeLinecap="round" />

      {/* 3D Extruded Letter */}
      <text
        x="24"
        y="49"
        fontSize={item.script === 'hindi' ? '36' : '38'}
        fontWeight="800"
        fontFamily='"Wix Madefor Display", "Noto Sans Devanagari", sans-serif'
        fill="#0F172A"
        opacity="0.45"
      >
        {item.letter}
        {item.secondary ? ` ${item.secondary}` : ''}
      </text>
      <text
        x="21"
        y="46"
        fontSize={item.script === 'hindi' ? '36' : '38'}
        fontWeight="800"
        fontFamily='"Wix Madefor Display", "Noto Sans Devanagari", sans-serif'
        fill={`url(#letter-grad-${uid})`}
        stroke={isLightBoard ? item.colors.primary : 'rgba(255,255,255,0.35)'}
        strokeWidth="0.8"
      >
        {item.letter}
        {item.secondary ? ` ${item.secondary}` : ''}
      </text>

      {/* Script Pill Tag */}
      <rect
        x="140"
        y="18"
        width="54"
        height="22"
        rx="6"
        fill={item.colors.primary}
        opacity="0.22"
      />
      <text
        x="167"
        y="33"
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fontFamily='"Spline Sans Mono", "Noto Sans Devanagari", sans-serif'
        fill={isLightBoard ? item.colors.primary : '#F8FAFC'}
      >
        {item.script === 'hindi' ? 'हिन्दी' : '3D ABC'}
      </text>

      {/* 3D Picture Frame */}
      <rect
        x="22"
        y="56"
        width="170"
        height="116"
        rx="14"
        fill={isLightBoard ? item.colors.accent : 'rgba(255,255,255,0.06)'}
        stroke={item.colors.secondary}
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />

      <svg x="32" y="61" width="150" height="106" viewBox="0 0 120 100">
        <AlphabetPictureArt artKind={item.artKind} colors={item.colors} />
      </svg>

      {/* Word & Meaning Footer */}
      <text
        x="107"
        y="198"
        textAnchor="middle"
        fontSize={compact ? '21' : '22'}
        fontWeight="700"
        fontFamily='"Wix Madefor Display", "Noto Sans Devanagari", sans-serif'
        fill={wordColor}
      >
        {item.word}
      </text>
      {!compact && (
        <text
          x="107"
          y="217"
          textAnchor="middle"
          fontSize="12"
          fontWeight="500"
          fontFamily='"Instrument Sans", "Noto Sans Devanagari", sans-serif'
          fill={subColor}
        >
          {item.meaning}
        </text>
      )}
    </svg>
  );
}
