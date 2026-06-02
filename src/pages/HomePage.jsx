import { Hand, Zap, BookOpen, LayoutGrid, BarChart2, ArrowRight, Globe, Star, Users } from 'lucide-react';

const features = [
  {
    icon: <Zap size={22} />,
    title: 'Live ISL Translator',
    desc: 'Real-time webcam recognition of Indian Sign Language letters powered by Claude AI vision.',
    color: 'from-orange-500 to-orange-600',
    page: 'translator'
  },
  {
    icon: <BookOpen size={22} />,
    title: 'Learning Center',
    desc: 'Practice ISL one letter at a time with instant AI feedback, scoring, and progress tracking.',
    color: 'from-green-600 to-green-700',
    page: 'learning'
  },
  {
    icon: <LayoutGrid size={22} />,
    title: 'Sign Dictionary',
    desc: 'Browse all 26 ISL letters with gesture descriptions, tips, and interactive practice mode.',
    color: 'from-orange-500 to-green-600',
    page: 'dictionary'
  },
  {
    icon: <BarChart2 size={22} />,
    title: 'User Dashboard',
    desc: 'Track your session history, accuracy per letter, streaks, and total recognized signs.',
    color: 'from-green-600 to-orange-500',
    page: 'dashboard'
  },
];

const stats = [
  { icon: <Globe size={18} />, value: '26', label: 'ISL Letters' },
  { icon: <Star size={18} />, value: 'AI', label: 'Powered Vision' },
  { icon: <Users size={18} />, value: '63M+', label: 'ISL Users in India' },
];

export default function HomePage({ navigate }) {
  return (
    <div className="page-transition min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-24 pb-20 px-4">
        {/* Background glow blobs */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-green-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-orange-500/10 border border-orange-500/30 rounded-full px-4 py-1.5 mb-6 text-orange-400 text-sm font-medium">
            <Hand size={14} />
            Indian Sign Language Recognition Platform
          </div>

          {/* Headline */}
          <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight">
            <span className="gradient-text">Bridge the Gap</span>
            <br />
            <span className="text-gray-100">with ISL Recognition</span>
          </h1>

          <p className="text-gray-400 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            Use your webcam to translate Indian Sign Language in real time. Powered by Claude AI vision — no machine learning setup required.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <button
              onClick={() => navigate('translator')}
              className="group flex items-center gap-3 bg-orange-500 hover:bg-orange-400 text-white font-bold px-8 py-4 rounded-2xl text-lg transition-all duration-200 shadow-lg shadow-orange-500/30 hover:shadow-orange-400/40 hover:scale-105"
            >
              <Zap size={20} />
              Start Live Translator
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => navigate('learning')}
              className="flex items-center gap-3 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-green-500/40 text-gray-200 font-semibold px-8 py-4 rounded-2xl text-lg transition-all duration-200"
            >
              <BookOpen size={20} className="text-green-400" />
              Learn ISL
            </button>
          </div>

          {/* Stats row */}
          <div className="flex flex-wrap justify-center gap-8 mt-16">
            {stats.map((s, i) => (
              <div key={i} className="flex items-center gap-2 text-gray-400">
                <span className="text-orange-400">{s.icon}</span>
                <span className="font-bold text-white text-lg">{s.value}</span>
                <span className="text-sm">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ISL Preview Strip */}
      <section className="pb-12 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="glass rounded-2xl p-6">
            <p className="text-center text-gray-500 text-xs uppercase tracking-wider mb-4 font-medium">ISL Alphabet Preview</p>
            <div className="flex flex-wrap justify-center gap-2">
              {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch, i) => (
                <div
                  key={ch}
                  onClick={() => navigate('dictionary')}
                  className="cursor-pointer w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm transition-all duration-150 hover:scale-110"
                  style={{
                    background: i % 2 === 0
                      ? 'linear-gradient(135deg, rgba(249,115,22,0.15), rgba(249,115,22,0.05))'
                      : 'linear-gradient(135deg, rgba(22,163,74,0.15), rgba(22,163,74,0.05))',
                    color: i % 2 === 0 ? '#f97316' : '#4ade80',
                    border: `1px solid ${i % 2 === 0 ? 'rgba(249,115,22,0.2)' : 'rgba(22,163,74,0.2)'}`,
                  }}
                >
                  {ch}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="pb-20 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-white mb-3">Everything You Need</h2>
          <p className="text-gray-500 text-center mb-10">Four powerful tools to learn, practice, and recognize Indian Sign Language</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {features.map((f, i) => (
              <div
                key={i}
                onClick={() => navigate(f.page)}
                className="group cursor-pointer glass rounded-2xl p-6 hover:border-white/20 transition-all duration-300 hover:scale-[1.02] hover:-translate-y-1"
              >
                <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${f.color} text-white mb-4 shadow-lg`}>
                  {f.icon}
                </div>
                <h3 className="text-white font-bold text-lg mb-2 group-hover:text-orange-300 transition-colors">{f.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{f.desc}</p>
                <div className="flex items-center gap-1 mt-4 text-xs text-gray-500 group-hover:text-orange-400 transition-colors font-medium">
                  Open <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="pb-20 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-white mb-12">How It Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { step: '01', title: 'Enable Camera', desc: 'Grant webcam access and position your hand in the frame.', color: '#f97316' },
              { step: '02', title: 'Show ISL Sign', desc: 'Hold up any ISL letter. The app captures frames every 2 seconds.', color: '#fb923c' },
              { step: '03', title: 'AI Recognizes', desc: 'Claude Vision identifies the letter and confidence score instantly.', color: '#16a34a' },
            ].map((s, i) => (
              <div key={i} className="glass rounded-2xl p-6 text-center">
                <div className="text-4xl font-black mb-3" style={{ color: s.color }}>{s.step}</div>
                <h3 className="text-white font-bold mb-2">{s.title}</h3>
                <p className="text-gray-400 text-sm">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="pb-24 px-4">
        <div className="max-w-2xl mx-auto glass rounded-3xl p-10 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 to-green-600/5 pointer-events-none" />
          <Hand size={40} className="mx-auto mb-4 text-orange-400" />
          <h2 className="text-3xl font-bold text-white mb-3">Ready to Start?</h2>
          <p className="text-gray-400 mb-8">Begin recognizing Indian Sign Language letters in under 30 seconds.</p>
          <button
            onClick={() => navigate('translator')}
            className="bg-gradient-to-r from-orange-500 to-green-600 text-white font-bold px-10 py-4 rounded-2xl text-lg hover:opacity-90 transition-opacity hover:scale-105 shadow-lg shadow-orange-500/20"
          >
            Launch Live Translator →
          </button>
        </div>
      </section>
    </div>
  );
}
