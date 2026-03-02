'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Search,
  Globe,
  Shield,
  Link2,
  Server,
  ExternalLink,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Info,
  ChevronDown,
  ChevronUp,
  Loader2,
  FileText,
  Zap,
  BarChart3,
  ArrowRight,
  Clock,
  AlertCircle,
  Star,
  TrendingUp,
  Eye,
  Code2,
  Smartphone,
  Share2,
  Lock,
} from 'lucide-react';

// ─── TYPES ─────────────────────────────────────────────────────

interface CheckItem {
  name: string;
  status: 'pass' | 'warning' | 'error' | 'info';
  message: string;
  importance: 'critical' | 'important' | 'minor' | 'info';
  details?: string;
}

interface CategoryResult {
  score: number;
  checks: CheckItem[];
}

interface TaskItem {
  task: string;
  importance: 'critical' | 'important' | 'minor';
  category: string;
}

interface SEOResult {
  url: string;
  fetchedAt: string;
  responseTime: number;
  statusCode: number;
  overallScore: number;
  categories: {
    metaData: CategoryResult;
    pageQuality: CategoryResult;
    linkStructure: CategoryResult;
    serverConfig: CategoryResult;
    externalFactors: CategoryResult;
  };
  htmlPreview: {
    title: string;
    description: string;
    url: string;
  };
  onPageScores: {
    metaInfo: number;
    pageQuality: number;
    pageStructure: number;
    linkStructure: number;
    server: number;
    externalFactors: number;
  };
  tasks: TaskItem[];
}

// ─── UTILITY COMPONENTS ────────────────────────────────────────

function ScoreRing({ score, size = 140, strokeWidth = 10 }: { score: number; size?: number; strokeWidth?: number }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const color =
    score >= 80 ? '#22c55e' : score >= 60 ? '#f59e0b' : score >= 40 ? '#f97316' : '#ef4444';

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="score-circle transition-all duration-1000"
          style={{ filter: `drop-shadow(0 0 8px ${color}40)` }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-3xl font-bold" style={{ color }}>
          {score}%
        </span>
        <span className="text-xs text-gray-400 mt-0.5">Score</span>
      </div>
    </div>
  );
}

