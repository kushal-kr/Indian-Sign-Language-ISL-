/**
 * LiveTranslatorPage — Real-time ISL recognition using MediaPipe Hands.
 * Runs 100% client-side. No API key or credits needed.
 * Letter-add logic:
 *  1. A letter is "confirmed" after CONFIRM_FRAMES consecutive identical detections (~0.2s)
 *  2. After adding a letter, a COOLDOWN_MS lockout prevents any new addition
 *  3. To add the SAME letter again, the gesture must first break (hand not visible or different letter)
 */
import { useRef, useEffect, useState, useCallback } from 'react';
import {
  Camera, CameraOff, Trash2, Copy, RefreshCw,
  CheckCircle, Loader2, AlertTriangle, Info
} from 'lucide-react';
import { classifyISL } from '../gesture_engine';
import { storage } from '../data';

// ── Tuning constants ──────────────────────────────────────────────────────────
const CONFIRM_FRAMES = 4;    // consecutive frames needed to confirm a letter
const COOLDOWN_MS = 1200; // ms lockout after each letter is added

// ── MediaPipe loader (lazy singleton) ────────────────────────────────────────
let mpHandsPromise = null;
function loadMediaPipe() {
  if (mpHandsPromise) return mpHandsPromise;
  mpHandsPromise = new Promise((resolve, reject) => {
    const scripts = [
      'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js',
      'https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js',
      'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js',
    ];
    let loaded = 0;
    scripts.forEach((src) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        loaded++; if (loaded === scripts.length) resolve(); return;
      }
      const s = document.createElement('script');
      s.src = src; s.crossOrigin = 'anonymous';
      s.onload = () => { loaded++; if (loaded === scripts.length) resolve(); };
      s.onerror = reject;
      document.head.appendChild(s);
    });
  });
  return mpHandsPromise;
}

// Hand skeleton connections
const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

// ─────────────────────────────────────────────────────────────────────────────

