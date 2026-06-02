import { useState } from 'react';
import { Search, X, ChevronRight, BookOpen, Lightbulb, Zap } from 'lucide-react';
import { ISL_ALPHABET } from '../data';

// Visual hand gesture SVG representations for each letter
function HandGestureIcon({ letter, size = 60 }) {
  const color = ISL_ALPHABET.findIndex(l => l.letter === letter) % 2 === 0 ? '#f97316' : '#16a34a';

  // Simplified hand gesture visual representations using SVG paths
  const gestures = {
    A: ( // Fist with thumb to side
      <g>
        <rect x="18" y="20" width="24" height="22" rx="4" fill={color} opacity="0.8"/>
        <rect x="14" y="28" width="6" height="12" rx="3" fill={color}/>
        <rect x="20" y="16" width="5" height="8" rx="2" fill={color} opacity="0.6"/>
        <rect x="26" y="15" width="5" height="8" rx="2" fill={color} opacity="0.6"/>
        <rect x="32" y="16" width="5" height="8" rx="2" fill={color} opacity="0.6"/>
      </g>
    ),
    B: ( // Four fingers up
      <g>
        <rect x="18" y="30" width="24" height="16" rx="4" fill={color} opacity="0.8"/>
        <rect x="10" y="38" width="6" height="8" rx="3" fill={color}/>
        <rect x="19" y="12" width="5" height="22" rx="2" fill={color}/>
        <rect x="25" y="10" width="5" height="24" rx="2" fill={color}/>
        <rect x="31" y="12" width="5" height="22" rx="2" fill={color}/>
        <rect x="37" y="14" width="5" height="20" rx="2" fill={color}/>
      </g>
    ),
    C: ( // C curve
      <g>
        <path d="M38 16 Q16 16 14 30 Q12 44 38 44" stroke={color} strokeWidth="5" fill="none" strokeLinecap="round"/>
      </g>
    ),
    D: ( // D shape - index up, rest circle
      <g>
        <rect x="28" y="10" width="5" height="24" rx="2" fill={color}/>
        <path d="M18 30 Q18 46 28 44 Q38 42 38 30 Q38 20 28 20" stroke={color} strokeWidth="4" fill="none"/>
        <rect x="16" y="30" width="12" height="3" rx="1" fill={color}/>
      </g>
    ),
    E: ( // Claw/bent fingers
      <g>
        <rect x="18" y="28" width="24" height="16" rx="4" fill={color} opacity="0.7"/>
        <path d="M20 28 Q22 18 26 20 Q28 22 28 28" stroke={color} strokeWidth="3" fill="none"/>
        <path d="M26 28 Q28 16 32 18 Q34 20 34 28" stroke={color} strokeWidth="3" fill="none"/>
        <path d="M32 28 Q34 18 38 20 Q40 22 40 28" stroke={color} strokeWidth="3" fill="none"/>
        <rect x="13" y="30" width="6" height="8" rx="3" fill={color} opacity="0.6"/>
      </g>
    ),
    F: ( // OK-like with 3 fingers up
      <g>
        <circle cx="22" cy="36" r="8" stroke={color} strokeWidth="3" fill="none"/>
        <rect x="31" y="12" width="4" height="18" rx="2" fill={color}/>
        <rect x="37" y="14" width="4" height="16" rx="2" fill={color}/>
        <rect x="43" y="16" width="4" height="14" rx="2" fill={color}/>
      </g>
    ),
    G: ( // G - index and thumb pointing sideways
      <g>
        <rect x="14" y="26" width="22" height="5" rx="2" fill={color}/>
        <rect x="30" y="20" width="8" height="5" rx="2" fill={color}/>
        <rect x="16" y="30" width="24" height="16" rx="4" fill={color} opacity="0.5"/>
      </g>
    ),
    H: ( // Two fingers horizontal
      <g>
        <rect x="12" y="24" width="24" height="4" rx="2" fill={color}/>
        <rect x="12" y="31" width="24" height="4" rx="2" fill={color}/>
        <rect x="30" y="28" width="16" height="16" rx="4" fill={color} opacity="0.5"/>
      </g>
    ),
    I: ( // Pinky up
      <g>
        <rect x="18" y="26" width="22" height="18" rx="4" fill={color} opacity="0.7"/>
        <rect x="36" y="10" width="5" height="20" rx="2" fill={color}/>
      </g>
    ),
    J: ( // Pinky drawing J
      <g>
        <path d="M38 12 L38 36 Q38 46 28 44 Q18 42 20 36" stroke={color} strokeWidth="4" fill="none" strokeLinecap="round" strokeDasharray="2 1"/>
        <rect x="18" y="26" width="20" height="14" rx="4" fill={color} opacity="0.5"/>
      </g>
    ),
    K: ( // V shape with thumb
      <g>
        <rect x="18" y="30" width="20" height="14" rx="4" fill={color} opacity="0.7"/>
        <rect x="22" y="10" width="4" height="24" rx="2" fill={color}/>
        <rect x="28" y="14" width="4" height="20" rx="2" fill={color} style={{ transform: 'rotate(15deg)', transformOrigin: '30px 34px' }}/>
        <rect x="14" y="24" width="8" height="4" rx="2" fill={color}/>
      </g>
    ),
    L: ( // L shape
      <g>
        <rect x="26" y="10" width="5" height="26" rx="2" fill={color}/>
        <rect x="24" y="30" width="20" height="5" rx="2" fill={color}/>
        <rect x="20" y="30" width="18" height="14" rx="4" fill={color} opacity="0.4"/>
      </g>
    ),
    M: ( // Three fingers over thumb
      <g>
        <rect x="18" y="28" width="24" height="16" rx="4" fill={color} opacity="0.7"/>
        <rect x="16" y="30" width="8" height="8" rx="3" fill={color} opacity="0.8"/>
        <rect x="20" y="16" width="5" height="16" rx="2" fill={color} opacity="0.5"/>
        <rect x="26" y="14" width="5" height="18" rx="2" fill={color} opacity="0.5"/>
        <rect x="32" y="16" width="5" height="16" rx="2" fill={color} opacity="0.5"/>
      </g>
    ),
    N: ( // Two fingers over thumb
      <g>
        <rect x="18" y="28" width="24" height="16" rx="4" fill={color} opacity="0.7"/>
        <rect x="16" y="30" width="8" height="8" rx="3" fill={color} opacity="0.8"/>
        <rect x="22" y="16" width="5" height="16" rx="2" fill={color} opacity="0.5"/>
        <rect x="28" y="14" width="5" height="18" rx="2" fill={color} opacity="0.5"/>
      </g>
    ),
    O: ( // O circle
      <g>
        <circle cx="30" cy="30" r="14" stroke={color} strokeWidth="4" fill="none"/>
      </g>
    ),
    P: ( // P - K rotated down
      <g>
        <rect x="18" y="26" width="20" height="16" rx="4" fill={color} opacity="0.5"/>
        <rect x="22" y="26" width="4" height="22" rx="2" fill={color}/>
        <rect x="28" y="28" width="4" height="18" rx="2" fill={color} style={{ transform: 'rotate(15deg)', transformOrigin: '30px 28px' }}/>
        <rect x="14" y="24" width="8" height="4" rx="2" fill={color}/>
      </g>
    ),
    Q: ( // Q - G rotated down
      <g>
        <rect x="16" y="24" width="24" height="14" rx="4" fill={color} opacity="0.5"/>
        <rect x="22" y="26" width="5" height="20" rx="2" fill={color}/>
        <rect x="30" y="24" width="8" height="5" rx="2" fill={color}/>
      </g>
    ),
    R: ( // R - crossed fingers
      <g>
        <rect x="18" y="28" width="22" height="16" rx="4" fill={color} opacity="0.7"/>
        <rect x="23" y="10" width="4" height="24" rx="2" fill={color}/>
        <rect x="29" y="12" width="4" height="22" rx="2" fill={color} style={{ transform: 'rotate(-8deg)', transformOrigin: '31px 12px' }}/>
      </g>
    ),
    S: ( // Tight fist thumb over
      <g>
        <rect x="16" y="22" width="28" height="22" rx="5" fill={color} opacity="0.8"/>
        <rect x="16" y="18" width="24" height="6" rx="3" fill={color} opacity="0.6"/>
      </g>
    ),
    T: ( // T - thumb between index/middle
      <g>
        <rect x="18" y="26" width="24" height="18" rx="4" fill={color} opacity="0.7"/>
        <rect x="26" y="22" width="8" height="6" rx="2" fill={color}/>
      </g>
    ),
    U: ( // Two fingers up together
      <g>
        <rect x="18" y="30" width="22" height="16" rx="4" fill={color} opacity="0.7"/>
        <rect x="24" y="10" width="5" height="24" rx="2" fill={color}/>
        <rect x="30" y="10" width="5" height="24" rx="2" fill={color}/>
      </g>
    ),
    V: ( // V / Peace sign
      <g>
        <rect x="18" y="30" width="22" height="16" rx="4" fill={color} opacity="0.7"/>
        <rect x="22" y="10" width="5" height="24" rx="2" fill={color}/>
        <rect x="32" y="10" width="5" height="24" rx="2" fill={color}/>
      </g>
    ),
    W: ( // Three fingers spread
      <g>
        <rect x="16" y="30" width="26" height="16" rx="4" fill={color} opacity="0.7"/>
        <rect x="18" y="10" width="4" height="24" rx="2" fill={color}/>
        <rect x="26" y="8" width="4" height="26" rx="2" fill={color}/>
        <rect x="34" y="10" width="4" height="24" rx="2" fill={color}/>
      </g>
    ),
    X: ( // Hook finger
      <g>
        <rect x="18" y="28" width="22" height="16" rx="4" fill={color} opacity="0.7"/>
        <path d="M26 28 L26 18 Q26 10 32 12 Q36 14 34 20 L30 26" stroke={color} strokeWidth="4" fill="none" strokeLinecap="round"/>
      </g>
    ),
    Y: ( // Hang loose - thumb and pinky
      <g>
        <rect x="20" y="28" width="20" height="14" rx="4" fill={color} opacity="0.6"/>
        <rect x="10" y="26" width="12" height="5" rx="2" fill={color}/>
        <rect x="38" y="10" width="5" height="20" rx="2" fill={color}/>
      </g>
    ),
    Z: ( // Z drawing motion
      <g>
        <path d="M16 16 L42 16 L16 42 L42 42" stroke={color} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 1"/>
      </g>
    ),
  };

  return (
    <svg width={size} height={size} viewBox="0 0 60 60" fill="none">
      <rect width="60" height="60" rx="12" fill="rgba(255,255,255,0.03)"/>
      {gestures[letter] || <text x="30" y="38" textAnchor="middle" fill={color} fontSize="24" fontWeight="bold">{letter}</text>}
    </svg>
  );
}

