/**
 * ISL Gesture Engine v3 — Optimised for speed + accuracy.
 * Uses simple, reliable geometric checks (distances + y-positions).
 * Scoring-based: every letter gets a score, highest wins.
 *
 * Landmark indices (MediaPipe Hands):
 *  0 = WRIST
 *  1-4  = THUMB  (1=CMC, 2=MCP, 3=IP, 4=TIP)
 *  5-8  = INDEX  (5=MCP, 6=PIP, 7=DIP, 8=TIP)
 *  9-12 = MIDDLE (9=MCP, 10=PIP, 11=DIP, 12=TIP)
 * 13-16 = RING   (13=MCP, 14=PIP, 15=DIP, 16=TIP)
 * 17-20 = PINKY  (17=MCP, 18=PIP, 19=DIP, 20=TIP)
 */

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const hs = (lm) => dist(lm[0], lm[9]) || 0.001; // hand size
const nd = (lm, a, b) => dist(lm[a], lm[b]) / hs(lm); // normalised dist

// Finger extended: tip is significantly above PIP (in y-coords, lower y = higher)
const ext = (lm, tip, pip, mcp) => lm[tip].y < lm[pip].y && lm[tip].y < lm[mcp].y - 0.02;

// Finger curled: tip is below PIP
const curl = (lm, tip, pip) => lm[tip].y > lm[pip].y;

// Finger partially bent (hooked): tip between MCP and PIP level
const hooked = (lm, tip, pip, mcp) => {
  return lm[tip].y >= lm[pip].y - 0.02 && lm[tip].y < lm[mcp].y;
};

// Finger pointing horizontally (small y diff between tip and mcp)
const horiz = (lm, tip, mcp) => Math.abs(lm[tip].y - lm[mcp].y) < 0.07;

// Finger pointing downward
const down = (lm, tip, mcp) => lm[tip].y > lm[mcp].y + 0.04;

