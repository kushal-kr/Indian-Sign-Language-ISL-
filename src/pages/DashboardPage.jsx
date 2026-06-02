import { useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { Trophy, TrendingUp, Flame, Target, Clock, Calendar, Award, RotateCcw } from 'lucide-react';
import { storage, DEFAULT_SESSION_HISTORY, DEFAULT_LETTER_ACCURACY, ISL_ALPHABET } from '../data';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const val = payload[0].value;
    return (
      <div className="glass rounded-xl px-3 py-2 text-sm border border-white/10">
        <p className="text-white font-bold">ISL '{label}'</p>
        <p style={{ color: val >= 80 ? '#4ade80' : val >= 60 ? '#fb923c' : '#f87171' }}>
          {val}% accuracy
        </p>
      </div>
    );
  }
  return null;
};

export default function DashboardPage({ navigate }) {
  const [sessionHistory] = useState(() =>
    storage.get('isl_session_history') || DEFAULT_SESSION_HISTORY
  );
  const [letterAccuracy] = useState(() => {
    const stored = storage.get('isl_letter_accuracy') || {};
    // Merge with defaults
    const merged = { ...DEFAULT_LETTER_ACCURACY };
    Object.entries(stored).forEach(([k, v]) => { merged[k] = Math.round(v); });
    return merged;
  });
  const [streak] = useState(() => storage.get('learning_streak') || 7);
  const [totalDetections] = useState(() => storage.get('isl_total_detections') || 312);

  // Learning scores from learning center
  const learningScores = storage.get('learning_letter_scores') || {};

  // Build chart data
  const chartData = ISL_ALPHABET.map(l => {
    const ls = learningScores[l.letter];
    const pct = ls && ls.total > 0 ? Math.round((ls.correct / ls.total) * 100) : letterAccuracy[l.letter] || 0;
    return { letter: l.letter, accuracy: pct };
  });

  const avgAccuracy = Math.round(chartData.reduce((sum, d) => sum + d.accuracy, 0) / 26);
  const bestLetter = chartData.reduce((best, d) => d.accuracy > best.accuracy ? d : best, chartData[0]);
  const worstLetter = chartData.reduce((worst, d) => d.accuracy < worst.accuracy ? d : worst, chartData[0]);

  const getBarColor = (val) => {
    if (val >= 80) return '#16a34a';
    if (val >= 60) return '#f97316';
    return '#ef4444';
  };

  return (
    <div className="page-transition min-h-screen pt-20 pb-16 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-4xl font-black text-white mb-1">Your Dashboard</h1>
            <p className="text-gray-400">Track your ISL learning progress and session history</p>
          </div>
          <button
            onClick={() => navigate('learning')}
            className="flex items-center gap-2 bg-orange-500 text-white font-bold px-5 py-3 rounded-xl text-sm hover:bg-orange-400 shadow-lg shadow-orange-500/20 transition-all"
          >
            <Target size={16} /> Continue Learning
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            {
              icon: <Flame size={20} />,
              label: 'Current Streak',
              value: `${streak} days`,
              sub: 'Keep it up! 🔥',
              color: 'from-orange-500 to-red-500',
              bg: 'bg-orange-500/10',
              border: 'border-orange-500/20',
              text: 'text-orange-400'
            },
            {
              icon: <TrendingUp size={20} />,
              label: 'Avg Accuracy',
              value: `${avgAccuracy}%`,
              sub: avgAccuracy >= 80 ? 'Excellent!' : avgAccuracy >= 60 ? 'Good progress' : 'Keep practicing',
              color: 'from-green-600 to-teal-500',
              bg: 'bg-green-600/10',
              border: 'border-green-600/20',
              text: 'text-green-400'
            },
            {
              icon: <Trophy size={20} />,
              label: 'Signs Detected',
              value: totalDetections.toLocaleString(),
              sub: 'Total recognitions',
              color: 'from-purple-500 to-pink-500',
              bg: 'bg-purple-500/10',
              border: 'border-purple-500/20',
              text: 'text-purple-400'
            },
            {
              icon: <Award size={20} />,
              label: 'Sessions',
              value: sessionHistory.length,
              sub: 'Practice sessions',
              color: 'from-blue-500 to-cyan-500',
              bg: 'bg-blue-500/10',
              border: 'border-blue-500/20',
              text: 'text-blue-400'
            },
          ].map((s, i) => (
            <div key={i} className={`glass rounded-2xl p-5 border ${s.border}`}>
              <div className={`inline-flex p-2 rounded-xl ${s.bg} ${s.text} mb-3`}>
                {s.icon}
              </div>
              <div className={`text-2xl font-black ${s.text} mb-0.5`}>{s.value}</div>
              <div className="text-white text-sm font-medium">{s.label}</div>
              <div className="text-gray-600 text-xs mt-1">{s.sub}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Accuracy Bar Chart */}
          <div className="lg:col-span-2 space-y-4">
            <div className="glass rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-white font-bold text-lg">Accuracy Per Letter (A–Z)</h2>
                  <p className="text-gray-500 text-sm">ISL alphabet recognition accuracy</p>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-green-600 inline-block"/>≥80%</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-orange-500 inline-block"/>60–79%</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-red-500 inline-block"/>&lt;60%</span>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="letter" tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false}/>
                  <YAxis domain={[0, 100]} tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false}/>
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(249,115,22,0.05)' }}/>
                  <Bar dataKey="accuracy" radius={[4, 4, 0, 0]}>
                    {chartData.map((d, i) => (
                      <Cell key={i} fill={getBarColor(d.accuracy)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Best & Worst */}
            <div className="grid grid-cols-2 gap-4">
              <div className="glass rounded-2xl p-5 border border-green-600/20">
                <div className="text-green-400 text-xs font-medium mb-2 flex items-center gap-1"><Award size={12} /> Best Letter</div>
                <div className="flex items-center gap-3">
                  <div className="text-5xl font-black text-green-400">{bestLetter.letter}</div>
                  <div>
                    <div className="text-white font-bold">{bestLetter.accuracy}%</div>
                    <div className="text-gray-500 text-xs">accuracy</div>
                  </div>
                </div>
              </div>
              <div className="glass rounded-2xl p-5 border border-orange-500/20">
                <div className="text-orange-400 text-xs font-medium mb-2 flex items-center gap-1"><Target size={12} /> Needs Practice</div>
                <div className="flex items-center gap-3">
                  <div className="text-5xl font-black text-orange-400">{worstLetter.letter}</div>
                  <div>
                    <div className="text-white font-bold">{worstLetter.accuracy}%</div>
                    <div className="text-gray-500 text-xs">accuracy</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-4">
            {/* Session History */}
            <div className="glass rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Calendar size={16} className="text-orange-400" />
                <h3 className="text-white font-bold">Session History</h3>
              </div>
              <div className="space-y-3">
                {sessionHistory.map((s, i) => (
                  <div key={s.id || i} className="bg-gray-900/50 rounded-xl p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-white text-sm font-medium">{s.date}</span>
                      <span className={`text-xs font-bold ${s.accuracy >= 80 ? 'text-green-400' : s.accuracy >= 60 ? 'text-orange-400' : 'text-red-400'}`}>
                        {s.accuracy}%
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-gray-500 text-xs">
                      <span className="flex items-center gap-1"><Clock size={10}/> {s.duration}</span>
                      <span className="flex items-center gap-1"><Target size={10}/> {s.lettersDetected} letters</span>
                    </div>
                    {s.letters && s.letters.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {s.letters.map(l => (
                          <span key={l} className="text-xs px-1.5 py-0.5 rounded-md bg-orange-500/10 text-orange-400 font-bold">{l}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Weekly Streak Calendar */}
            <div className="glass rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Flame size={16} className="text-orange-400" />
                <h3 className="text-white font-bold">This Week</h3>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {['M','T','W','T','F','S','S'].map((d, i) => (
                  <div key={i} className="text-center">
                    <div className="text-gray-600 text-xs mb-1">{d}</div>
                    <div className={`w-full aspect-square rounded-lg flex items-center justify-center text-xs font-bold ${
                      i < streak % 7
                        ? 'bg-orange-500 text-white'
                        : i === streak % 7
                        ? 'bg-orange-500/30 text-orange-400 border border-orange-500/40'
                        : 'bg-gray-800 text-gray-600'
                    }`}>
                      {i < (streak % 7) || i === 0 ? '✓' : ''}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 text-center text-gray-500 text-xs">{streak} day streak — keep going!</div>
            </div>

            {/* Quick Actions */}
            <div className="glass rounded-2xl p-5">
              <h3 className="text-white font-bold mb-3">Quick Actions</h3>
              <div className="space-y-2">
                {[
                  { label: 'Practice weak letters', icon: <Target size={14}/>, page: 'learning', color: 'text-orange-400' },
                  { label: 'Open Live Translator', icon: <TrendingUp size={14}/>, page: 'translator', color: 'text-green-400' },
                  { label: 'Browse Dictionary', icon: <Trophy size={14}/>, page: 'dictionary', color: 'text-blue-400' },
                ].map((a, i) => (
                  <button
                    key={i}
                    onClick={() => navigate(a.page)}
                    className="w-full flex items-center gap-3 bg-gray-800/50 hover:bg-gray-700/50 rounded-xl px-4 py-3 text-sm text-gray-300 hover:text-white transition-colors text-left"
                  >
                    <span className={a.color}>{a.icon}</span>
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
