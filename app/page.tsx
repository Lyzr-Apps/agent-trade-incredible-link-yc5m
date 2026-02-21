'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { FiTrendingUp, FiTrendingDown, FiTarget, FiShield, FiActivity, FiClock, FiChevronDown, FiChevronUp, FiSend, FiBarChart2, FiRefreshCw, FiAlertTriangle, FiCheck, FiX, FiArrowUp, FiArrowDown, FiMinus } from 'react-icons/fi'
import { HiOutlineChartBar, HiOutlineLightningBolt } from 'react-icons/hi'
import { RiStockLine } from 'react-icons/ri'
import { BiHistory } from 'react-icons/bi'
import { BsGraphUpArrow } from 'react-icons/bs'

// ──────────────────────────── Constants ────────────────────────────
const STOCK_REC_AGENT_ID = '699954662443fd6bb156f612'
const REC_REVIEW_AGENT_ID = '699954667929f75fa2684d98'

// ──────────────────────────── Interfaces ────────────────────────────
interface StockRecommendation {
  stock_name: string
  direction: 'BUY' | 'SHORT'
  entry_price: string
  stop_loss: string
  target_1: string
  target_2: string
  risk_reward_ratio: string
  confidence: 'HIGH' | 'MEDIUM' | 'LOW'
  setup_type: string
  reasoning: string
}

interface MarketData {
  market_index: string
  index_trend: 'BULLISH' | 'BEARISH' | 'SIDEWAYS'
  market_status: string
  session_info: string
  recommendations: StockRecommendation[]
}

interface HistoryEntry {
  id: string
  date: string
  market: 'India' | 'US'
  riskProfile: string
  recommendations: StockRecommendation[]
  marketData: Omit<MarketData, 'recommendations'>
}

interface PerformanceData {
  total_recommendations: number
  win_count: number
  loss_count: number
  win_rate: string
  average_rr: string
  best_setup_type: string
  worst_setup_type: string
  direction_analysis: string
  confidence_accuracy: string
  performance_rating: string
  executive_summary: string
  top_improvements: string[]
  detailed_insights: string
  streak_data: string
}

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

// ──────────────────────────── Sample Data ────────────────────────────
const SAMPLE_MARKET_DATA: MarketData = {
  market_index: 'NIFTY 50 - 24,856.15',
  index_trend: 'BULLISH',
  market_status: 'Market Open',
  session_info: 'Regular Trading Session | 10:45 AM IST',
  recommendations: [
    {
      stock_name: 'RELIANCE (NSE)',
      direction: 'BUY',
      entry_price: '2,945.50',
      stop_loss: '2,928.00',
      target_1: '2,968.00',
      target_2: '2,985.00',
      risk_reward_ratio: '1:2.3',
      confidence: 'HIGH',
      setup_type: 'VWAP Bounce + RSI Divergence',
      reasoning: 'Price bouncing off VWAP with RSI showing bullish divergence on 15-min chart. Volume above 20-period average confirms institutional interest. MACD crossover imminent on 5-min timeframe. Sector strength in Energy supports upside move.'
    },
    {
      stock_name: 'INFY (NSE)',
      direction: 'SHORT',
      entry_price: '1,587.00',
      stop_loss: '1,598.00',
      target_1: '1,572.00',
      target_2: '1,560.00',
      risk_reward_ratio: '1:2.5',
      confidence: 'MEDIUM',
      setup_type: 'EMA Crossdown + Weak Sector',
      reasoning: 'Price broke below 20 EMA on 15-min chart with increasing volume. IT sector showing relative weakness against NIFTY. RSI at 38 with bearish momentum. Previous support at 1,590 now acting as resistance.'
    },
    {
      stock_name: 'TATAMOTORS (NSE)',
      direction: 'BUY',
      entry_price: '785.25',
      stop_loss: '778.00',
      target_1: '795.00',
      target_2: '803.50',
      risk_reward_ratio: '1:2.5',
      confidence: 'HIGH',
      setup_type: 'Breakout + Volume Surge',
      reasoning: 'Breaking out of 30-min consolidation zone with volume 2.5x average. Auto sector leading today. MACD histogram expanding with strong positive momentum. OI data supports bullish stance with put writing at 780 strike.'
    }
  ]
}