export default function SignDictionaryPage({ navigate }) {
  const [search, setSearch] = useState('');
  const [selectedLetter, setSelectedLetter] = useState(null);
  const [filter, setFilter] = useState('All'); // All | Easy | Medium | Hard

  const filtered = ISL_ALPHABET.filter(l =>
    (filter === 'All' || l.difficulty === filter) &&
    (search === '' || l.letter.includes(search.toUpperCase()) || l.description.toLowerCase().includes(search.toLowerCase()))
  );

  const selected = selectedLetter ? ISL_ALPHABET.find(l => l.letter === selectedLetter) : null;

  return (
    <div className="page-transition min-h-screen pt-20 pb-16 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-black text-white mb-2">Sign Dictionary</h1>
          <p className="text-gray-400">Complete Indian Sign Language (ISL) A–Z reference with gesture descriptions</p>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-wrap gap-3 mb-6">
          <div className="relative flex-1 min-w-48">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search letters or descriptions..."
              className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-10 pr-4 py-3 text-white text-sm focus:outline-none focus:border-orange-500 transition-colors"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white">
                <X size={14} />
              </button>
            )}
          </div>
          <div className="flex gap-2">
            {['All', 'Easy', 'Medium', 'Hard'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  filter === f
                    ? 'bg-orange-500 text-white'
                    : 'glass text-gray-400 hover:text-white hover:border-gray-600'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Grid */}
          <div className="lg:col-span-2">
            <p className="text-gray-600 text-xs mb-3">{filtered.length} letters shown</p>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {filtered.map(l => (
                <button
                  key={l.letter}
                  onClick={() => setSelectedLetter(l.letter)}
                  className={`group glass rounded-2xl p-4 flex flex-col items-center gap-2 transition-all duration-200 hover:scale-105 ${
                    selectedLetter === l.letter
                      ? 'border-orange-500/50 bg-orange-500/10'
                      : 'hover:border-white/20'
                  }`}
                >
                  <HandGestureIcon letter={l.letter} size={56} />
                  <div className="text-2xl font-black" style={{ color: l.color }}>{l.letter}</div>
                  <div className={`text-xs px-2 py-0.5 rounded-full ${
                    l.difficulty === 'Easy' ? 'text-green-400 bg-green-600/10' :
                    l.difficulty === 'Medium' ? 'text-orange-400 bg-orange-500/10' :
                    'text-red-400 bg-red-500/10'
                  }`}>
                    {l.difficulty}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Detail Panel */}
          <div>
            {selected ? (
              <div className="glass rounded-3xl p-6 sticky top-24 transition-all duration-300">
                <div className="flex items-center justify-between mb-6">
                  <div className="text-7xl font-black" style={{ color: selected.color }}>{selected.letter}</div>
                  <div className="text-right">
                    <div className={`text-xs px-3 py-1 rounded-full font-medium mb-2 ${
                      selected.difficulty === 'Easy' ? 'bg-green-600/20 text-green-400' :
                      selected.difficulty === 'Medium' ? 'bg-orange-500/20 text-orange-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>{selected.difficulty}</div>
                    <button onClick={() => setSelectedLetter(null)} className="text-gray-600 hover:text-gray-400">
                      <X size={18} />
                    </button>
                  </div>
                </div>

                <HandGestureIcon letter={selected.letter} size={80} />

                <div className="mt-5 mb-4">
                  <h3 className="text-white font-bold mb-2 flex items-center gap-2">
                    <BookOpen size={14} className="text-orange-400" /> Description
                  </h3>
                  <p className="text-gray-400 text-sm leading-relaxed">{selected.description}</p>
                </div>

                <div className="mb-5">
                  <h3 className="text-white font-bold mb-2 flex items-center gap-2">
                    <Lightbulb size={14} className="text-orange-400" /> Tips
                  </h3>
                  <ul className="space-y-1.5">
                    {selected.tips.map((t, i) => (
                      <li key={i} className="text-gray-400 text-sm flex items-start gap-2">
                        <ChevronRight size={12} className="text-orange-400 mt-0.5 shrink-0" /> {t}
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => navigate('learning')}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-orange-500 to-green-600 text-white font-bold py-3 rounded-xl text-sm hover:opacity-90 transition-opacity"
                >
                  <Zap size={14} /> Practice "{selected.letter}" Now
                </button>
              </div>
            ) : (
              <div className="glass rounded-3xl p-8 text-center">
                <BookOpen size={40} className="mx-auto mb-4 text-gray-600" />
                <h3 className="text-gray-400 font-medium mb-2">Select a Letter</h3>
                <p className="text-gray-600 text-sm">Click any letter card to see its ISL description and hand gesture tips</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