export default function LiveTranslatorPage({ onDetection }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const handsRef = useRef(null);
  const animFrameRef = useRef(null);

  // Detection state (refs for perf, don't need re-render)
  const accumRef = useRef({ letter: null, count: 0 });
  const lastAddedRef = useRef(null);  // letter that was just added
  const cooldownUntilRef = useRef(0);     // timestamp when cooldown expires
  const gestureBrokenRef = useRef(true);  // must break gesture before same-letter re-add

  const [isStreaming, setIsStreaming] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [mpLoading, setMpLoading] = useState(false);
  const [detectedLetter, setDetectedLetter] = useState(null);
  const [confidence, setConfidence] = useState(0);
  const [progress, setProgress] = useState(0);      // 0-100 fill bar
  const [inCooldown, setInCooldown] = useState(false);
  const [currentWord, setCurrentWord] = useState('');
  const [wordHistory, setWordHistory] = useState([]);
  const [error, setError] = useState('');
  const [handVisible, setHandVisible] = useState(false);
  const [frameCount, setFrameCount] = useState(0);
  const [justAdded, setJustAdded] = useState(null);   // flash letter

  // ── Camera setup ─────────────────────────────────────────────────────────
  const startCamera = async () => {
    try {
      setError('');
      setMpLoading(true);
      await loadMediaPipe();

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: 'user' },
      });
      streamRef.current = stream;

      const video = videoRef.current;
      video.srcObject = stream;
      await new Promise((res) => { video.onloadedmetadata = res; });
      try { await video.play(); } catch (e) { if (e.name !== 'AbortError') throw e; }

      // Init MediaPipe Hands
      const hands = new window.Hands({
        locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`,
      });
      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 0,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.4,
      });
      hands.onResults((results) => {
        drawSkeleton(results);
        processResults(results);
      });
      handsRef.current = hands;

      setMpLoading(false);
      setIsStreaming(true);
    } catch (err) {
      setMpLoading(false);
      setError(`Error: ${err.message}`);
    }
  };

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(animFrameRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    handsRef.current = null;
    setIsStreaming(false);
    setIsRunning(false);
    setHandVisible(false);
    setDetectedLetter(null);
    setProgress(0);
    setInCooldown(false);
  }, []);

  // ── Detection loop ────────────────────────────────────────────────────────
  const detect = useCallback(async () => {
    if (videoRef.current?.readyState >= 2 && handsRef.current) {
      await handsRef.current.send({ image: videoRef.current });
      setFrameCount((c) => c + 1);
    }
    animFrameRef.current = requestAnimationFrame(detect);
  }, []);

  const startDetection = useCallback(() => {
    accumRef.current = { letter: null, count: 0 };
    lastAddedRef.current = null;
    cooldownUntilRef.current = 0;
    gestureBrokenRef.current = true;
    setIsRunning(true);
    setProgress(0);
    animFrameRef.current = requestAnimationFrame(detect);
  }, [detect]);

  const stopDetection = useCallback(() => {
    cancelAnimationFrame(animFrameRef.current);
    setIsRunning(false);
    setProgress(0);
    setInCooldown(false);
    setDetectedLetter(null);
    accumRef.current = { letter: null, count: 0 };
  }, []);

  // ── Canvas skeleton drawing ───────────────────────────────────────────────
  const drawSkeleton = useCallback((results) => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!results.multiHandLandmarks?.length) return;
    const lm = results.multiHandLandmarks[0];

    // Connections
    ctx.strokeStyle = 'rgba(251,146,60,0.85)';
    ctx.lineWidth = 2.5;
    HAND_CONNECTIONS.forEach(([a, b]) => {
      ctx.beginPath();
      ctx.moveTo(lm[a].x * canvas.width, lm[a].y * canvas.height);
      ctx.lineTo(lm[b].x * canvas.width, lm[b].y * canvas.height);
      ctx.stroke();
    });

    // Dots
    lm.forEach((pt) => {
      ctx.beginPath();
      ctx.arc(pt.x * canvas.width, pt.y * canvas.height, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fill();
    });
  }, []);

  // ── Core gesture logic ────────────────────────────────────────────────────
  const processResults = useCallback((results) => {
    const now = Date.now();
    const inCD = now < cooldownUntilRef.current;

    if (!results.multiHandLandmarks?.length) {
      // No hand visible
      setHandVisible(false);
      setDetectedLetter(null);
      setProgress(0);
      setInCooldown(false);
      accumRef.current = { letter: null, count: 0 };
      gestureBrokenRef.current = true; // gesture is broken → same letter allowed again
      return;
    }

    setHandVisible(true);
    const lm = results.multiHandLandmarks[0];
    const result = classifyISL(lm);

    // ── Cooldown: show it but don't add ──────────────────────────────────
    if (inCD) {
      setInCooldown(true);
      if (result) {
        setDetectedLetter(result.letter);
        setConfidence(result.confidence);
      }
      // Reset accumulator during cooldown so the next letter starts fresh
      accumRef.current = { letter: null, count: 0 };
      return;
    }
    setInCooldown(false);

    if (!result) {
      accumRef.current = { letter: null, count: 0 };
      setDetectedLetter(null);
      setProgress(0);
      gestureBrokenRef.current = true;
      return;
    }

    // Gesture is showing a recognizable letter — track if it broke since last add
    if (result.letter !== lastAddedRef.current) {
      gestureBrokenRef.current = true;
    }

    setDetectedLetter(result.letter);
    setConfidence(result.confidence);

    // ── Accumulate consecutive frames ────────────────────────────────────
    const acc = accumRef.current;
    if (acc.letter === result.letter) {
      acc.count = Math.min(acc.count + 1, CONFIRM_FRAMES);
    } else {
      acc.letter = result.letter;
      acc.count = 1;
    }

    // Progress bar (0–100%)
    setProgress(Math.round((acc.count / CONFIRM_FRAMES) * 100));

    // ── Confirm & add letter ─────────────────────────────────────────────
    if (acc.count >= CONFIRM_FRAMES && gestureBrokenRef.current) {
      // Add the letter
      setCurrentWord((w) => w + result.letter);
      onDetection?.(result.letter, result.confidence);

      // Flash animation
      setJustAdded(result.letter);
      setTimeout(() => setJustAdded(null), 600);

      // Lock out further adds
      cooldownUntilRef.current = now + COOLDOWN_MS;
      gestureBrokenRef.current = false; // must break gesture to re-add same letter
      lastAddedRef.current = result.letter;
      acc.count = 0;
      setProgress(0);
    }
  }, [onDetection]);

  const saveWord = () => {
    if (currentWord.trim()) {
      setWordHistory((prev) => [
        { word: currentWord, timestamp: new Date().toLocaleTimeString() },
        ...prev.slice(0, 9),
      ]);
      setCurrentWord('');
    }
  };

  useEffect(() => () => stopCamera(), [stopCamera]);

  // Cooldown countdown tick
  const [cooldownPct, setCooldownPct] = useState(0);
  useEffect(() => {
    if (!inCooldown) { setCooldownPct(0); return; }
    const id = setInterval(() => {
      const remaining = cooldownUntilRef.current - Date.now();
      if (remaining <= 0) { setInCooldown(false); setCooldownPct(0); clearInterval(id); }
      else setCooldownPct(Math.round((remaining / COOLDOWN_MS) * 100));
    }, 50);
    return () => clearInterval(id);
  }, [inCooldown]);

  // ─────────────────────────────────────────────────────────────────────────
  const SUPPORTED = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  return (
    <div className="page-transition min-h-screen pt-20 pb-16 px-4">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-black text-white mb-2">Live ISL Translator</h1>
          <p className="text-gray-400">
            Real-time hand recognition powered by MediaPipe — no API key needed
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Video feed ─────────────────────────────────────────────── */}
          <div className="lg:col-span-2 space-y-4">

            <div className="glass rounded-3xl overflow-hidden relative" style={{ aspectRatio: '4/3' }}>

              {/* Video */}
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                muted playsInline autoPlay
                style={{ transform: 'scaleX(-1)', display: isStreaming ? 'block' : 'none' }}
              />

              {/* Skeleton canvas */}
              {isStreaming && (
                <canvas
                  ref={canvasRef}
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  style={{ transform: 'scaleX(-1)' }}
                />
              )}

              {/* Idle placeholder */}
              {!isStreaming && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                  <div className="w-20 h-20 rounded-full bg-gray-800/80 flex items-center justify-center">
                    <CameraOff size={36} className="text-gray-600" />
                  </div>
                  <p className="text-gray-500 text-center text-sm max-w-xs">
                    Camera is off. Click "Enable Camera" to start live ISL recognition.
                  </p>
                </div>
              )}

              {/* Viewfinder */}
              {isStreaming && (
                <div className="absolute inset-4 pointer-events-none">
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-orange-400 rounded-tl-lg" />
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-orange-400 rounded-tr-lg" />
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-orange-400 rounded-bl-lg" />
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-orange-400 rounded-br-lg" />
                </div>
              )}

              {/* ── Detected letter badge + progress ─────────────────── */}
              {isStreaming && isRunning && detectedLetter && (
                <div className="absolute top-4 right-4 flex flex-col items-center gap-2">
                  {/* Letter badge */}
                  <div className={`rounded-2xl px-4 py-3 text-center backdrop-blur-sm shadow-xl transition-all duration-150 ${justAdded === detectedLetter
                    ? 'bg-green-400/95 scale-110'
                    : inCooldown
                      ? 'bg-gray-600/80'
                      : 'bg-green-500/90'
                    }`}>
                    <div className="text-5xl font-black text-white leading-none">{detectedLetter}</div>
                    <div className="text-white/80 text-xs font-medium mt-1">{confidence}% sure</div>
                  </div>

                  {/* Progress bar (fill toward confirm) */}
                  {!inCooldown && (
                    <div className="w-full bg-gray-700/60 rounded-full h-2 overflow-hidden" style={{ width: '80px' }}>
                      <div
                        className="h-full rounded-full transition-all duration-75"
                        style={{
                          width: `${progress}%`,
                          background: progress >= 100 ? '#22c55e' : '#f97316',
                        }}
                      />
                    </div>
                  )}

                  {/* Cooldown bar */}
                  {inCooldown && (
                    <div className="w-full bg-gray-700/60 rounded-full h-2 overflow-hidden" style={{ width: '80px' }}>
                      <div
                        className="h-full rounded-full bg-blue-400 transition-all duration-75"
                        style={{ width: `${cooldownPct}%` }}
                      />
                    </div>
                  )}

                  {/* Label */}
                  <span className={`text-xs font-medium ${inCooldown ? 'text-blue-400' : 'text-orange-300'}`}>
                    {inCooldown ? '⏳ hold on…' : progress >= 100 ? '✓ adding!' : 'hold steady'}
                  </span>
                </div>
              )}

              {/* Just-added flash overlay */}
              {justAdded && (
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="text-9xl font-black text-green-400/30 animate-ping">
                    {justAdded}
                  </div>
                </div>
              )}

              {/* Status bar */}
              {isStreaming && (
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="glass rounded-xl px-4 py-2 flex items-center gap-2">
                    {isRunning && !handVisible && <Loader2 size={14} className="text-orange-400 animate-spin" />}
                    {isRunning && handVisible && !detectedLetter && <AlertTriangle size={14} className="text-yellow-400" />}
                    {detectedLetter && !inCooldown && <CheckCircle size={14} className="text-green-400" />}
                    {inCooldown && <Loader2 size={14} className="text-blue-400 animate-spin" />}
                    <span className={`text-xs font-medium ${!isRunning ? 'text-gray-500'
                      : inCooldown ? 'text-blue-400'
                        : !handVisible ? 'text-orange-400'
                          : !detectedLetter ? 'text-yellow-400'
                            : progress < 100 ? 'text-orange-300'
                              : 'text-green-400'
                      }`}>
                      {!isRunning ? 'Ready — click Start Detection'
                        : inCooldown ? `Next letter ready soon — change or lower hand`
                          : !handVisible ? 'Looking for hand…'
                            : !detectedLetter ? 'Hand detected — show a clear ISL letter'
                              : progress < 100 ? `Hold ${detectedLetter} steady…`
                                : `✓ Added ${detectedLetter}!`}
                    </span>
                    <span className="ml-auto text-xs text-gray-600">#{frameCount}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Controls */}
            <div className="flex flex-wrap gap-3">
              <button
                onClick={isStreaming ? stopCamera : startCamera}
                disabled={mpLoading}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm transition-all duration-200 ${isStreaming
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30'
                  : mpLoading
                    ? 'bg-orange-500/50 text-white cursor-wait'
                    : 'bg-orange-500 text-white hover:bg-orange-400 shadow-lg shadow-orange-500/30'
                  }`}
              >
                {mpLoading
                  ? <><Loader2 size={16} className="animate-spin" /> Loading MediaPipe…</>
                  : isStreaming
                    ? <><CameraOff size={16} /> Stop Camera</>
                    : <><Camera size={16} /> Enable Camera</>}
              </button>

              {isStreaming && (
                <button
                  onClick={isRunning ? stopDetection : startDetection}
                  className={`flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm transition-all duration-200 ${isRunning
                    ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 hover:bg-yellow-500/30'
                    : 'bg-green-600 text-white hover:bg-green-500 shadow-lg shadow-green-500/30'
                    }`}
                >
                  {isRunning
                    ? <><RefreshCw size={16} className="animate-spin" /> Detecting…</>
                    : <><RefreshCw size={16} /> Start Detection</>}
                </button>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="glass rounded-xl p-4 border border-red-500/30 flex items-start gap-3">
                <AlertTriangle size={16} className="text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-red-400 text-sm font-medium">{error}</p>
                  <button className="text-xs text-gray-500 mt-1 hover:text-gray-400" onClick={() => setError('')}>Dismiss</button>
                </div>
              </div>
            )}

            {/* How it works */}
            <div className="glass rounded-2xl p-4 border border-blue-600/20">
              <div className="flex items-center gap-2 text-blue-400 text-sm font-medium mb-2">
                <Info size={14} /> How it works
              </div>
              <p className="text-gray-400 text-xs leading-relaxed">
                MediaPipe tracks 21 hand keypoints at ~30fps. Show an ISL letter — the orange progress bar fills as the gesture is held steady.
                When it completes, the letter is added instantly. A brief blue cooldown then lets you move to the next gesture.
                <strong className="text-orange-400"> No internet or API key required.</strong>
              </p>
            </div>
          </div>

          {/* ── Right panel ─────────────────────────────────────────────── */}
          <div className="space-y-4">

            {/* Word builder */}
            <div className="glass rounded-2xl p-5">
              <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-orange-400 inline-block" />
                Building Word
              </h3>
              <div className="rounded-xl bg-gray-900/60 p-4 min-h-16 flex items-center justify-center mb-3 relative overflow-hidden">
                {currentWord ? (
                  <span className="text-3xl font-black tracking-[0.3em] text-orange-400">{currentWord}</span>
                ) : (
                  <span className="text-gray-600 text-sm">Letters will appear here…</span>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={saveWord}
                  disabled={!currentWord}
                  className="flex-1 bg-green-600 disabled:opacity-30 text-white text-sm font-medium py-2 rounded-xl hover:bg-green-500 transition-colors"
                >Save Word</button>
                <button
                  onClick={() => setCurrentWord((w) => w.slice(0, -1))}
                  disabled={!currentWord}
                  className="glass disabled:opacity-30 text-gray-400 text-sm font-medium px-3 py-2 rounded-xl hover:text-red-400 transition-colors"
                >⌫</button>
                <button
                  onClick={() => setCurrentWord('')}
                  disabled={!currentWord}
                  className="glass disabled:opacity-30 text-gray-400 text-sm font-medium px-3 py-2 rounded-xl hover:text-red-400 transition-colors"
                ><Trash2 size={14} /></button>
              </div>
            </div>

            {/* Word History */}
            <div className="glass rounded-2xl p-5">
              <h3 className="text-white font-bold mb-3">Word History</h3>
              {wordHistory.length === 0 ? (
                <p className="text-gray-600 text-sm">Saved words will appear here</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {wordHistory.map((w, i) => (
                    <div key={i} className="flex items-center justify-between bg-gray-900/50 rounded-xl px-3 py-2">
                      <span className="text-orange-300 font-bold tracking-wider">{w.word}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-gray-600 text-xs">{w.timestamp}</span>
                        <button onClick={() => navigator.clipboard.writeText(w.word)} className="text-gray-600 hover:text-gray-400">
                          <Copy size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Tips */}
            <div className="glass rounded-2xl p-5 border border-green-600/20">
              <h3 className="text-green-400 font-bold mb-3 text-sm">💡 Tips for Best Results</h3>
              <ul className="space-y-1.5 text-gray-400 text-xs">
                <li>• Good lighting on your hand</li>
                <li>• Plain / dark background works best</li>
                <li>• Watch the <span className="text-orange-400">orange bar</span> — hold until it fills</li>
                <li>• After each letter, wait for <span className="text-blue-400">blue cooldown</span></li>
                <li>• Center your hand in the frame</li>
                <li>• Keep fingers clearly separated</li>
              </ul>
            </div>

            {/* Supported letters */}
            <div className="glass rounded-2xl p-5">
              <h3 className="text-white font-bold mb-3 text-sm">Supported Letters</h3>
              <div className="flex flex-wrap gap-1.5">
                {SUPPORTED.map((l) => (
                  <span key={l} className={`text-xs font-bold px-2 py-1 rounded-lg transition-all duration-150 ${detectedLetter === l
                    ? 'bg-green-500 text-white scale-110 shadow-lg shadow-green-500/30'
                    : 'bg-gray-800 text-gray-400'
                    }`}>{l}</span>
                ))}
              </div>
              <p className="text-gray-600 text-xs mt-2">J &amp; Z are motion-based — detected by starting hand position</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