const SAMPLE_PERFORMANCE: PerformanceData = {
  total_recommendations: 45,
  win_count: 31,
  loss_count: 14,
  win_rate: '68.9%',
  average_rr: '1:2.1',
  best_setup_type: 'VWAP Bounce + RSI Divergence',
  worst_setup_type: 'Gap Fill Reversal',
  direction_analysis: 'BUY recommendations outperform SHORT by 12%. Long setups have a 73% win rate vs 61% for shorts. Short setups tend to have wider stops, impacting overall R:R.',
  confidence_accuracy: 'HIGH confidence trades: 82% win rate. MEDIUM confidence: 64% win rate. LOW confidence: 41% win rate. Confidence calibration is well-aligned.',
  performance_rating: 'A-',
  executive_summary: 'Strong performance over the past 15 sessions with a win rate approaching 69%. Risk management is solid with average R:R above 2:1. VWAP-based setups continue to be the most reliable edge. Area for improvement includes SHORT timing and gap-fill reversal plays.',
  top_improvements: [
    'Avoid SHORT setups during strong sector momentum days',
    'Tighten stop-loss on Gap Fill Reversals to reduce max drawdown',
    'Increase position size on HIGH confidence VWAP setups',
    'Consider adding pre-market volume filter for better entry timing'
  ],
  detailed_insights: 'The most profitable trades occur between 10:00-11:30 AM IST during the first 90 minutes of active trading. Momentum setups with volume confirmation have the highest success rate. Consider reducing exposure during the lunch hour (12:30-1:30 PM) where win rate drops to 52%.',
  streak_data: 'Current winning streak: 4 trades. Best winning streak: 8 trades. Longest losing streak: 3 trades. Average consecutive wins: 3.2.'
}

// ──────────────────────────── Helpers ────────────────────────────
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function formatTimestamp(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function formatDate(isoString: string): string {
  try {
    const d = new Date(isoString)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return isoString
  }
}

// ──────────────────────────── ErrorBoundary ────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ──────────────────────────── Sub-components ────────────────────────────

function TrendIcon({ trend }: { trend: string }) {
  if (trend === 'BULLISH') return <FiArrowUp className="text-emerald-400" />
  if (trend === 'BEARISH') return <FiArrowDown className="text-red-400" />
  return <FiMinus className="text-amber-400" />
}

function TrendBadge({ trend }: { trend: string }) {
  const colors = trend === 'BULLISH'
    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
    : trend === 'BEARISH'
      ? 'bg-red-500/15 text-red-400 border-red-500/30'
      : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full border ${colors}`}>
      <TrendIcon trend={trend} />
      {trend}
    </span>
  )
}

function ConfidenceBadge({ confidence }: { confidence: string }) {
  const colors = confidence === 'HIGH'
    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
    : confidence === 'MEDIUM'
      ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
      : 'bg-red-500/15 text-red-400 border-red-500/30'
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full border uppercase tracking-wider ${colors}`}>
      {confidence === 'HIGH' ? <FiCheck className="w-3 h-3" /> : confidence === 'LOW' ? <FiAlertTriangle className="w-3 h-3" /> : <FiTarget className="w-3 h-3" />}
      {confidence}
    </span>
  )
}

function DirectionBadge({ direction }: { direction: string }) {
  if (direction === 'BUY') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
        <FiTrendingUp className="w-3.5 h-3.5" />
        BUY
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg bg-red-500/20 text-red-400 border border-red-500/30">
      <FiTrendingDown className="w-3.5 h-3.5" />
      SHORT
    </span>
  )
}

function MetricCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-secondary/50 rounded-lg p-2.5 text-center">
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-0.5">{label}</p>
      <p className="text-sm font-semibold text-foreground">{value || '--'}</p>
    </div>
  )
}

function SkeletonCard() {
  return (
    <div className="bg-card border border-border rounded-xl p-5 animate-pulse">
      <div className="flex justify-between items-start mb-4">
        <div className="h-5 w-32 bg-muted rounded" />
        <div className="h-6 w-16 bg-muted rounded-lg" />
      </div>
      <div className="h-4 w-24 bg-muted rounded mb-4" />
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="h-12 bg-muted rounded-lg" />
        <div className="h-12 bg-muted rounded-lg" />
        <div className="h-12 bg-muted rounded-lg" />
        <div className="h-12 bg-muted rounded-lg" />
      </div>
      <div className="h-6 w-20 bg-muted rounded-full" />
    </div>
  )
}