function ScoreBar({ score, label }: { score: number; label: string }) {
  const color =
    score >= 80
      ? 'bg-emerald-500'
      : score >= 60
      ? 'bg-amber-500'
      : score >= 40
      ? 'bg-orange-500'
      : 'bg-red-500';

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-gray-400 w-32 shrink-0">{label}</span>
      <div className="flex-1 h-2.5 bg-white/5 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full progress-bar-animated ${color}`}
          style={{ width: `${score}%` }}
        />
      </div>
      <span className="text-sm font-semibold w-10 text-right text-gray-300">{score}%</span>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { bg: string; text: string; icon: any; label: string }> = {
    pass: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', icon: CheckCircle, label: 'Pass' },
    warning: { bg: 'bg-amber-500/10', text: 'text-amber-400', icon: AlertTriangle, label: 'Warning' },
    error: { bg: 'bg-red-500/10', text: 'text-red-400', icon: XCircle, label: 'Error' },
    info: { bg: 'bg-blue-500/10', text: 'text-blue-400', icon: Info, label: 'Info' },
  };
  const c = config[status] || config.info;
  const Icon = c.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${c.bg} ${c.text}`}>
      <Icon size={12} />
      {c.label}
    </span>
  );
}

function ImportanceBadge({ importance }: { importance: string }) {
  const config: Record<string, { bg: string; text: string }> = {
    critical: { bg: 'bg-red-500/15', text: 'text-red-400' },
    important: { bg: 'bg-amber-500/15', text: 'text-amber-400' },
    minor: { bg: 'bg-blue-500/15', text: 'text-blue-400' },
    info: { bg: 'bg-gray-500/15', text: 'text-gray-400' },
  };
  const c = config[importance] || config.info;

  return (
    <span className={`px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-bold ${c.bg} ${c.text}`}>
      {importance}
    </span>
  );
}

// ─── CATEGORY SECTION COMPONENT ────────────────────────────────

function CategorySection({
  title,
  icon: Icon,
  result,
  delay = 0,
}: {
  title: string;
  icon: any;
  result: CategoryResult;
  delay?: number;
}) {
  const [isOpen, setIsOpen] = useState(true);
  const scoreColor =
    result.score >= 80
      ? 'text-emerald-400'
      : result.score >= 60
      ? 'text-amber-400'
      : 'text-red-400';

  const scoreBg =
    result.score >= 80
      ? 'bg-emerald-500/10 border-emerald-500/20'
      : result.score >= 60
      ? 'bg-amber-500/10 border-amber-500/20'
      : 'bg-red-500/10 border-red-500/20';

  const errors = result.checks.filter((c) => c.status === 'error').length;
  const warnings = result.checks.filter((c) => c.status === 'warning').length;
  const passes = result.checks.filter((c) => c.status === 'pass').length;

  return (
    <div
      className="category-card bg-navy-800/60 backdrop-blur border border-white/[0.06] rounded-2xl overflow-hidden animate-fade-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-5 hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-4">
          <div className={`p-2.5 rounded-xl border ${scoreBg}`}>
            <Icon size={20} className={scoreColor} />
          </div>
          <div className="text-left">
            <h3 className="text-base font-semibold text-gray-100">{title}</h3>
            <div className="flex items-center gap-3 mt-1">
              {errors > 0 && (
                <span className="flex items-center gap-1 text-xs text-red-400">
                  <XCircle size={11} /> {errors}
                </span>
              )}
              {warnings > 0 && (
                <span className="flex items-center gap-1 text-xs text-amber-400">
                  <AlertTriangle size={11} /> {warnings}
                </span>
              )}
              {passes > 0 && (
                <span className="flex items-center gap-1 text-xs text-emerald-400">
                  <CheckCircle size={11} /> {passes}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className={`text-2xl font-bold ${scoreColor}`}>{result.score}%</span>
          {isOpen ? (
            <ChevronUp size={18} className="text-gray-500" />
          ) : (
            <ChevronDown size={18} className="text-gray-500" />
          )}
        </div>
      </button>

      {/* Body */}
      {isOpen && (
        <div className="border-t border-white/[0.04]">
          {result.checks.map((check, i) => (
            <div
              key={i}
              className="task-item flex items-start gap-4 px-5 py-3.5 border-b border-white/[0.03] last:border-0"
            >
              <div className="mt-0.5">
                <StatusBadge status={check.status} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-sm font-medium text-gray-200">{check.name}</span>
                  <ImportanceBadge importance={check.importance} />
                </div>
                <p className="text-sm text-gray-400 leading-relaxed">{check.message}</p>
                {check.details && (
                  <p className="text-xs text-gray-500 mt-1 font-mono truncate">{check.details}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── LOADING SKELETON ──────────────────────────────────────────

function LoadingSkeleton() {
  return (
    <div className="max-w-5xl mx-auto mt-10 space-y-6">
      <div className="flex items-center gap-4 mb-6 animate-fade-up">
        <Loader2 size={24} className="text-spinah-400 animate-spin" />
        <div>
          <p className="text-lg font-semibold text-gray-200">Analyzing your website...</p>
          <p className="text-sm text-gray-500">This usually takes 5-15 seconds</p>
        </div>
      </div>

      {/* Skeleton blocks */}
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="shimmer-loading rounded-2xl h-24 animate-fade-up"
          style={{ animationDelay: `${i * 200}ms` }}
        />
      ))}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[4, 5, 6, 7].map((i) => (
          <div
            key={i}
            className="shimmer-loading rounded-2xl h-16 animate-fade-up"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

// ─── MAIN PAGE ─────────────────────────────────────────────────

export default function HomePage() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SEOResult | null>(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const resultsRef = useRef<HTMLDivElement>(null);

  const handleAnalyze = async () => {
    if (!url.trim()) {
      setError('Please enter a URL to analyze');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Analysis failed');
      }

      setResult(data);

      // Scroll to results
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 300);
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleAnalyze();
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* ─── HEADER ──────────────────────────────────────── */}
      <header className="border-b border-white/[0.06] bg-navy-900/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-spinah-400 to-spinah-600 flex items-center justify-center shadow-lg shadow-spinah-500/20">
              <Zap size={18} className="text-white" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white">Spinah</span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-spinah-400 ml-2 font-semibold">
                SEO Checker
              </span>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-6">
            <a href="#" className="text-sm text-gray-400 hover:text-white transition-colors">
              Features
            </a>
            <a href="#" className="text-sm text-gray-400 hover:text-white transition-colors">
              Pricing
            </a>
            <a href="#" className="text-sm text-gray-400 hover:text-white transition-colors">
              Blog
            </a>
            <button className="text-sm font-medium bg-spinah-500 hover:bg-spinah-600 text-white px-4 py-2 rounded-lg transition-all hover:shadow-lg hover:shadow-spinah-500/20">
              Sign Up Free
            </button>
          </nav>
        </div>
      </header>

      {/* ─── HERO SECTION ────────────────────────────────── */}
      <section className="relative grid-pattern">
        {/* Glow effects */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-spinah-500/8 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-20 right-1/4 w-[300px] h-[300px] bg-emerald-600/5 rounded-full blur-[100px] pointer-events-none" />

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 pt-16 pb-12 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-spinah-500/10 border border-spinah-500/20 mb-6 animate-fade-up">
            <Star size={13} className="text-spinah-400" />
            <span className="text-xs font-medium text-spinah-400">Free SEO Analysis Tool</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-5 animate-fade-up" style={{ animationDelay: '100ms' }}>
            Analyze Your Website&apos;s
            <br />
            <span className="gradient-text">SEO Performance</span>
          </h1>

          <p className="text-lg text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed animate-fade-up" style={{ animationDelay: '200ms' }}>
            Get a comprehensive SEO audit with actionable insights. Check meta data, page quality,
            link structure, server configuration, and more — completely free.
          </p>

          {/* ─── SEARCH BAR ────────────────────────────────── */}
          <div className="animate-fade-up" style={{ animationDelay: '300ms' }}>
            <div className="relative max-w-2xl mx-auto">
              <div className="flex items-center bg-navy-800/80 backdrop-blur border border-white/[0.08] rounded-2xl p-2 shadow-2xl shadow-black/30 focus-within:border-spinah-500/40 focus-within:shadow-spinah-500/10 transition-all">
                <div className="pl-4 pr-3">
                  <Globe size={20} className="text-gray-500" />
                </div>
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Enter website URL (e.g., example.com)"
                  className="flex-1 bg-transparent text-white text-base placeholder:text-gray-500 outline-none py-3"
                />
                <button
                  onClick={handleAnalyze}
                  disabled={loading}
                  className="flex items-center gap-2 bg-gradient-to-r from-spinah-500 to-spinah-600 hover:from-spinah-600 hover:to-spinah-700 disabled:opacity-60 text-white font-semibold px-6 py-3 rounded-xl transition-all hover:shadow-lg hover:shadow-spinah-500/25 active:scale-[0.98]"
                >
                  {loading ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Search size={18} />
                  )}
                  <span className="hidden sm:inline">{loading ? 'Analyzing...' : 'Analyze'}</span>
                </button>
              </div>
            </div>

            {error && (
              <div className="mt-4 inline-flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-2.5 rounded-xl text-sm">
                <AlertCircle size={16} />
                {error}
              </div>
            )}
          </div>

          {/* Features row */}
          {!result && !loading && (
            <div className="flex flex-wrap justify-center gap-6 mt-14 animate-fade-up" style={{ animationDelay: '500ms' }}>
              {[
                { icon: FileText, label: 'Meta Analysis' },
                { icon: Eye, label: 'Page Quality' },
                { icon: Link2, label: 'Link Audit' },
                { icon: Server, label: 'Server Check' },
                { icon: Smartphone, label: 'Mobile Ready' },
                { icon: Lock, label: 'Security' },
              ].map(({ icon: FIcon, label }) => (
                <div key={label} className="flex items-center gap-2 text-gray-500">
                  <FIcon size={15} />
                  <span className="text-sm">{label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ─── LOADING STATE ───────────────────────────────── */}
      {loading && (
        <section className="px-4 sm:px-6 pb-12">
          <LoadingSkeleton />
        </section>
      )}

      {/* ─── RESULTS ─────────────────────────────────────── */}
      {result && (
        <section ref={resultsRef} className="px-4 sm:px-6 pb-20">
          <div className="max-w-5xl mx-auto">
            {/* Overall Score Card */}
            <div className="bg-navy-800/60 backdrop-blur border border-white/[0.06] rounded-2xl p-8 mb-8 animate-fade-up">
              <div className="flex flex-col md:flex-row items-center gap-8">
                <ScoreRing score={result.overallScore} size={160} strokeWidth={12} />

                <div className="flex-1 w-full">
                  <div className="mb-1">
                    <h2 className="text-xl font-bold text-white mb-1">Overall SEO Score</h2>
                    <p className="text-sm text-gray-500 font-mono truncate">{result.url}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 mt-2 mb-5">
                    <span className="flex items-center gap-1.5">
                      <Clock size={12} />
                      Response: {result.responseTime}ms
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Shield size={12} />
                      Status: {result.statusCode}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <TrendingUp size={12} />
                      Analyzed: {new Date(result.fetchedAt).toLocaleString()}
                    </span>
                  </div>

                  <div className="space-y-3">
                    <ScoreBar score={result.onPageScores.metaInfo} label="Meta Info" />
                    <ScoreBar score={result.onPageScores.pageQuality} label="Page Quality" />
                    <ScoreBar score={result.onPageScores.linkStructure} label="Link Structure" />
                    <ScoreBar score={result.onPageScores.server} label="Server" />
                    <ScoreBar score={result.onPageScores.externalFactors} label="External" />
                  </div>
                </div>
              </div>
            </div>

            {/* HTML Preview */}
            <div className="bg-navy-800/60 backdrop-blur border border-white/[0.06] rounded-2xl p-6 mb-8 animate-fade-up" style={{ animationDelay: '100ms' }}>
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Code2 size={14} />
                Search Engine Preview
              </h3>
              <div className="bg-white rounded-xl p-5">
                <p className="text-[#1a0dab] text-lg font-medium leading-snug hover:underline cursor-pointer truncate">
                  {result.htmlPreview.title}
                </p>
                <p className="text-[#006621] text-sm mt-1 truncate">{result.htmlPreview.url}</p>
                <p className="text-[#545454] text-sm mt-1 leading-relaxed line-clamp-2">
                  {result.htmlPreview.description}
                </p>
              </div>
            </div>

            {/* Tasks (Priority) */}
            {result.tasks.length > 0 && (
              <div className="bg-navy-800/60 backdrop-blur border border-white/[0.06] rounded-2xl p-6 mb-8 animate-fade-up" style={{ animationDelay: '200ms' }}>
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <BarChart3 size={14} />
                  Priority Tasks ({result.tasks.length})
                </h3>
                <div className="space-y-1">
                  {result.tasks.slice(0, 15).map((task, i) => (
                    <div
                      key={i}
                      className="task-item flex items-center gap-3 px-4 py-3 rounded-xl"
                    >
                      <ImportanceBadge importance={task.importance} />
                      <span className="text-sm text-gray-300 flex-1">{task.task}</span>
                      <span className="text-[10px] text-gray-600 uppercase tracking-wider">
                        {task.category}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Navigation Tabs */}
            <div className="flex items-center gap-1 bg-navy-800/40 backdrop-blur rounded-xl p-1 mb-6 border border-white/[0.04] overflow-x-auto animate-fade-up" style={{ animationDelay: '300ms' }}>
              {[
                { id: 'overview', label: 'All Checks' },
                { id: 'meta', label: 'Meta Data' },
                { id: 'quality', label: 'Page Quality' },
                { id: 'links', label: 'Links' },
                { id: 'server', label: 'Server' },
                { id: 'external', label: 'External' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-spinah-500/15 text-spinah-400 shadow-sm'
                      : 'text-gray-500 hover:text-gray-300 hover:bg-white/[0.03]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Category Cards */}
            <div className="space-y-5">
              {(activeTab === 'overview' || activeTab === 'meta') && (
                <CategorySection
                  title="Meta Data"
                  icon={FileText}
                  result={result.categories.metaData}
                  delay={400}
                />
              )}
              {(activeTab === 'overview' || activeTab === 'quality') && (
                <CategorySection
                  title="Page Quality"
                  icon={Eye}
                  result={result.categories.pageQuality}
                  delay={500}
                />
              )}
              {(activeTab === 'overview' || activeTab === 'links') && (
                <CategorySection
                  title="Link Structure"
                  icon={Link2}
                  result={result.categories.linkStructure}
                  delay={600}
                />
              )}
              {(activeTab === 'overview' || activeTab === 'server') && (
                <CategorySection
                  title="Server Configuration"
                  icon={Server}
                  result={result.categories.serverConfig}
                  delay={700}
                />
              )}
              {(activeTab === 'overview' || activeTab === 'external') && (
                <CategorySection
                  title="External Factors"
                  icon={Share2}
                  result={result.categories.externalFactors}
                  delay={800}
                />
              )}
            </div>
          </div>
        </section>
      )}

      {/* ─── HOW IT WORKS (when no results) ──────────────── */}
      {!result && !loading && (
        <section className="px-4 sm:px-6 py-20">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-2xl font-bold text-center text-white mb-12">
              Comprehensive SEO Analysis in Seconds
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  icon: Globe,
                  title: 'Enter Your URL',
                  desc: 'Simply paste your website URL and let Spinah crawl and analyze every aspect of your on-page SEO.',
                  color: 'from-blue-500/20 to-blue-600/5',
                  border: 'border-blue-500/20',
                },
                {
                  icon: BarChart3,
                  title: 'Get Detailed Report',
                  desc: 'Receive a complete breakdown across meta data, content quality, link structure, and server configuration.',
                  color: 'from-spinah-500/20 to-spinah-600/5',
                  border: 'border-spinah-500/20',
                },
                {
                  icon: TrendingUp,
                  title: 'Improve Rankings',
                  desc: 'Follow prioritized recommendations to fix issues and boost your search engine visibility.',
                  color: 'from-amber-500/20 to-amber-600/5',
                  border: 'border-amber-500/20',
                },
              ].map(({ icon: SIcon, title, desc, color, border }) => (
                <div
                  key={title}
                  className={`bg-gradient-to-b ${color} border ${border} rounded-2xl p-6 transition-all hover:scale-[1.02]`}
                >
                  <SIcon size={28} className="text-gray-300 mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
                  <p className="text-sm text-gray-400 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─── FOOTER ──────────────────────────────────────── */}
      <footer className="mt-auto border-t border-white/[0.06] bg-navy-900/60 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
            {/* Brand */}
            <div className="md:col-span-1">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-spinah-400 to-spinah-600 flex items-center justify-center">
                  <Zap size={16} className="text-white" />
                </div>
                <span className="text-lg font-bold text-white">Spinah</span>
              </div>
              <p className="text-sm text-gray-500 leading-relaxed">
                Free, powerful SEO analysis tools to help you improve your website&apos;s search engine rankings.
              </p>
            </div>

            {/* Links */}
            <div>
              <h4 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">Product</h4>
              <ul className="space-y-2.5">
                {['SEO Checker', 'Keyword Research', 'Rank Tracker', 'Site Audit'].map((l) => (
                  <li key={l}>
                    <a href="#" className="text-sm text-gray-500 hover:text-spinah-400 transition-colors">{l}</a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">Resources</h4>
              <ul className="space-y-2.5">
                {['Blog', 'Documentation', 'API Reference', 'Support'].map((l) => (
                  <li key={l}>
                    <a href="#" className="text-sm text-gray-500 hover:text-spinah-400 transition-colors">{l}</a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">Company</h4>
              <ul className="space-y-2.5">
                {['About', 'Careers', 'Contact', 'Privacy Policy'].map((l) => (
                  <li key={l}>
                    <a href="#" className="text-sm text-gray-500 hover:text-spinah-400 transition-colors">{l}</a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Bottom */}
          <div className="border-t border-white/[0.06] pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-gray-600">
              &copy; {new Date().getFullYear()} Spinah. All rights reserved.
            </p>
            <div className="flex items-center gap-4">
              {['Twitter', 'LinkedIn', 'GitHub'].map((s) => (
                <a key={s} href="#" className="text-xs text-gray-600 hover:text-gray-400 transition-colors">
                  {s}
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