export function classifyISL(landmarks) {
  const lm = landmarks;

  // --- Finger states ---
  const iE = ext(lm, 8, 6, 5);   // index extended
  const mE = ext(lm, 12, 10, 9); // middle extended
  const rE = ext(lm, 16, 14, 13);// ring extended
  const pE = ext(lm, 20, 18, 17);// pinky extended

  const iC = curl(lm, 8, 6);     // index curled
  const mC = curl(lm, 12, 10);   // middle curled
  const rC = curl(lm, 16, 14);   // ring curled
  const pC = curl(lm, 20, 18);   // pinky curled

  const iH = hooked(lm, 8, 6, 5);
  const allCurled = iC && mC && rC && pC;
  const allExt = iE && mE && rE && pE;
  const extCount = [iE, mE, rE, pE].filter(Boolean).length;

  // --- Distances ---
  const iThumb = nd(lm, 8, 4);   // index tip to thumb tip
  const mThumb = nd(lm, 12, 4);  // middle tip to thumb tip
  const imSpread = nd(lm, 8, 12);// index-middle tip spread

  // --- Thumb states ---
  const tUp = lm[4].y < lm[3].y - 0.01;
  const tOut = nd(lm, 4, 5) > 0.5; // thumb far from index MCP = extended out
  const thumbX = lm[4].x;
  const palmMinX = Math.min(lm[5].x, lm[17].x);
  const palmMaxX = Math.max(lm[5].x, lm[17].x);
  const tFront = thumbX > palmMinX && thumbX < palmMaxX && lm[4].y < lm[8].y;
  const tBetween = Math.abs(thumbX - (lm[8].x + lm[12].x) / 2) < 0.04 &&
                   lm[4].y < Math.max(lm[6].y, lm[10].y) &&
                   lm[4].y > Math.min(lm[8].y, lm[12].y) - 0.04;

  // --- Orientation ---
  const iHoriz = horiz(lm, 8, 5);
  const mHoriz = horiz(lm, 12, 9);
  const iDown = down(lm, 8, 5);
  const mDown = down(lm, 12, 9);

  // --- Fingers over thumb count ---
  let fOverThumb = 0;
  [8, 12, 16].forEach(tip => {
    if (Math.abs(lm[tip].y - lm[4].y) < 0.06 && Math.abs(lm[tip].x - lm[4].x) < 0.08) {
      fOverThumb++;
    }
  });

  const s = {}; // scores

  // ═══════════════════════════════════════════════════════════════════════
  // FIST VARIANTS — all fingers curled, differentiated by thumb position
  // ═══════════════════════════════════════════════════════════════════════

  if (allCurled) {
    // T: thumb BETWEEN index and middle
    if (tBetween) s.T = 80;
    // S: thumb ACROSS FRONT of fingers
    else if (tFront) s.S = 80;
    // M: 3 fingers over thumb
    else if (fOverThumb >= 3) s.M = 78;
    // N: 2 fingers over thumb
    else if (fOverThumb === 2) s.N = 78;
    // E: thumb UNDER/BELOW finger tips
    else if (lm[4].y > lm[8].y && lm[4].y > lm[12].y) s.E = 75;
    // A: thumb on SIDE (default fist)
    else s.A = 82;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // FOUR FINGERS UP
  // ═══════════════════════════════════════════════════════════════════════

  // B: all 4 up, thumb folded
  if (allExt && !tOut) s.B = 88;

  // ═══════════════════════════════════════════════════════════════════════
  // THREE FINGERS UP
  // ═══════════════════════════════════════════════════════════════════════

  // W: index + middle + ring up, pinky curled
  if (iE && mE && rE && !pE) s.W = 84;

  // F: index+thumb circle, middle+ring+pinky up
  if (!iE && iThumb < 0.22 && mE && rE && pE) s.F = 82;

  // ═══════════════════════════════════════════════════════════════════════
  // TWO FINGERS UP (index + middle)
  // ═══════════════════════════════════════════════════════════════════════

  if (iE && mE && !rE && !pE) {
    if (iHoriz && mHoriz) {
      // H: both pointing SIDEWAYS
      s.H = 80;
    } else if (!iHoriz && !mHoriz) {
      // Both pointing UP — differentiate by spread
      if (imSpread <= 0.06) {
        s.R = 76; // CROSSED (very close tips)
      } else if (imSpread <= 0.14) {
        s.U = 82; // TOGETHER
        // K: thumb touches middle finger
        if (mThumb < 0.30) s.K = 78;
      } else {
        s.V = 86; // SPREAD apart
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════════════
  // INDEX ONLY
  // ═══════════════════════════════════════════════════════════════════════

  if (iE && !mE && !rE && !pE) {
    if (iDown) {
      // Q: index pointing DOWN, thumb out (G rotated down)
      if (tOut) s.Q = 74;
    } else if (iHoriz) {
      // G: index pointing SIDEWAYS
      s.G = 80;
    } else {
      // Index pointing UP
      if (tOut) {
        s.L = 86; // L shape (index up + thumb out)
      } else if (mThumb < 0.28) {
        s.D = 82; // circle below (others + thumb form O)
      } else {
        s.Z = 68; // start position for Z (index up, no thumb)
      }
    }
  }

  // X: index HOOKED (partially bent), others curled
  if (iH && mC && rC && pC && !iE) {
    if (lm[8].y < lm[5].y) {
      s.X = 72;
    }
  }

  // ═══════════════════════════════════════════════════════════════════════
  // PINKY VARIANTS
  // ═══════════════════════════════════════════════════════════════════════

  if (!iE && !mE && !rE && pE) {
    if (tOut) {
      s.Y = 86; // thumb + pinky out
    } else {
      s.I = 88; // pinky only
      // J: pinky curving down (motion start)
      if (lm[20].y > lm[18].y) s.J = 72;
    }
  }

  // ═══════════════════════════════════════════════════════════════════════
  // CURVED SHAPES (no fingers extended)
  // ═══════════════════════════════════════════════════════════════════════

  if (!iE && !mE && !rE && !pE && !allCurled) {
    // O: fingertips touch thumb (circle)
    if (iThumb < 0.25 && mThumb < 0.32) {
      s.O = 77;
    }
    // C: moderate curve, gap between fingers and thumb
    else if (iThumb > 0.25 && iThumb < 0.85 && lm[8].y < lm[5].y + 0.04) {
      s.C = 74;
    }
  }

  // ═══════════════════════════════════════════════════════════════════════
  // DOWNWARD POINTING (orientation variants)
  // ═══════════════════════════════════════════════════════════════════════

  // P: K hand pointing DOWN (index + middle both down)
  if (iDown && mDown && !rE && !pE && !allCurled) {
    s.P = 76;
    // Remove conflicting upward scores
    delete s.K; delete s.V; delete s.U; delete s.H; delete s.R;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // Pick winner
  // ═══════════════════════════════════════════════════════════════════════

  let best = null, bestScore = 0;
  for (const [letter, score] of Object.entries(s)) {
    if (score > bestScore) { bestScore = score; best = letter; }
  }
  return best ? { letter: best, confidence: bestScore } : null;
}