function RecommendationCard({
  rec,
  index,
  expanded,
  onToggle
}: {
  rec: StockRecommendation
  index: number
  expanded: boolean
  onToggle: () => void
}) {
  return (
    <div className="bg-card border border-border rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300 overflow-hidden">
      <div className="p-5 pb-3">
        <div className="flex items-start justify-between mb-2">
          <h3 className="text-lg font-bold text-foreground truncate mr-2">{rec.stock_name || 'Unknown Stock'}</h3>
          <DirectionBadge direction={rec.direction} />
        </div>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-[10px] px-2 py-0.5 rounded bg-muted text-muted-foreground font-medium uppercase tracking-wider">{rec.setup_type || 'N/A'}</span>
          <ConfidenceBadge confidence={rec.confidence} />
        </div>
        <div className="grid grid-cols-2 gap-2 mb-3">
          <MetricCell label="Entry" value={rec.entry_price} />
          <MetricCell label="Stop Loss" value={rec.stop_loss} />
          <MetricCell label="Target 1" value={rec.target_1} />
          <MetricCell label="Target 2" value={rec.target_2} />
        </div>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-full bg-[hsl(160,70%,40%)]/15 text-[hsl(160,70%,50%)] border border-[hsl(160,70%,40%)]/30">
            <FiTarget className="w-3 h-3" />
            R:R {rec.risk_reward_ratio || 'N/A'}
          </span>
          <button
            onClick={onToggle}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            {expanded ? 'Hide' : 'Reasoning'}
            {expanded ? <FiChevronUp className="w-3.5 h-3.5" /> : <FiChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
      {expanded && (
        <div className="px-5 pb-4 pt-1 border-t border-border bg-secondary/30">
          <p className="text-xs text-muted-foreground leading-relaxed">{rec.reasoning || 'No reasoning provided.'}</p>
        </div>
      )}
    </div>
  )
}

function AgentStatusBar({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: STOCK_REC_AGENT_ID, name: 'Stock Recommendation', purpose: 'Perplexity sonar-pro' },
    { id: REC_REVIEW_AGENT_ID, name: 'Recommendation Review', purpose: 'OpenAI gpt-4.1' }
  ]
  return (
    <div className="bg-card border border-border rounded-xl p-4 mt-6">
      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Agent Status</h4>
      <div className="flex flex-col sm:flex-row gap-3">
        {agents.map((agent) => (
          <div key={agent.id} className="flex items-center gap-2.5 flex-1">
            <div className={`w-2 h-2 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-[hsl(160,70%,50%)] animate-pulse' : 'bg-muted-foreground/30'}`} />
            <div className="min-w-0">
              <p className="text-xs font-medium text-foreground truncate">{agent.name}</p>
              <p className="text-[10px] text-muted-foreground truncate">{agent.purpose}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ──────────────────────────── Main Page Component ────────────────────────────
export default function Page() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'history'>('dashboard')
  const [market, setMarket] = useState<'India' | 'US'>('India')
  const [riskProfile, setRiskProfile] = useState<'Aggressive' | 'Moderate' | 'Conservative'>('Moderate')
  const [riskDropdownOpen, setRiskDropdownOpen] = useState(false)
  const [recommendations, setRecommendations] = useState<StockRecommendation[]>([])
  const [marketData, setMarketData] = useState<MarketData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [isChatLoading, setIsChatLoading] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [performanceData, setPerformanceData] = useState<PerformanceData | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [expandedCards, setExpandedCards] = useState<Record<number, boolean>>({})
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSample, setShowSample] = useState(false)
  const [filterMarket, setFilterMarket] = useState<'All' | 'India' | 'US'>('All')
  const [filterDirection, setFilterDirection] = useState<'All' | 'BUY' | 'SHORT'>('All')
  const [filterConfidence, setFilterConfidence] = useState<'All' | 'HIGH' | 'MEDIUM' | 'LOW'>('All')
  const [sortField, setSortField] = useState<string>('date')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [lastUpdatedStr, setLastUpdatedStr] = useState<string>('')

  useEffect(() => {
    const saved = localStorage.getItem('intraday_history')
    if (saved) {
      try {
        setHistory(JSON.parse(saved))
      } catch { /* ignore */ }
    }
  }, [])

  useEffect(() => {
    if (lastUpdated) {
      setLastUpdatedStr(formatTimestamp(lastUpdated))
    }
  }, [lastUpdated])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  const handleGetRecommendations = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    setActiveAgentId(STOCK_REC_AGENT_ID)
    try {
      const message = `Market: ${market}. Risk Profile: ${riskProfile}. Please provide top 3 intraday stock recommendations for today.`
      const result = await callAIAgent(message, STOCK_REC_AGENT_ID)
      if (result.success && result.response) {
        const rawResult = result.response.result
        const parsed = typeof rawResult === 'string' ? parseLLMJson(rawResult) : rawResult
        if (parsed) {
          const data: MarketData = {
            market_index: parsed.market_index || '',
            index_trend: parsed.index_trend || 'SIDEWAYS',
            market_status: parsed.market_status || '',
            session_info: parsed.session_info || '',
            recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : []
          }
          setMarketData(data)
          setRecommendations(data.recommendations)
          setLastUpdated(new Date())
          const entry: HistoryEntry = {
            id: Date.now().toString(),
            date: new Date().toISOString(),
            market,
            riskProfile,
            recommendations: data.recommendations,
            marketData: {
              market_index: data.market_index,
              index_trend: data.index_trend,
              market_status: data.market_status,
              session_info: data.session_info
            }
          }
          const existingHistory = JSON.parse(localStorage.getItem('intraday_history') || '[]')
          const updatedHistory = [entry, ...existingHistory]
          localStorage.setItem('intraday_history', JSON.stringify(updatedHistory))
          setHistory(updatedHistory)
        }
      } else {
        setError(result.error || 'Failed to get recommendations')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
      setActiveAgentId(null)
    }
  }, [market, riskProfile])

  const handleAnalyzePerformance = useCallback(async () => {
    setIsAnalyzing(true)
    setActiveAgentId(REC_REVIEW_AGENT_ID)
    try {
      const historyData = JSON.parse(localStorage.getItem('intraday_history') || '[]')
      if (historyData.length === 0) {
        setPerformanceData(null)
        setIsAnalyzing(false)
        setActiveAgentId(null)
        return
      }
      const message = `Analyze the following past stock recommendations and provide performance insights:\n\n${JSON.stringify(historyData)}`
      const result = await callAIAgent(message, REC_REVIEW_AGENT_ID)
      if (result.success && result.response) {
        const rawResult = result.response.result
        const parsed = typeof rawResult === 'string' ? parseLLMJson(rawResult) : rawResult
        if (parsed) {
          setPerformanceData({
            total_recommendations: parsed.total_recommendations || 0,
            win_count: parsed.win_count || 0,
            loss_count: parsed.loss_count || 0,
            win_rate: parsed.win_rate || '0%',
            average_rr: parsed.average_rr || 'N/A',
            best_setup_type: parsed.best_setup_type || 'N/A',
            worst_setup_type: parsed.worst_setup_type || 'N/A',
            direction_analysis: parsed.direction_analysis || '',
            confidence_accuracy: parsed.confidence_accuracy || '',
            performance_rating: parsed.performance_rating || 'N/A',
            executive_summary: parsed.executive_summary || '',
            top_improvements: Array.isArray(parsed.top_improvements) ? parsed.top_improvements : [],
            detailed_insights: parsed.detailed_insights || '',
            streak_data: parsed.streak_data || ''
          })
        }
      }
    } catch (err) {
      console.error('Analysis error:', err)
    } finally {
      setIsAnalyzing(false)
      setActiveAgentId(null)
    }
  }, [])

  const handleChatSend = useCallback(async () => {
    if (!chatInput.trim() || isChatLoading) return
    const userMsg: ChatMessage = { role: 'user', content: chatInput, timestamp: new Date() }
    setChatMessages(prev => [...prev, userMsg])
    setChatInput('')
    setIsChatLoading(true)
    setActiveAgentId(STOCK_REC_AGENT_ID)
    try {
      const contextMessage = `Context: The user is asking about the latest stock recommendations. Current market: ${market}. Risk profile: ${riskProfile}. ${marketData ? `Latest market data: ${JSON.stringify(marketData)}` : ''}\n\nUser question: ${chatInput}`
      const result = await callAIAgent(contextMessage, STOCK_REC_AGENT_ID)
      if (result.success && result.response) {
        const rawResult = result.response.result
        let responseText = ''
        if (typeof rawResult === 'string') {
          responseText = rawResult
        } else if (rawResult?.executive_summary) {
          responseText = rawResult.executive_summary
        } else if (rawResult?.recommendations) {
          responseText = `Here are the updated recommendations:\n${Array.isArray(rawResult.recommendations) ? rawResult.recommendations.map((r: any) => `${r.stock_name} - ${r.direction} @ ${r.entry_price}`).join('\n') : 'No recommendations available.'}`
        } else {
          responseText = result.response.message || JSON.stringify(rawResult)
        }
        const assistantMsg: ChatMessage = { role: 'assistant', content: responseText, timestamp: new Date() }
        setChatMessages(prev => [...prev, assistantMsg])
      }
    } catch {
      const errorMsg: ChatMessage = { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.', timestamp: new Date() }
      setChatMessages(prev => [...prev, errorMsg])
    } finally {
      setIsChatLoading(false)
      setActiveAgentId(null)
    }
  }, [chatInput, isChatLoading, market, riskProfile, marketData])

  const toggleCard = useCallback((index: number) => {
    setExpandedCards(prev => ({ ...prev, [index]: !prev[index] }))
  }, [])

  const displayMarketData = showSample ? SAMPLE_MARKET_DATA : marketData
  const displayRecommendations = showSample ? SAMPLE_MARKET_DATA.recommendations : recommendations
  const displayPerformance = showSample ? SAMPLE_PERFORMANCE : performanceData

  const flatHistoryRecs = React.useMemo(() => {
    const rows: Array<{
      date: string
      market: string
      stock_name: string
      direction: string
      entry_price: string
      stop_loss: string
      target_1: string
      target_2: string
      risk_reward_ratio: string
      confidence: string
      setup_type: string
    }> = []
    const src = showSample
      ? [{ date: '2025-02-21T10:45:00.000Z', market: 'India', recommendations: SAMPLE_MARKET_DATA.recommendations }]
      : history
    if (Array.isArray(src)) {
      src.forEach((entry: any) => {
        const recs = Array.isArray(entry?.recommendations) ? entry.recommendations : []
        recs.forEach((r: any) => {
          rows.push({
            date: entry.date || '',
            market: entry.market || '',
            stock_name: r.stock_name || '',
            direction: r.direction || '',
            entry_price: r.entry_price || '',
            stop_loss: r.stop_loss || '',
            target_1: r.target_1 || '',
            target_2: r.target_2 || '',
            risk_reward_ratio: r.risk_reward_ratio || '',
            confidence: r.confidence || '',
            setup_type: r.setup_type || ''
          })
        })
      })
    }
    let filtered = rows
    if (filterMarket !== 'All') filtered = filtered.filter(r => r.market === filterMarket)
    if (filterDirection !== 'All') filtered = filtered.filter(r => r.direction === filterDirection)
    if (filterConfidence !== 'All') filtered = filtered.filter(r => r.confidence === filterConfidence)
    filtered.sort((a: any, b: any) => {
      const aVal = a[sortField] || ''
      const bVal = b[sortField] || ''
      if (sortDir === 'asc') return aVal < bVal ? -1 : aVal > bVal ? 1 : 0
      return aVal > bVal ? -1 : aVal < bVal ? 1 : 0
    })
    return filtered
  }, [history, showSample, filterMarket, filterDirection, filterConfidence, sortField, sortDir])

  const handleSort = useCallback((field: string) => {
    if (sortField === field) {
      setSortDir(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }, [sortField])

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        {/* Top Navigation */}
        <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-xl border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex items-center justify-between h-14">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[hsl(160,70%,40%)]/20 flex items-center justify-center">
                  <RiStockLine className="w-5 h-5 text-[hsl(160,70%,50%)]" />
                </div>
                <span className="text-base font-bold tracking-tight text-foreground">IntraDay Alpha</span>
              </div>
              <div className="hidden sm:flex items-center gap-3">
                <div className="flex bg-secondary rounded-lg p-0.5">
                  <button onClick={() => setMarket('India')} className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${market === 'India' ? 'bg-[hsl(160,70%,40%)] text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>India</button>
                  <button onClick={() => setMarket('US')} className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${market === 'US' ? 'bg-[hsl(160,70%,40%)] text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>US</button>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-medium uppercase tracking-wider">{riskProfile}</span>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <span className="text-[10px] text-muted-foreground uppercase tracking-wider hidden sm:inline">Sample</span>
                  <div onClick={() => setShowSample(prev => !prev)} className={`relative w-8 h-[18px] rounded-full transition-colors cursor-pointer ${showSample ? 'bg-[hsl(160,70%,40%)]' : 'bg-muted'}`}>
                    <div className={`absolute top-[2px] w-[14px] h-[14px] rounded-full bg-white shadow transition-transform ${showSample ? 'translate-x-[16px]' : 'translate-x-[2px]'}`} />
                  </div>
                </label>
                <div className="w-px h-6 bg-border mx-1" />
                <button onClick={() => setActiveTab('dashboard')} className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${activeTab === 'dashboard' ? 'bg-[hsl(160,70%,40%)]/15 text-[hsl(160,70%,50%)]' : 'text-muted-foreground hover:text-foreground'}`}>
                  <FiActivity className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Dashboard</span>
                </button>
                <button onClick={() => setActiveTab('history')} className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${activeTab === 'history' ? 'bg-[hsl(160,70%,40%)]/15 text-[hsl(160,70%,50%)]' : 'text-muted-foreground hover:text-foreground'}`}>
                  <BiHistory className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">History</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5">
          {/* DASHBOARD TAB */}
          {activeTab === 'dashboard' && (
            <div className="space-y-5">
              {/* Mobile Market Toggle */}
              <div className="flex sm:hidden items-center gap-3">
                <div className="flex bg-secondary rounded-lg p-0.5 flex-1">
                  <button onClick={() => setMarket('India')} className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${market === 'India' ? 'bg-[hsl(160,70%,40%)] text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>India</button>
                  <button onClick={() => setMarket('US')} className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${market === 'US' ? 'bg-[hsl(160,70%,40%)] text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>US</button>
                </div>
              </div>

              {/* Market Summary Strip */}
              <div className="bg-card border border-border rounded-xl p-4">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <div className="flex items-center gap-2">
                    <HiOutlineChartBar className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-semibold text-foreground">{displayMarketData?.market_index || 'No data yet'}</span>
                    {displayMarketData?.index_trend && <TrendBadge trend={displayMarketData.index_trend} />}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className={`w-2 h-2 rounded-full ${displayMarketData?.market_status?.toLowerCase().includes('open') ? 'bg-emerald-400' : 'bg-red-400'}`} />
                    <span className="text-xs text-muted-foreground">{displayMarketData?.market_status || '--'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <FiClock className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">{displayMarketData?.session_info || '--'}</span>
                  </div>
                  <div className="relative ml-auto">
                    <button onClick={() => setRiskDropdownOpen(prev => !prev)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-secondary text-secondary-foreground hover:bg-muted transition-colors">
                      <FiShield className="w-3.5 h-3.5" />
                      {riskProfile}
                      <FiChevronDown className="w-3 h-3" />
                    </button>
                    {riskDropdownOpen && (
                      <div className="absolute right-0 top-full mt-1 bg-popover border border-border rounded-lg shadow-xl z-20 min-w-[140px] py-1">
                        {(['Aggressive', 'Moderate', 'Conservative'] as const).map(rp => (
                          <button key={rp} onClick={() => { setRiskProfile(rp); setRiskDropdownOpen(false) }} className={`w-full text-left px-3 py-1.5 text-xs transition-colors ${riskProfile === rp ? 'text-[hsl(160,70%,50%)] bg-[hsl(160,70%,40%)]/10 font-semibold' : 'text-popover-foreground hover:bg-muted'}`}>{rp}</button>
                        ))}
                      </div>
                    )}
                  </div>
                  {lastUpdatedStr && (
                    <span className="text-[10px] text-muted-foreground">Updated {lastUpdatedStr}</span>
                  )}
                </div>
              </div>

              {/* Get Recommendations CTA */}
              <button onClick={handleGetRecommendations} disabled={isLoading} className="w-full py-3.5 rounded-xl font-bold text-sm bg-[hsl(160,70%,40%)] text-white hover:bg-[hsl(160,70%,35%)] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-[hsl(160,70%,40%)]/20 flex items-center justify-center gap-2">
                {isLoading ? (
                  <>
                    <FiRefreshCw className="w-4 h-4 animate-spin" />
                    <span className="animate-pulse">Scanning markets...</span>
                  </>
                ) : (
                  <>
                    <HiOutlineLightningBolt className="w-4 h-4" />
                    Get Recommendations
                  </>
                )}
              </button>

              {/* Error */}
              {error && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                  <FiAlertTriangle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              {/* Loading Skeletons */}
              {isLoading && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <SkeletonCard />
                  <SkeletonCard />
                  <SkeletonCard />
                </div>
              )}

              {/* Recommendation Cards */}
              {!isLoading && displayRecommendations.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {displayRecommendations.map((rec, idx) => (
                    <RecommendationCard key={idx} rec={rec} index={idx} expanded={!!expandedCards[idx]} onToggle={() => toggleCard(idx)} />
                  ))}
                </div>
              )}

              {/* Empty state */}
              {!isLoading && !showSample && recommendations.length === 0 && !error && (
                <div className="text-center py-16">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-secondary flex items-center justify-center">
                    <BsGraphUpArrow className="w-7 h-7 text-muted-foreground" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground mb-1">Ready to scan</h3>
                  <p className="text-sm text-muted-foreground max-w-sm mx-auto">Select your market and risk profile, then hit &quot;Get Recommendations&quot; for AI-powered intraday picks.</p>
                </div>
              )}

              {/* Chat Panel */}
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-border flex items-center gap-2">
                  <FiBarChart2 className="w-4 h-4 text-[hsl(160,70%,50%)]" />
                  <span className="text-sm font-semibold">Follow-up Questions</span>
                </div>
                <div className="h-48 overflow-y-auto p-4 space-y-3">
                  {chatMessages.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-6">Ask follow-up questions about the recommendations or market conditions.</p>
                  )}
                  {chatMessages.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-xl px-3.5 py-2.5 text-sm ${msg.role === 'user' ? 'bg-[hsl(160,70%,40%)] text-white' : 'bg-secondary text-secondary-foreground'}`}>
                        {msg.role === 'assistant' ? renderMarkdown(msg.content) : msg.content}
                      </div>
                    </div>
                  ))}
                  {isChatLoading && (
                    <div className="flex justify-start">
                      <div className="bg-secondary rounded-xl px-4 py-3 flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" />
                        <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0.15s' }} />
                        <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0.3s' }} />
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>
                <div className="px-4 py-3 border-t border-border flex gap-2">
                  <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') handleChatSend() }} placeholder="Ask about stocks, setups, or risk..." className="flex-1 bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" disabled={isChatLoading} />
                  <button onClick={handleChatSend} disabled={!chatInput.trim() || isChatLoading} className="px-3 py-2 rounded-lg bg-[hsl(160,70%,40%)] text-white hover:bg-[hsl(160,70%,35%)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                    <FiSend className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <AgentStatusBar activeAgentId={activeAgentId} />
            </div>
          )}

          {/* HISTORY TAB */}
          {activeTab === 'history' && (
            <div className="space-y-5">
              {/* Filter Bar */}
              <div className="bg-card border border-border rounded-xl p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Filters</span>
                  <select value={filterMarket} onChange={(e) => setFilterMarket(e.target.value as any)} className="bg-input border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
                    <option value="All">All Markets</option>
                    <option value="India">India</option>
                    <option value="US">US</option>
                  </select>
                  <select value={filterDirection} onChange={(e) => setFilterDirection(e.target.value as any)} className="bg-input border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
                    <option value="All">All Directions</option>
                    <option value="BUY">BUY</option>
                    <option value="SHORT">SHORT</option>
                  </select>
                  <select value={filterConfidence} onChange={(e) => setFilterConfidence(e.target.value as any)} className="bg-input border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
                    <option value="All">All Confidence</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                  <span className="ml-auto text-[10px] text-muted-foreground">{flatHistoryRecs.length} result{flatHistoryRecs.length !== 1 ? 's' : ''}</span>
                </div>
              </div>

              {/* Recommendations Table */}
              {flatHistoryRecs.length > 0 ? (
                <div className="bg-card border border-border rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-border bg-secondary/50">
                          {[
                            { key: 'date', label: 'Date' },
                            { key: 'stock_name', label: 'Stock' },
                            { key: 'direction', label: 'Direction' },
                            { key: 'entry_price', label: 'Entry' },
                            { key: 'stop_loss', label: 'SL' },
                            { key: 'target_1', label: 'Target 1' },
                            { key: 'target_2', label: 'Target 2' },
                            { key: 'risk_reward_ratio', label: 'R:R' },
                            { key: 'confidence', label: 'Confidence' },
                            { key: 'setup_type', label: 'Setup' }
                          ].map(col => (
                            <th key={col.key} onClick={() => handleSort(col.key)} className="px-3 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground transition-colors whitespace-nowrap select-none">
                              <span className="inline-flex items-center gap-1">
                                {col.label}
                                {sortField === col.key && (sortDir === 'asc' ? <FiChevronUp className="w-3 h-3" /> : <FiChevronDown className="w-3 h-3" />)}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {flatHistoryRecs.map((row, idx) => (
                          <tr key={idx} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                            <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{formatDate(row.date)}</td>
                            <td className="px-3 py-2 whitespace-nowrap font-semibold text-foreground">{row.stock_name}</td>
                            <td className="px-3 py-2 whitespace-nowrap">
                              <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${row.direction === 'BUY' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'}`}>
                                {row.direction === 'BUY' ? <FiTrendingUp className="w-2.5 h-2.5" /> : <FiTrendingDown className="w-2.5 h-2.5" />}
                                {row.direction}
                              </span>
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap">{row.entry_price}</td>
                            <td className="px-3 py-2 whitespace-nowrap">{row.stop_loss}</td>
                            <td className="px-3 py-2 whitespace-nowrap">{row.target_1}</td>
                            <td className="px-3 py-2 whitespace-nowrap">{row.target_2}</td>
                            <td className="px-3 py-2 whitespace-nowrap font-semibold text-[hsl(160,70%,50%)]">{row.risk_reward_ratio}</td>
                            <td className="px-3 py-2 whitespace-nowrap"><ConfidenceBadge confidence={row.confidence} /></td>
                            <td className="px-3 py-2 whitespace-nowrap text-muted-foreground max-w-[150px] truncate">{row.setup_type}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="text-center py-16">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-secondary flex items-center justify-center">
                    <BiHistory className="w-7 h-7 text-muted-foreground" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground mb-1">No recommendations yet</h3>
                  <p className="text-sm text-muted-foreground max-w-sm mx-auto">Head to Dashboard to generate your first picks.</p>
                </div>
              )}

              {/* Analyze Performance CTA */}
              {(history.length > 0 || showSample) && (
                <button onClick={handleAnalyzePerformance} disabled={isAnalyzing} className="w-full py-3 rounded-xl font-bold text-sm bg-[hsl(160,70%,40%)] text-white hover:bg-[hsl(160,70%,35%)] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-[hsl(160,70%,40%)]/20 flex items-center justify-center gap-2">
                  {isAnalyzing ? (
                    <>
                      <FiRefreshCw className="w-4 h-4 animate-spin" />
                      <span className="animate-pulse">Analyzing performance...</span>
                    </>
                  ) : (
                    <>
                      <FiBarChart2 className="w-4 h-4" />
                      Analyze Performance
                    </>
                  )}
                </button>
              )}

              {/* Performance Summary Panel */}
              {displayPerformance && (
                <div className="space-y-4">
                  <div className="bg-card border border-border rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <HiOutlineChartBar className="w-5 h-5 text-[hsl(160,70%,50%)]" />
                      <h3 className="text-base font-bold text-foreground">Performance Analysis</h3>
                      {displayPerformance.performance_rating && (
                        <span className="ml-auto px-3 py-1 text-sm font-bold rounded-full bg-[hsl(160,70%,40%)]/15 text-[hsl(160,70%,50%)] border border-[hsl(160,70%,40%)]/30">{displayPerformance.performance_rating}</span>
                      )}
                    </div>
                    {displayPerformance.executive_summary && (
                      <div className="text-sm text-muted-foreground leading-relaxed">{renderMarkdown(displayPerformance.executive_summary)}</div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-card border border-border rounded-xl p-4 text-center">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Win Rate</p>
                      <p className="text-2xl font-bold text-[hsl(160,70%,50%)]">{displayPerformance.win_rate}</p>
                    </div>
                    <div className="bg-card border border-border rounded-xl p-4 text-center">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Total Recs</p>
                      <p className="text-2xl font-bold text-foreground">{displayPerformance.total_recommendations}</p>
                    </div>
                    <div className="bg-card border border-border rounded-xl p-4 text-center">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Wins / Losses</p>
                      <p className="text-2xl font-bold">
                        <span className="text-emerald-400">{displayPerformance.win_count}</span>
                        <span className="text-muted-foreground mx-1">/</span>
                        <span className="text-red-400">{displayPerformance.loss_count}</span>
                      </p>
                    </div>
                    <div className="bg-card border border-border rounded-xl p-4 text-center">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Avg R:R</p>
                      <p className="text-2xl font-bold text-[hsl(160,70%,50%)]">{displayPerformance.average_rr}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="bg-card border border-border rounded-xl p-4">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Best Setup Type</p>
                      <div className="flex items-center gap-2">
                        <FiCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                        <p className="text-sm font-semibold text-foreground">{displayPerformance.best_setup_type}</p>
                      </div>
                    </div>
                    <div className="bg-card border border-border rounded-xl p-4">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Worst Setup Type</p>
                      <div className="flex items-center gap-2">
                        <FiX className="w-4 h-4 text-red-400 flex-shrink-0" />
                        <p className="text-sm font-semibold text-foreground">{displayPerformance.worst_setup_type}</p>
                      </div>
                    </div>
                  </div>

                  {displayPerformance.direction_analysis && (
                    <div className="bg-card border border-border rounded-xl p-4">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">Direction Analysis</p>
                      <div className="text-sm text-muted-foreground leading-relaxed">{renderMarkdown(displayPerformance.direction_analysis)}</div>
                    </div>
                  )}

                  {displayPerformance.confidence_accuracy && (
                    <div className="bg-card border border-border rounded-xl p-4">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">Confidence Accuracy</p>
                      <div className="text-sm text-muted-foreground leading-relaxed">{renderMarkdown(displayPerformance.confidence_accuracy)}</div>
                    </div>
                  )}

                  {Array.isArray(displayPerformance.top_improvements) && displayPerformance.top_improvements.length > 0 && (
                    <div className="bg-card border border-border rounded-xl p-4">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-3">Top Improvements</p>
                      <ul className="space-y-2">
                        {displayPerformance.top_improvements.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="mt-0.5 w-5 h-5 rounded-full bg-[hsl(160,70%,40%)]/15 text-[hsl(160,70%,50%)] flex items-center justify-center text-[10px] font-bold flex-shrink-0">{idx + 1}</span>
                            <span className="text-sm text-muted-foreground">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {displayPerformance.detailed_insights && (
                    <div className="bg-card border border-border rounded-xl p-4">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">Detailed Insights</p>
                      <div className="text-sm text-muted-foreground leading-relaxed">{renderMarkdown(displayPerformance.detailed_insights)}</div>
                    </div>
                  )}

                  {displayPerformance.streak_data && (
                    <div className="bg-card border border-border rounded-xl p-4">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">Streak Data</p>
                      <div className="text-sm text-muted-foreground leading-relaxed">{renderMarkdown(displayPerformance.streak_data)}</div>
                    </div>
                  )}
                </div>
              )}

              <AgentStatusBar activeAgentId={activeAgentId} />
            </div>
          )}
        </main>
      </div>
    </ErrorBoundary>
  )
}
