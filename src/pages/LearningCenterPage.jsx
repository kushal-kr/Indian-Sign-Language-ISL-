import { useRef, useEffect, useState, useCallback } from 'react';
import { Camera, CameraOff, CheckCircle, XCircle, Loader2, Trophy, RotateCcw, ChevronRight, ChevronLeft, Target, Star, BookOpen, Eye } from 'lucide-react';
import { ISL_ALPHABET, storage } from '../data';
import { classifyISL } from '../gesture_engine';
import { ISL_GESTURE_VISUALS } from '../islGestureData';

// MediaPipe loader (shared singleton)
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
      if (document.querySelector(`script[src="${src}"]`)) { loaded++; if (loaded === scripts.length) resolve(); return; }
      const s = document.createElement('script');
      s.src = src; s.crossOrigin = 'anonymous';
      s.onload = () => { loaded++; if (loaded === scripts.length) resolve(); };
      s.onerror = reject;
      document.head.appendChild(s);
    });
  });
  return mpHandsPromise;
}

const HAND_CONNECTIONS = [
  [0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],
  [5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],
  [13,17],[17,18],[18,19],[19,20],[0,17],
];
const CONFIRM_FRAMES = 3;

export default function LearningCenterPage({ onDetection }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const handsRef = useRef(null);
  const animRef = useRef(null);
  const accumRef = useRef({ letter: null, count: 0 });

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isStreaming, setIsStreaming] = useState(false);
  const [mpLoading, setMpLoading] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [detectedLetter, setDetectedLetter] = useState(null);
  const [confidence, setConfidence] = useState(0);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [score, setScore] = useState(() => storage.get('learning_score') || { correct: 0, total: 0 });
  const [completedLetters, setCompletedLetters] = useState(() => new Set(storage.get('learning_completed') || []));
  const [streak, setStreak] = useState(() => storage.get('learning_streak') || 0);
  const [error, setError] = useState('');
  const [handVisible, setHandVisible] = useState(false);
  const [viewMode, setViewMode] = useState('learn'); // 'learn' or 'practice'

  const currentLetter = ISL_ALPHABET[currentIndex];
  const gestureVisual = ISL_GESTURE_VISUALS[currentLetter.letter];

  const startCamera = async () => {
    try {
      setError(''); setMpLoading(true);
      await loadMediaPipe();
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: 'user' } });
      streamRef.current = stream;
      const video = videoRef.current;
      video.srcObject = stream;
      await new Promise((r) => { video.onloadedmetadata = r; });
      try { await video.play(); } catch (e) { if (e.name !== 'AbortError') throw e; }
      const hands = new window.Hands({ locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}` });
      hands.setOptions({ maxNumHands: 1, modelComplexity: 0, minDetectionConfidence: 0.5, minTrackingConfidence: 0.4 });
      hands.onResults((results) => { drawSkeleton(results); processResults(results); });
      handsRef.current = hands;
      setMpLoading(false); setIsStreaming(true);
    } catch (err) { setMpLoading(false); setError(`Camera error: ${err.message}`); }
  };

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(animRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    handsRef.current = null;
    setIsStreaming(false); setIsRunning(false); setHandVisible(false);
    setDetectedLetter(null); setProgress(0); setResult(null);
  }, []);

  const busyRef = useRef(false);
  const detect = useCallback(async () => {
    if (!busyRef.current && videoRef.current?.readyState >= 2 && handsRef.current) {
      busyRef.current = true;
      try { await handsRef.current.send({ image: videoRef.current }); } catch(e) {}
      busyRef.current = false;
    }
    animRef.current = requestAnimationFrame(detect);
  }, []);

  const startDetection = useCallback(() => {
    accumRef.current = { letter: null, count: 0 };
    setIsRunning(true); setProgress(0); setResult(null);
    animRef.current = requestAnimationFrame(detect);
  }, [detect]);

  const stopDetection = useCallback(() => {
    cancelAnimationFrame(animRef.current);
    setIsRunning(false); setProgress(0); setDetectedLetter(null);
  }, []);

  const drawSkeleton = useCallback((results) => {
    const canvas = canvasRef.current; const video = videoRef.current;
    if (!canvas || !video) return;
    canvas.width = video.videoWidth || 640; canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!results.multiHandLandmarks?.length) return;
    const lm = results.multiHandLandmarks[0];
    ctx.strokeStyle = 'rgba(251,146,60,0.85)'; ctx.lineWidth = 2.5;
    HAND_CONNECTIONS.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(lm[a].x * canvas.width, lm[a].y * canvas.height); ctx.lineTo(lm[b].x * canvas.width, lm[b].y * canvas.height); ctx.stroke(); });
    lm.forEach((pt) => { ctx.beginPath(); ctx.arc(pt.x * canvas.width, pt.y * canvas.height, 4, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill(); });
  }, []);

  const processResults = useCallback((results) => {
    if (!results.multiHandLandmarks?.length) {
      setHandVisible(false); setDetectedLetter(null); setProgress(0);
      accumRef.current = { letter: null, count: 0 }; return;
    }
    setHandVisible(true);
    const lm = results.multiHandLandmarks[0];
    const res = classifyISL(lm);
    if (!res) { accumRef.current = { letter: null, count: 0 }; setDetectedLetter(null); setProgress(0); return; }
    setDetectedLetter(res.letter); setConfidence(res.confidence);
    const acc = accumRef.current;
    if (acc.letter === res.letter) { acc.count = Math.min(acc.count + 1, CONFIRM_FRAMES); }
    else { acc.letter = res.letter; acc.count = 1; }
    setProgress(Math.round((acc.count / CONFIRM_FRAMES) * 100));

    if (acc.count >= CONFIRM_FRAMES) {
      const correct = res.letter === currentLetter.letter;
      setResult({ correct, letter: res.letter, confidence: res.confidence, expected: currentLetter.letter });
      const newScore = { correct: score.correct + (correct ? 1 : 0), total: score.total + 1 };
      setScore(newScore); storage.set('learning_score', newScore);
      if (correct) {
        const ns = correct ? streak + 1 : 0; setStreak(ns); storage.set('learning_streak', ns);
        const nc = new Set([...completedLetters, currentLetter.letter]); setCompletedLetters(nc); storage.set('learning_completed', [...nc]);
        onDetection?.(res.letter, res.confidence);
      }
      acc.count = 0; acc.letter = null;
      // Auto-clear result after 3s
      setTimeout(() => setResult(null), 3000);
    }
  }, [currentLetter, score, streak, completedLetters, onDetection]);

  const nextLetter = () => { setCurrentIndex(i => (i + 1) % 26); setResult(null); };
  const prevLetter = () => { setCurrentIndex(i => (i - 1 + 26) % 26); setResult(null); };
  const resetProgress = () => {
    setScore({ correct: 0, total: 0 }); setStreak(0); setCompletedLetters(new Set());
    storage.set('learning_score', { correct: 0, total: 0 }); storage.set('learning_streak', 0); storage.set('learning_completed', []);
  };

  useEffect(() => () => stopCamera(), [stopCamera]);

  const accuracy = score.total > 0 ? Math.round((score.correct / score.total) * 100) : 0;
  const progressPct = (completedLetters.size / 26) * 100;

  return (
    <div className="page-transition min-h-screen pt-20 pb-16 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-4xl font-black text-white mb-1">Learning Center</h1>
            <p className="text-gray-400">Master ISL alphabets — learn the gesture, then practice with your camera</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="glass rounded-xl px-4 py-2 text-center"><div className="text-2xl font-black text-orange-400">{streak}</div><div className="text-xs text-gray-500">Streak 🔥</div></div>
            <div className="glass rounded-xl px-4 py-2 text-center"><div className="text-2xl font-black text-green-400">{accuracy}%</div><div className="text-xs text-gray-500">Accuracy</div></div>
            <div className="glass rounded-xl px-4 py-2 text-center"><div className="text-2xl font-black text-white">{completedLetters.size}/26</div><div className="text-xs text-gray-500">Mastered</div></div>
          </div>
        </div>

        {/* Progress Bar + Letter Pills */}
        <div className="glass rounded-2xl p-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Overall Progress</span>
            <span className="text-orange-400 font-bold text-sm">{Math.round(progressPct)}%</span>
          </div>
          <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${progressPct}%`, background: 'linear-gradient(90deg, #f97316, #16a34a)' }} />
          </div>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {ISL_ALPHABET.map((l, i) => (
              <button key={l.letter} onClick={() => { setCurrentIndex(i); setResult(null); }}
                className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${completedLetters.has(l.letter) ? 'bg-green-600 text-white' : currentIndex === i ? 'bg-orange-500 text-white' : 'bg-gray-800 text-gray-500 hover:bg-gray-700'}`}>
                {l.letter}
              </button>
            ))}
          </div>
        </div>

        {/* Mode Toggle */}
        <div className="flex gap-2 mb-6">
          <button onClick={() => setViewMode('learn')} className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all ${viewMode === 'learn' ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30' : 'glass text-gray-400 hover:text-white'}`}>
            <BookOpen size={16} /> Learn Signs
          </button>
          <button onClick={() => setViewMode('practice')} className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all ${viewMode === 'practice' ? 'bg-green-600 text-white shadow-lg shadow-green-500/30' : 'glass text-gray-400 hover:text-white'}`}>
            <Eye size={16} /> Practice with Camera
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Letter Card + Gesture Image */}
          <div className="space-y-4">
            <div className="glass rounded-3xl p-6 text-center relative overflow-hidden">
              <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(circle at center, ${currentIndex % 2 === 0 ? 'rgba(249,115,22,0.08)' : 'rgba(22,163,74,0.08)'}, transparent 70%)` }} />
              <div className="flex items-center justify-between mb-4">
                <button onClick={prevLetter} className="glass rounded-xl p-2 hover:border-orange-500/30 text-gray-400 hover:text-orange-400 transition-colors"><ChevronLeft size={20} /></button>
                <span className="text-gray-500 text-sm">{currentIndex + 1} / 26</span>
                <button onClick={nextLetter} className="glass rounded-xl p-2 hover:border-orange-500/30 text-gray-400 hover:text-orange-400 transition-colors"><ChevronRight size={20} /></button>
              </div>
              <div className="text-8xl font-black mb-2" style={{ color: currentIndex % 2 === 0 ? '#f97316' : '#16a34a' }}>{currentLetter.letter}</div>
              <div className={`inline-block px-3 py-1 rounded-full text-xs font-medium mb-2 ${currentLetter.difficulty === 'Easy' ? 'bg-green-600/20 text-green-400' : currentLetter.difficulty === 'Medium' ? 'bg-orange-500/20 text-orange-400' : 'bg-red-500/20 text-red-400'}`}>{currentLetter.difficulty}</div>
              {completedLetters.has(currentLetter.letter) && (
                <div className="absolute top-4 right-4 bg-green-600/20 border border-green-600/30 rounded-xl px-2 py-1 flex items-center gap-1">
                  <Star size={12} className="text-green-400 fill-green-400" /><span className="text-green-400 text-xs font-bold">Mastered</span>
                </div>
              )}
            </div>

            {/* Gesture Reference Image */}
            <div className="glass rounded-2xl p-5">
              <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                <span className="text-2xl">{gestureVisual.emoji}</span> How to Sign "{currentLetter.letter}"
              </h3>
              {gestureVisual.img ? (
                <div className="rounded-xl overflow-hidden bg-white/5 mb-4 flex items-center justify-center" style={{ minHeight: '200px' }}>
                  <img src={gestureVisual.img} alt={`ISL Sign for ${currentLetter.letter}`} className="max-h-64 object-contain rounded-xl" style={{ background: 'white' }} />
                </div>
              ) : (
                <div className="rounded-xl bg-gradient-to-br from-orange-500/10 to-green-500/10 border border-orange-500/20 p-6 mb-4 flex flex-col items-center justify-center text-center" style={{ minHeight: '200px' }}>
                  <div className="text-6xl mb-3">{gestureVisual.emoji}</div>
                  <div className="text-orange-400 font-bold text-lg mb-1">{gestureVisual.short}</div>
                  <div className="text-gray-400 text-sm">{currentLetter.description}</div>
                </div>
              )}
              <p className="text-gray-400 text-sm leading-relaxed mb-3">{currentLetter.description}</p>
              <h4 className="text-orange-400 font-semibold text-sm mb-2">Tips:</h4>
              <ul className="space-y-1">
                {currentLetter.tips.map((tip, i) => (
                  <li key={i} className="text-gray-400 text-xs flex items-start gap-2"><span className="text-orange-400 mt-0.5">•</span> {tip}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right: Camera Practice */}
          <div className="space-y-4">
            {viewMode === 'learn' ? (
              /* Learn mode: show all 26 gesture cards in a grid */
              <div className="glass rounded-3xl p-5">
                <h3 className="text-white font-bold mb-4">ISL Alphabet Reference</h3>
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-[500px] overflow-y-auto pr-1">
                  {ISL_ALPHABET.map((l, i) => {
                    const vis = ISL_GESTURE_VISUALS[l.letter];
                    return (
                      <button key={l.letter} onClick={() => { setCurrentIndex(i); setResult(null); }}
                        className={`rounded-xl p-2 text-center transition-all hover:scale-105 ${currentIndex === i ? 'ring-2 ring-orange-500 bg-orange-500/10' : 'glass hover:bg-white/5'}`}>
                        {vis.img ? (
                          <img src={vis.img} alt={l.letter} className="w-full h-14 object-contain rounded-lg mb-1" style={{ background: 'white' }} />
                        ) : (
                          <div className="w-full h-14 flex items-center justify-center text-3xl">{vis.emoji}</div>
                        )}
                        <div className="text-white font-bold text-sm">{l.letter}</div>
                        <div className="text-gray-500 text-[10px] truncate">{vis.short}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Practice mode: camera feed */
              <>
                <div className="glass rounded-3xl overflow-hidden relative" style={{ aspectRatio: '4/3' }}>
                  <video ref={videoRef} className="w-full h-full object-cover" muted playsInline autoPlay style={{ transform: 'scaleX(-1)', display: isStreaming ? 'block' : 'none' }} />
                  {isStreaming && <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" style={{ transform: 'scaleX(-1)' }} />}

                  {!isStreaming && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                      <div className="w-20 h-20 rounded-full bg-gray-800/80 flex items-center justify-center"><Target size={36} className="text-gray-600" /></div>
                      <p className="text-gray-500 text-sm text-center max-w-xs">Enable camera to practice signing <span className="text-orange-400 font-bold">"{currentLetter.letter}"</span></p>
                    </div>
                  )}

                  {isStreaming && (
                    <>
                      <div className="absolute inset-4 pointer-events-none">
                        <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-orange-400 rounded-tl-lg" />
                        <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-orange-400 rounded-tr-lg" />
                        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-orange-400 rounded-bl-lg" />
                        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-orange-400 rounded-br-lg" />
                      </div>
                      <div className="absolute top-4 left-4 glass rounded-xl px-3 py-2 text-center">
                        <div className="text-xs text-gray-400 mb-0.5">Show this sign:</div>
                        <div className="text-3xl font-black text-orange-400 leading-none">{currentLetter.letter}</div>
                      </div>
                      {isRunning && detectedLetter && (
                        <div className="absolute top-4 right-4 flex flex-col items-center gap-2">
                          <div className={`rounded-2xl px-4 py-3 text-center backdrop-blur-sm shadow-xl ${detectedLetter === currentLetter.letter ? 'bg-green-500/90' : 'bg-orange-500/90'}`}>
                            <div className="text-4xl font-black text-white leading-none">{detectedLetter}</div>
                            <div className="text-white/80 text-xs mt-1">{confidence}%</div>
                          </div>
                          <div className="w-20 bg-gray-700/60 rounded-full h-2 overflow-hidden">
                            <div className="h-full rounded-full transition-all duration-75" style={{ width: `${progress}%`, background: progress >= 100 ? '#22c55e' : '#f97316' }} />
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {result && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className={`rounded-3xl px-8 py-6 text-center backdrop-blur-sm ${result.correct ? 'bg-green-500/90' : 'bg-red-500/80'}`}>
                        {result.correct ? (
                          <><CheckCircle size={40} className="mx-auto mb-2 text-white" /><div className="text-white font-black text-xl">Correct! 🎉</div><div className="text-white/80 text-sm">{result.confidence}% confidence</div></>
                        ) : (
                          <><XCircle size={40} className="mx-auto mb-2 text-white" /><div className="text-white font-black text-xl">{result.letter ? `Got "${result.letter}"` : 'Not recognized'}</div><div className="text-white/80 text-sm">Expected: {currentLetter.letter}</div></>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Camera Controls */}
                <div className="flex flex-wrap gap-3">
                  <button onClick={isStreaming ? stopCamera : startCamera} disabled={mpLoading}
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl font-semibold text-sm transition-all ${isStreaming ? 'bg-red-500/20 text-red-400 border border-red-500/30' : mpLoading ? 'bg-orange-500/50 text-white cursor-wait' : 'bg-orange-500 text-white shadow-lg shadow-orange-500/30 hover:bg-orange-400'}`}>
                    {mpLoading ? <><Loader2 size={16} className="animate-spin" /> Loading…</> : isStreaming ? <><CameraOff size={16} /> Stop</> : <><Camera size={16} /> Enable Camera</>}
                  </button>
                  {isStreaming && (
                    <button onClick={isRunning ? stopDetection : startDetection}
                      className={`flex items-center gap-2 px-4 py-3 rounded-xl font-semibold text-sm transition-all ${isRunning ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' : 'bg-green-600 text-white hover:bg-green-500 shadow-lg shadow-green-500/20'}`}>
                      {isRunning ? <><Loader2 size={16} className="animate-spin" /> Detecting…</> : <><CheckCircle size={16} /> Check Sign</>}
                    </button>
                  )}
                  <button onClick={resetProgress} className="flex items-center gap-2 px-4 py-3 rounded-xl font-semibold text-sm glass text-gray-400 hover:text-red-400 border border-white/5 hover:border-red-500/30">
                    <RotateCcw size={16} /> Reset
                  </button>
                </div>
              </>
            )}

            {error && <div className="glass rounded-xl p-3 border border-red-500/30"><p className="text-red-400 text-sm">{error}</p></div>}

            {/* Session Score */}
            <div className="glass rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4"><Trophy size={18} className="text-orange-400" /><h3 className="text-white font-bold">Session Score</h3></div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div><div className="text-2xl font-black text-green-400">{score.correct}</div><div className="text-xs text-gray-500">Correct</div></div>
                <div><div className="text-2xl font-black text-white">{score.total}</div><div className="text-xs text-gray-500">Attempts</div></div>
                <div><div className="text-2xl font-black text-orange-400">{accuracy}%</div><div className="text-xs text-gray-500">Accuracy</div></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
