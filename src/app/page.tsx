'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouletteStore } from '@/store/roulette-store';
import type { PatternLearningData } from '@/lib/advanced-learning-engine';
import type { DozenScore } from '@/lib/statistical-predictor';
import { getDozen, getDozenLabel, getDozenShortLabel, Dozen } from '@/lib/roulette-engine';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger,
} from '@/components/ui/sheet';
import {
  Target, TrendingUp, AlertTriangle, ShieldCheck,
  RotateCcw, Trash2, Zap, Eye, Hand, Trophy, Flame, Snowflake,
  BarChart3, History, Wallet, CheckCircle2, XCircle,
  Gauge, Brain, Loader2, AlertOctagon, Sun, Moon,
  ArrowUp, ArrowDown, Minus, Save, Bot, User, Dices,
  Database, TrendingDown, ShieldAlert, Sparkles,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';

// ============================================
// STYLE SYSTEM (matching rolov1 theme)
// ============================================
const lightStyles = {
  page: 'bg-gradient-to-br from-slate-50 via-white to-slate-100 text-gray-900',
  header: 'border-gray-200 bg-white/90',
  card: 'bg-white border-gray-200 shadow-sm',
  cardAlt1: 'bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200',
  cardAlt2: 'bg-gradient-to-br from-violet-50 to-purple-50 border-violet-200',
  cardDanger: 'border-red-400 bg-red-50',
  cardNoDanger: 'bg-white border-gray-200 shadow-sm',
  text: 'text-gray-900',
  textMuted: 'text-gray-500',
  textSub: 'text-gray-400',
  textDark: 'text-gray-700',
  border: 'border-gray-200',
  borderLight: 'border-gray-100',
  inputBg: 'bg-gray-50 border-gray-200',
  rowWin: 'bg-emerald-50',
  rowLose: 'bg-red-50',
  dangerBanner: 'bg-red-100 border-red-300',
  tableHeader: 'bg-gray-50',
};

const darkStyles = {
  page: 'bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white',
  header: 'border-white/10 bg-black/40',
  card: 'bg-white/5 border-white/10',
  cardAlt1: 'bg-gradient-to-br from-amber-950/30 to-orange-950/30 border-amber-500/20',
  cardAlt2: 'bg-gradient-to-br from-violet-950/30 to-purple-950/30 border-violet-500/20',
  cardDanger: 'border-red-500/50 bg-red-950/30',
  cardNoDanger: 'border-white/10 bg-white/5',
  text: 'text-white',
  textMuted: 'text-gray-400',
  textSub: 'text-gray-500',
  textDark: 'text-gray-300',
  border: 'border-white/10',
  borderLight: 'border-white/5',
  inputBg: 'bg-black/30 border-white/10',
  rowWin: 'bg-emerald-500/5',
  rowLose: 'bg-red-500/5',
  dangerBanner: 'bg-red-500/20 border-red-500/40',
  tableHeader: 'bg-white/5',
};

function getDozenBg(d: Dozen | 0, isLight: boolean): string {
  if (isLight) {
    switch (d) {
      case 1: return 'bg-red-500 text-white';
      case 2: return 'bg-emerald-500 text-white';
      case 3: return 'bg-violet-500 text-white';
      default: return 'bg-gray-400 text-white';
    }
  }
  switch (d) {
    case 1: return 'bg-red-600 text-white';
    case 2: return 'bg-emerald-600 text-white';
    case 3: return 'bg-violet-600 text-white';
    default: return 'bg-gray-700 text-white';
  }
}

function getDozenBtnColor(num: number, isLight: boolean): string {
  const dozen = getDozen(num);
  if (isLight) {
    switch (dozen) {
      case 1: return 'bg-red-500 hover:bg-red-600 text-white';
      case 2: return 'bg-emerald-500 hover:bg-emerald-600 text-white';
      case 3: return 'bg-violet-500 hover:bg-violet-600 text-white';
      default: return 'bg-gray-400 hover:bg-gray-500 text-white';
    }
  }
  switch (dozen) {
    case 1: return 'bg-red-600 hover:bg-red-700 text-white';
    case 2: return 'bg-emerald-600 hover:bg-emerald-700 text-white';
    case 3: return 'bg-violet-600 hover:bg-violet-700 text-white';
    default: return 'bg-gray-700 hover:bg-gray-800 text-white';
  }
}

function getDozenText(d: Dozen | 0, isLight: boolean): string {
  if (isLight) {
    switch (d) {
      case 1: return 'text-red-600';
      case 2: return 'text-emerald-600';
      case 3: return 'text-violet-600';
      default: return 'text-gray-500';
    }
  }
  switch (d) {
    case 1: return 'text-red-400';
    case 2: return 'text-emerald-400';
    case 3: return 'text-violet-400';
    default: return 'text-gray-400';
  }
}

function getDozenBarBg(d: Dozen | 0): string {
  switch (d) {
    case 1: return 'bg-red-500';
    case 2: return 'bg-emerald-500';
    case 3: return 'bg-violet-500';
    default: return 'bg-gray-400';
  }
}

function getActionGradient(action: string): string {
  switch (action) {
    case 'BET': return 'from-emerald-500 to-green-600';
    case 'STOP': return 'from-red-500 to-rose-600';
    case 'WATCH': return 'from-amber-500 to-orange-600';
    default: return 'from-gray-500 to-gray-600';
  }
}

function getActionIcon(action: string) {
  switch (action) {
    case 'BET': return <Zap className="w-5 h-5" />;
    case 'STOP': return <Hand className="w-5 h-5" />;
    case 'WATCH': return <Eye className="w-5 h-5" />;
    default: return <Target className="w-5 h-5" />;
  }
}

function getConfidenceColor(c: number, isLight: boolean): string {
  if (c >= 75) return isLight ? 'text-emerald-600' : 'text-emerald-400';
  if (c >= 50) return isLight ? 'text-amber-600' : 'text-amber-400';
  return isLight ? 'text-red-600' : 'text-red-400';
}

// ============================================
// MAIN PAGE
// ============================================
export default function RouletteMasterPage() {
  const {
    history, historyEntries, currentPrediction, analysis, winRateStats,
    bankroll, startingBankroll, activePrediction, theme,
    botMode, botAutoConfirm, sessions, currentSessionId,
    isSavingSession, isLoadingSession,
    addSpin, undoLastSpin, clearAll, confirmBet,
    toggleTheme, setBotMode, setBotAutoConfirm,
    saveSession, loadSessions, loadSession, deleteSession,
    globalLearningModel, learningStats, isLearningLoaded, learningSource,
    loadLearningFromHistory, getPatternSummaries,
  } = useRouletteStore();

  const [batchInput, setBatchInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showConfidenceBreakdown, setShowConfidenceBreakdown] = useState(false);
  const [sessionSheetOpen, setSessionSheetOpen] = useState(false);
  const [loadingSessionId, setLoadingSessionId] = useState<string | null>(null);
  const { toast } = useToast();

  const isLight = theme === 'light';
  const s = isLight ? lightStyles : darkStyles;

  useEffect(() => { loadSessions(); }, [loadSessions]);
  useEffect(() => { loadLearningFromHistory(); }, [loadLearningFromHistory]);

  // Batch add
  const handleBatchSubmit = useCallback(async () => {
    const numbers = batchInput.split(/[\n,\s]+/).map(n => parseInt(n.trim(), 10)).filter(n => !isNaN(n) && n >= 0 && n <= 36);
    if (numbers.length === 0) return;
    setIsProcessing(true);
    for (const num of numbers) {
      addSpin(num);
      await new Promise(r => setTimeout(r, 50));
    }
    setBatchInput('');
    setIsProcessing(false);
  }, [batchInput, addSpin]);

  // Save with toast
  const handleSave = useCallback(async () => {
    const ok = await saveSession();
    toast({
      title: ok ? '✅ সেভ হয়েছে!' : '❌ সেভ ব্যর্থ',
      description: ok ? 'সেশনটি সফলভাবে সেভ হয়েছে' : 'আবার চেষ্টা করুন',
    });
  }, [saveSession, toast]);

  // Load with toast + sheet close
  const handleLoad = useCallback(async (id: string) => {
    setLoadingSessionId(id);
    const ok = await loadSession(id);
    toast({
      title: ok ? '✅ লোড হয়েছে!' : '❌ লোড ব্যর্থ',
      description: ok ? 'সেশনটি সফলভাবে লোড হয়েছে' : 'আবার চেষ্টা করুন',
    });
    setLoadingSessionId(null);
    if (ok) setSessionSheetOpen(false);
  }, [loadSession, toast]);

  // Delete with toast
  const handleDelete = useCallback(async (id: string) => {
    const ok = await deleteSession(id);
    toast({ title: ok ? '🗑️ মুছে ফেলা হয়েছে' : '❌ মুছে ফেলা ব্যর্থ' });
  }, [deleteSession, toast]);

  const profitLoss = bankroll - startingBankroll;
  const verified = historyEntries.filter(e => e.isCorrect !== null);
  const yesCount = verified.filter(e => e.isCorrect === true).length;
  const noCount = verified.filter(e => e.isCorrect === false).length;
  const currentTotal = historyEntries.length > 0
    ? historyEntries[historyEntries.length - 1].totalNumber
    : 0;

  return (
    <div className={`min-h-screen flex flex-col ${s.page} transition-colors duration-200`}>
      {/* ===== HEADER ===== */}
      <header className={`border-b ${s.header} backdrop-blur-xl sticky top-0 z-50`}>
        <div className="max-w-7xl mx-auto px-3 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center">
              <Target className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold">Roulette Master Pro</h1>
              <p className="text-[9px] text-gray-400">AI Ensemble Prediction v4</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {analysis?.dangerDozen.isDanger && (
              <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }}
                className={`flex items-center gap-1 ${s.dangerBanner} rounded-md px-2 py-1`}>
                <AlertOctagon className="w-3 h-3 text-red-500 animate-pulse" />
                <span className="text-[10px] text-red-500 font-bold">Danger: {getDozenShortLabel(analysis.dangerDozen.dozen!)} ({analysis.dangerDozen.count}x)</span>
              </motion.div>
            )}
            {historyEntries.length > 0 && (
              <div className={`flex items-center gap-1.5 rounded-md px-2 py-1 ${isLight ? 'bg-gray-100' : 'bg-white/5'}`}>
                <BarChart3 className="w-3 h-3 text-amber-500" />
                <span className="text-[10px] font-bold">
                  টোটাল: <span className={currentTotal > 0 ? 'text-emerald-600' : currentTotal < 0 ? 'text-red-600' : ''}>{currentTotal > 0 ? '+' : ''}{currentTotal}</span>
                </span>
              </div>
            )}
            <div className={`flex items-center gap-1.5 rounded-md px-2 py-1 ${isLight ? 'bg-gray-100' : 'bg-white/5'}`}>
              <Wallet className="w-3 h-3 text-amber-500" />
              <span className="text-[10px] font-bold">৳{bankroll} <span className={profitLoss >= 0 ? 'text-emerald-500' : 'text-red-500'}>{profitLoss >= 0 ? '+' : ''}{profitLoss}</span></span>
            </div>
            {isLearningLoaded && learningStats && learningStats.totalDataPoints > 0 && (
              <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }}
                className={`flex items-center gap-1 rounded-md px-2 py-1 ${isLight ? 'bg-purple-50' : 'bg-purple-500/10'}`}>
                <Brain className="w-3 h-3 text-purple-500" />
                <span className="text-[10px] font-bold text-purple-500">
                  AI: {learningStats.totalDataPoints} ডেটা
                </span>
              </motion.div>
            )}
            {winRateStats.totalBets > 0 && (
              <div className={`flex items-center gap-1 rounded-md px-2 py-1 ${isLight ? 'bg-gray-100' : 'bg-white/5'}`}>
                <Trophy className="w-3 h-3 text-amber-500" />
                <span className="text-[10px] font-bold">{winRateStats.winRate}%</span>
              </div>
            )}
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={toggleTheme}>
              {isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={undoLastSpin} disabled={history.length === 0}>
              <RotateCcw className="w-3.5 h-3.5" />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7" disabled={history.length === 0}>
                  <Trash2 className="w-3.5 h-3.5 text-red-400" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>সব মুছে ফেলবেন?</AlertDialogTitle>
                  <AlertDialogDescription>সমস্ত ডাটা মুছে যাবে।</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>না</AlertDialogCancel>
                  <AlertDialogAction onClick={clearAll}>হ্যাঁ</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Button variant="ghost" size="sm" onClick={handleSave} disabled={isSavingSession || !history.length} className="gap-1 h-7 text-[10px]">
              {isSavingSession ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
              সেভ
            </Button>
          </div>
        </div>
      </header>

      {/* ===== MAIN ===== */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-3 py-4 space-y-4">

        {/* ===== PREDICTION PANEL ===== */}
        <AnimatePresence mode="wait">
          {currentPrediction && (
            <motion.div key={currentPrediction.action + currentPrediction.confidence}
              initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
              <Card className={`border-2 overflow-hidden relative z-10 ${
                currentPrediction.action === 'BET' ? 'border-emerald-500/50' :
                currentPrediction.action === 'STOP' ? 'border-red-500/50' : 'border-amber-500/50'
              } ${isLight ? (
                currentPrediction.action === 'BET' ? 'bg-emerald-50' :
                currentPrediction.action === 'STOP' ? 'bg-red-50' : 'bg-amber-50'
              ) : (
                currentPrediction.action === 'BET' ? 'bg-emerald-950/20' :
                currentPrediction.action === 'STOP' ? 'bg-red-950/20' : 'bg-amber-950/20'
              )}`}>
                <CardContent className="p-3">
                  <div className="flex flex-wrap gap-3 items-center">
                    {/* Action Badge */}
                    <div className={`flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r ${getActionGradient(currentPrediction.action)} text-white shadow`}>
                      {getActionIcon(currentPrediction.action)}
                      <div>
                        <p className="text-lg font-black">{currentPrediction.action}</p>
                        <p className="text-[9px] opacity-80">
                          {currentPrediction.action === 'BET' ? 'বেট করুন!' : currentPrediction.action === 'STOP' ? 'বেট না!' : 'সতর্ক'}
                        </p>
                      </div>
                    </div>

                    {/* Confidence */}
                    <div className="flex-1 min-w-[140px] space-y-1">
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] ${s.textMuted} flex items-center gap-1`}>
                          <Gauge className="w-3 h-3" /> কনফিডেন্স
                        </span>
                        <div className="flex items-center gap-1">
                          <span className={`text-lg font-black ${getConfidenceColor(currentPrediction.confidence, isLight)}`}>
                            {currentPrediction.confidence}%
                          </span>
                          {botAutoConfirm && currentPrediction.confidence >= 76 && currentPrediction.confidence <= 95 && currentPrediction.action === 'BET' && (
                            <Badge className="bg-green-500/20 text-green-600 border-green-500/30 text-[9px]">🤖 অটো</Badge>
                          )}
                        </div>
                      </div>
                      <div className={`h-2.5 rounded-full overflow-hidden ${isLight ? 'bg-gray-200' : 'bg-gray-800'}`}>
                        <motion.div className={`h-full rounded-full ${
                          currentPrediction.confidence >= 75 ? 'bg-emerald-500' :
                          currentPrediction.confidence >= 50 ? 'bg-amber-500' : 'bg-red-500'
                        }`} initial={{ width: 0 }} animate={{ width: `${currentPrediction.confidence}%` }} />
                      </div>
                    </div>

                    {/* Recommended Dozens */}
                    {currentPrediction.recommendedDozens.length > 0 && (
                      <div className="flex gap-1">
                        {currentPrediction.recommendedDozens.map(d => (
                          <Badge key={d} className={`${getDozenBg(d, isLight)} px-2 py-0.5 text-[10px] font-bold`}>
                            {getDozenLabel(d)}
                          </Badge>
                        ))}
                      </div>
                    )}

                    {/* Bet Size & Risk */}
                    {currentPrediction.action === 'BET' && (
                      <div className="text-center">
                        <p className="text-[9px] text-gray-400">বেট</p>
                        <p className="text-base font-bold text-amber-500">{currentPrediction.suggestedBetSize}x</p>
                        <Badge variant="outline" className={`text-[9px] ${currentPrediction.riskLevel === 'LOW' ? 'border-emerald-500 text-emerald-500' : currentPrediction.riskLevel === 'MEDIUM' ? 'border-amber-500 text-amber-500' : 'border-red-500 text-red-500'}`}>
                          {currentPrediction.riskLevel}
                        </Badge>
                      </div>
                    )}

                    {/* Confirm Button (human mode or no auto-confirm) */}
                    {currentPrediction.action === 'BET' && !activePrediction && (!botMode || !botAutoConfirm) && (
                      <Button onClick={() => confirmBet('human')} className="bg-gradient-to-r from-emerald-500 to-green-600 text-white font-bold px-3 h-8" size="sm">
                        <Zap className="w-3 h-3 mr-1" /> কনফার্ম
                      </Button>
                    )}
                  </div>

                  {/* Active Bet Banner */}
                  {activePrediction && (
                    <div className={`mt-2 rounded-lg px-3 py-1.5 flex items-center gap-2 ${isLight ? 'bg-amber-50 border border-amber-300' : 'bg-amber-500/10 border border-amber-500/30'}`}>
                      <div className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
                      <span className="text-amber-500 text-[11px] font-medium">
                        সক্রিয় বেট: {activePrediction.predictedDozens.map(d => getDozenLabel(d)).join(' + ')}
                        {historyEntries.length > 0 && historyEntries[historyEntries.length - 1].confirmedBy && (
                          <span className="ml-2">
                            {historyEntries[historyEntries.length - 1].confirmedBy === 'bot' ? '(🤖 বট)' : '(👤 হিউম্যান)'}
                          </span>
                        )}
                      </span>
                    </div>
                  )}

                  {/* Reasoning Breakdown */}
                  {currentPrediction.reasoning.length > 0 && (
                    <div className={`mt-2 pt-2 border-t ${s.borderLight}`}>
                      <button onClick={() => setShowConfidenceBreakdown(!showConfidenceBreakdown)}
                        className={`flex items-center gap-1 text-[10px] ${s.textMuted} mb-1`}>
                        <Eye className="w-3 h-3" /> ব্যাখ্যা {showConfidenceBreakdown ? '▲' : '▼'}
                      </button>
                      <AnimatePresence>
                        {showConfidenceBreakdown && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden">
                            <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                              {currentPrediction.reasoning.map((r, i) => (
                                <p key={i} className={`text-[10px] ${s.textMuted}`}>
                                  <span className="text-amber-500">•</span> {r}
                                </p>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ===== CONTROLS BAR: Bot Mode + Sessions ===== */}
        <Card className={`${s.card} relative z-10`}>
          <CardContent className="p-3">
            <div className="flex flex-wrap items-center gap-4">
              {/* Bot Mode */}
              <div className="flex items-center gap-2">
                <Bot className={`w-4 h-4 ${botMode ? 'text-emerald-500' : 'text-gray-400'}`} />
                <span className="text-xs font-semibold">বট মোড</span>
                <Switch checked={botMode} onCheckedChange={setBotMode} className="data-[state=checked]:bg-emerald-500" />
              </div>
              {/* Auto Confirm */}
              <div className="flex items-center gap-2">
                <Zap className={`w-4 h-4 ${botAutoConfirm ? 'text-orange-500' : 'text-gray-400'}`} />
                <span className="text-xs font-semibold">অটো কনফার্ম (৭৬%-৯৫%)</span>
                <Switch checked={botAutoConfirm} onCheckedChange={setBotAutoConfirm} className="data-[state=checked]:bg-orange-500" />
              </div>
              <div className="flex-1" />
              {/* Session History */}
              <Sheet open={sessionSheetOpen} onOpenChange={setSessionSheetOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1 text-[10px] h-7">
                    <History className="w-3 h-3" />
                    সেশন ইতিহাস ({sessions.length})
                  </Button>
                </SheetTrigger>
                <SheetContent className={`w-full sm:max-w-md ${isLight ? 'bg-white' : 'bg-gray-900'}`}>
                  <SheetHeader>
                    <SheetTitle className="flex items-center gap-2 text-base">
                      <History className="w-4 h-4 text-amber-500" /> সেশন ইতিহাস
                    </SheetTitle>
                    <SheetDescription className="text-xs">সেভ করা সেশন লোড বা মুছুন</SheetDescription>
                  </SheetHeader>
                  <div className="mt-4 space-y-2 max-h-[70vh] overflow-y-auto pr-1">
                    {sessions.length === 0 ? (
                      <p className={`text-center text-sm py-8 ${s.textSub}`}>কোনো সেশন নেই</p>
                    ) : (
                      sessions.map(session => (
                        <div key={session.id} className={`rounded-lg p-3 border transition-colors ${
                          session.id === currentSessionId
                            ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-700'
                            : s.card
                        }`}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-sm truncate">{session.session_name}</p>
                              <p className={`text-[10px] mt-0.5 ${s.textMuted}`}>
                                📅 {new Date(session.created_at).toLocaleDateString('bn-BD')} &middot; 🎰 {session.total_spins} স্পিন &middot; 🏆 {session.win_rate_stats?.winRate || 0}%
                              </p>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <Button size="sm" variant="outline" className="h-7 text-[10px] gap-1"
                                disabled={loadingSessionId === session.id}
                                onClick={() => handleLoad(session.id)}>
                                {loadingSessionId === session.id ? <Loader2 className="w-3 animate-spin" /> : <Eye className="w-3" />}
                                লোড
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button size="sm" variant="outline" className="h-7 text-[10px] text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30">
                                    <Trash2 className="w-3" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>মুছে ফেলবেন?</AlertDialogTitle>
                                    <AlertDialogDescription>{session.session_name}</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>বাতিল</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDelete(session.id)} className="bg-red-500 text-white">মুছুন</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                          {session.id === currentSessionId && (
                            <Badge className="mt-1.5 text-[9px] bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-400">📌 বর্তমান সেশন</Badge>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </CardContent>
        </Card>

        {/* ===== GRID LAYOUT ===== */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* ===== LEFT COLUMN ===== */}
          <div className="lg:col-span-2 space-y-4">

            {/* Number Grid */}
            <Card className={`${s.card} relative z-10`}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-amber-500" /> নম্বর সিলেক্ট
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-3 mb-2">
                  <div className="flex items-center gap-1 text-[9px]"><div className="w-2 h-2 rounded bg-red-500" /> 1st (1-12)</div>
                  <div className="flex items-center gap-1 text-[9px]"><div className="w-2 h-2 rounded bg-emerald-500" /> 2nd (13-24)</div>
                  <div className="flex items-center gap-1 text-[9px]"><div className="w-2 h-2 rounded bg-violet-500" /> 3rd (25-36)</div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {[0, ...Array.from({ length: 36 }, (_, i) => i + 1)].map(num => (
                    <motion.button key={num} whileTap={{ scale: 0.9 }} onClick={() => addSpin(num)}
                      className={`w-9 h-9 rounded-md font-bold text-[11px] shadow-sm hover:shadow ${getDozenBtnColor(num, isLight)}`}>
                      {num}
                    </motion.button>
                  ))}
                </div>
                <div className={`mt-2 pt-2 border-t ${s.borderLight}`}>
                  <div className="flex gap-1.5">
                    <Textarea placeholder="5, 14, 23..." value={batchInput} onChange={e => setBatchInput(e.target.value)}
                      className={`${s.inputBg} min-h-[36px] text-[11px]`} rows={1}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleBatchSubmit(); } }} />
                    <Button onClick={handleBatchSubmit} disabled={isProcessing || !batchInput.trim()}
                      className="bg-amber-500 hover:bg-amber-600 text-black font-bold self-end h-8" size="sm">
                      {isProcessing ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                      {isProcessing ? '...' : 'Add'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Spin History */}
            <Card className={`${s.card} relative z-10`}>
              <CardHeader className="pb-1">
                <CardTitle className="text-sm flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-amber-500" /> স্পিন
                  <Badge variant="outline" className="text-[9px]">{history.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {history.length === 0 ? (
                  <p className={`${s.textSub} text-center py-4 text-xs`}>নম্বর সিলেক্ট করুন</p>
                ) : (
                  <ScrollArea className="max-h-28">
                    <div className="flex flex-wrap gap-1">
                      {history.map((num, i) => (
                        <div key={i} className={`w-8 h-8 rounded-md flex items-center justify-center font-bold text-[10px] text-white shadow-sm ${getDozenBg(getDozen(num), isLight)} ${i === 0 ? 'ring-2 ring-amber-400' : ''}`}>
                          {num}
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>

            {/* ===== RESULT HISTORY TABLE ===== */}
            <Card className={`${s.card} relative z-10 overflow-hidden`}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm flex items-center gap-1.5">
                    <BarChart3 className="w-3.5 h-3.5 text-amber-500" /> ফলাফলের ইতিহাস
                    <Badge variant="outline" className="text-[9px]">সর্বমোট: {verified.length}</Badge>
                  </CardTitle>
                  <div className="flex gap-1.5">
                    <Badge className="bg-emerald-500/20 text-emerald-600 border-emerald-500/30 text-[9px]">
                      <CheckCircle2 className="w-2.5 h-2.5 mr-0.5" /> YES: {yesCount}
                    </Badge>
                    <Badge className="bg-red-500/20 text-red-600 border-red-500/30 text-[9px]">
                      <XCircle className="w-2.5 h-2.5 mr-0.5" /> NO: {noCount}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-2 overflow-hidden">
                {verified.length === 0 ? (
                  <p className={`${s.textSub} text-center py-6 text-xs`}>৬টি নম্বর সিলেক্ট করুন</p>
                ) : (
                  <div className="overflow-auto max-h-[420px] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full">
                    <table className="w-full text-[11px] border-collapse">
                      <thead className="sticky top-0 z-10">
                        <tr className={`${s.tableHeader} border-b ${s.border} ${s.textMuted}`}>
                          <th className="py-2 px-1.5 text-left font-semibold w-8">#</th>
                          <th className="py-2 px-1.5 text-left font-semibold">ফলাফল</th>
                          <th className="py-2 px-1.5 text-center font-semibold w-12">ট্রিগার</th>
                          <th className="py-2 px-1.5 text-center font-semibold w-12">টোটাল</th>
                          <th className="py-2 px-1.5 text-left font-semibold">ব্যাখ্যা</th>
                          <th className="py-2 px-1.5 text-center font-semibold w-12">কনফার্ম</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...verified].reverse().map((entry, idx) => (
                          <tr key={`${entry.uniqueId}-${idx}`} className={`border-b ${s.borderLight} transition-colors ${
                            entry.isCorrect === true ? s.rowWin : entry.isCorrect === false ? s.rowLose : ''
                          }`}>
                            <td className="py-2 px-1.5 font-bold text-gray-500">{entry.uniqueId}</td>
                            <td className="py-2 px-1.5">
                              <div className="flex items-center gap-1.5">
                                {entry.isCorrect === true && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                                {entry.isCorrect === false && <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />}
                                <span className={`font-semibold ${
                                  entry.patternCode === 'beem' ? 'text-amber-600' :
                                  entry.isCorrect === true ? 'text-emerald-600' :
                                  entry.isCorrect === false ? 'text-red-600' : s.textDark
                                }`}>
                                  {entry.result}
                                </span>
                              </div>
                            </td>
                            <td className="py-2 px-1.5 text-center">
                              <span className={`inline-flex items-center justify-center w-7 h-7 rounded text-[10px] font-bold shadow-sm ${getDozenBg(getDozen(entry.triggerNumber), isLight)}`}>
                                {entry.triggerNumber}
                              </span>
                            </td>
                            <td className="py-2 px-1.5 text-center">
                              <span className={`font-bold text-sm ${
                                entry.totalNumber > 0 ? 'text-emerald-600' :
                                entry.totalNumber < 0 ? 'text-red-600' : s.textMuted
                              }`}>
                                {entry.totalNumber > 0 ? '+' : ''}{entry.totalNumber}
                              </span>
                            </td>
                            <td className="py-2 px-1.5 max-w-[200px]">
                              {entry.explanation ? (
                                <span className={`text-[10px] leading-tight ${
                                  entry.isCorrect === true ? 'text-emerald-700' :
                                  entry.isCorrect === false ? 'text-red-700' : s.textMuted
                                }`}>
                                  {entry.explanation}
                                </span>
                              ) : null}
                            </td>
                            <td className="py-2 px-1.5 text-center">
                              {entry.confirmedBy === 'bot' ? (
                                <span className="text-[10px] font-medium text-emerald-600">🤖</span>
                              ) : entry.confirmedBy === 'human' ? (
                                <span className="text-[10px] font-medium text-violet-600">👤</span>
                              ) : (
                                <span className="text-[10px] text-gray-400">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* ===== RIGHT COLUMN ===== */}
          <div className="space-y-4">

            {/* Total System Card */}
            {historyEntries.length > 0 && (
              <Card className={`${s.card} relative z-10`}>
                <CardHeader className="pb-1">
                  <CardTitle className="text-sm flex items-center gap-1.5">
                    <BarChart3 className="w-3.5 h-3.5 text-amber-500" /> টোটাল সিস্টেম
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-center gap-4">
                    <div className={`text-center rounded-lg px-4 py-2 ${isLight ? 'bg-gray-50' : 'bg-white/5'}`}>
                      <p className={`text-3xl font-black ${currentTotal > 0 ? 'text-emerald-600' : currentTotal < 0 ? 'text-red-600' : 'text-gray-400'}`}>
                        {currentTotal > 0 ? '+' : ''}{currentTotal}
                      </p>
                      <p className={`text-[9px] ${s.textMuted}`}>চলমান টোটাল</p>
                    </div>
                    <div className="space-y-1 text-[9px]">
                      <div className="flex items-center gap-1 text-emerald-600">
                        <ArrowUp className="w-3 h-3" /> WIN = <span className="font-bold">+১</span>
                      </div>
                      <div className="flex items-center gap-1 text-red-600">
                        <ArrowDown className="w-3 h-3" /> LOSS = <span className="font-bold">-২</span>
                      </div>
                      <div className="flex items-center gap-1 text-gray-400">
                        <Minus className="w-3 h-3" /> অপেক্ষমান = <span className="font-bold">০</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Danger Dozen */}
            <Card className={`${analysis?.dangerDozen.isDanger ? s.cardDanger : s.cardNoDanger} relative z-10`}>
              <CardHeader className="pb-1">
                <CardTitle className="text-sm flex items-center gap-1.5">
                  <AlertOctagon className={`w-3.5 h-3.5 ${analysis?.dangerDozen.isDanger ? 'text-red-500 animate-pulse' : s.textSub}`} /> Danger Dozen
                </CardTitle>
              </CardHeader>
              <CardContent>
                {analysis?.dangerDozen.dozen ? (
                  <div className="flex items-center gap-2">
                    <div className={`w-9 h-9 rounded-lg ${getDozenBg(analysis.dangerDozen.dozen, isLight)} flex items-center justify-center text-white font-bold text-xs`}>
                      D{analysis.dangerDozen.dozen}
                    </div>
                    <div>
                      <p className="text-base font-black">{analysis.dangerDozen.count}x</p>
                      <p className={`text-[9px] ${s.textMuted}`}>{getDozenLabel(analysis.dangerDozen.dozen)}</p>
                    </div>
                    {analysis.dangerDozen.isDanger && (
                      <Badge className="bg-red-500/20 text-red-500 text-[9px] ml-auto">
                        <AlertTriangle className="w-2.5 h-2.5 mr-0.5" /> DANGER
                      </Badge>
                    )}
                  </div>
                ) : <p className={`text-xs ${s.textSub}`}>কোনো ডেঞ্জার নেই</p>}
              </CardContent>
            </Card>

            {/* AI Dozen Scores */}
            {currentPrediction && currentPrediction.dozenScores && currentPrediction.dozenScores.length > 0 && (
              <Card className={`${s.card} relative z-10`}>
                <CardHeader className="pb-1">
                  <CardTitle className="text-sm flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-violet-500" /> AI ডজন স্কোর
                    <Badge className={`text-[9px] ${isLight ? 'bg-violet-50 text-violet-600 border-violet-200' : 'bg-violet-500/10 text-violet-400 border-violet-500/20'}`}>
                      এনসেম্বল
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {/* AI Override Warning */}
                  {currentPrediction.ensemblePrediction?.overridePattern && (
                    <div className={`rounded-lg px-2.5 py-1.5 flex items-center gap-2 ${
                      isLight ? 'bg-violet-50 border border-violet-200' : 'bg-violet-500/10 border border-violet-500/20'
                    }`}>
                      <Sparkles className="w-3.5 h-3.5 text-violet-500" />
                      <span className="text-[10px] text-violet-600 font-medium">
                        AI প্যাটার্ন ওভাররাইড করেছে!
                      </span>
                    </div>
                  )}
                  {/* Score Bars */}
                  {currentPrediction.dozenScores.map((score: DozenScore) => {
                    const isRecommended = currentPrediction.recommendedDozens.includes(score.dozen as Dozen);
                    const isPrimary = currentPrediction.ensemblePrediction?.primaryDozen === score.dozen;
                    return (
                      <div key={score.dozen} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <div className={`w-3.5 h-3.5 rounded ${getDozenBg(score.dozen as Dozen, isLight)} flex items-center justify-center text-white text-[8px] font-bold`}>
                              {score.dozen}
                            </div>
                            <span className={`text-[10px] font-bold ${getDozenText(score.dozen as Dozen, isLight)}`}>
                              {getDozenLabel(score.dozen as Dozen)}
                            </span>
                            {isPrimary && (
                              <Badge className="bg-violet-500/20 text-violet-600 text-[8px] px-1 py-0">🏆 TOP</Badge>
                            )}
                            {isRecommended && !isPrimary && (
                              <Badge className="bg-emerald-500/15 text-emerald-600 text-[8px] px-1 py-0">✓</Badge>
                            )}
                          </div>
                          <span className={`text-xs font-black ${
                            score.totalScore >= 60 ? 'text-emerald-500' :
                            score.totalScore >= 40 ? 'text-amber-500' : 'text-red-400'
                          }`}>
                            {Math.round(score.totalScore)}
                          </span>
                        </div>
                        {/* Main Score Bar */}
                        <div className={`h-2 rounded-full overflow-hidden ${isLight ? 'bg-gray-200' : 'bg-gray-800'}`}>
                          <motion.div
                            className={`h-full rounded-full ${getDozenBarBg(score.dozen as Dozen)}`}
                            initial={{ width: 0 }}
                            animate={{ width: `${score.totalScore}%` }}
                          />
                        </div>
                        {/* Score Breakdown Mini */}
                        <div className="flex gap-1 flex-wrap">
                          {score.patternScore > 0 && (
                            <span className={`text-[8px] px-1 rounded ${isLight ? 'bg-emerald-50 text-emerald-600' : 'bg-emerald-500/10 text-emerald-400'}`}>
                              প্যাটার্ন:{Math.round(score.patternScore)}
                            </span>
                          )}
                          {score.frequencyScore > 0 && (
                            <span className={`text-[8px] px-1 rounded ${isLight ? 'bg-blue-50 text-blue-600' : 'bg-blue-500/10 text-blue-400'}`}>
                              ফ্রিকোয়েন্সি:{Math.round(score.frequencyScore)}
                            </span>
                          )}
                          {score.markovScore > 0 && (
                            <span className={`text-[8px] px-1 rounded ${isLight ? 'bg-purple-50 text-purple-600' : 'bg-purple-500/10 text-purple-400'}`}>
                              Markov:{Math.round(score.markovScore)}
                            </span>
                          )}
                          {score.gapScore > 0 && (
                            <span className={`text-[8px] px-1 rounded ${isLight ? 'bg-amber-50 text-amber-600' : 'bg-amber-500/10 text-amber-400'}`}>
                              গ্যাপ:{Math.round(score.gapScore)}
                            </span>
                          )}
                          {score.hotColdScore > 0 && (
                            <span className={`text-[8px] px-1 rounded ${isLight ? 'bg-orange-50 text-orange-600' : 'bg-orange-500/10 text-orange-400'}`}>
                              হট/কোল্ড:{Math.round(score.hotColdScore)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {/* Legend */}
                  <div className={`pt-1 border-t ${s.borderLight}`}>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[8px] text-gray-400">
                      <span>প্যাটার্ন(40) + ফ্রিকোয়েন্সি(25) + Markov(20) + গ্যাপ(10) + হট/কোল্ড(5) = 100</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* AI Learning Brain */}
            {isLearningLoaded && learningStats && (
              <Card className={`${s.card} relative z-10`}>
                <CardHeader className="pb-1">
                  <CardTitle className="text-sm flex items-center gap-1.5">
                    <Brain className="w-3.5 h-3.5 text-purple-500" /> AI লার্নিং ব্রেইন
                    <Badge className={`text-[9px] ${
                      learningSource === 'history_plus_live' ? 'bg-emerald-500/20 text-emerald-600 border-emerald-500/30' :
                      learningSource === 'history_only' ? 'bg-amber-500/20 text-amber-600 border-amber-500/30' :
                      'bg-gray-500/20 text-gray-500 border-gray-500/30'
                    }`}>
                      {learningSource === 'history_plus_live' ? '🔄 লাইভ' : learningSource === 'history_only' ? '📚 ইতিহাস' : '⏳ লোডিং'}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {/* Model Stats */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className={`rounded-lg p-2 text-center ${isLight ? 'bg-purple-50' : 'bg-purple-500/10'}`}>
                      <p className="text-base font-black text-purple-500">{learningStats.totalDataPoints}</p>
                      <p className="text-[9px] text-gray-500">মোট ডেটা</p>
                    </div>
                    <div className={`rounded-lg p-2 text-center ${isLight ? 'bg-amber-50' : 'bg-amber-500/10'}`}>
                      <p className="text-base font-black text-amber-500">{learningStats.significantPatterns}</p>
                      <p className="text-[9px] text-gray-500">তাৎপর্যপূর্ণ</p>
                    </div>
                  </div>

                  {/* Strong Bet Patterns */}
                  {learningStats.strongBetPatterns.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-semibold text-emerald-600 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> শক্তিশালী বেট প্যাটার্ন
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {learningStats.strongBetPatterns.map(code => (
                          <Badge key={code} className="bg-emerald-500/20 text-emerald-600 border-emerald-500/30 text-[10px]">{code}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Avoid Patterns */}
                  {learningStats.avoidPatterns.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-semibold text-red-600 flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3" /> এড়িয়ে চলুন
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {learningStats.avoidPatterns.map(code => (
                          <Badge key={code} className="bg-red-500/20 text-red-600 border-red-500/30 text-[10px]">{code}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Pattern Details Table */}
                  {globalLearningModel.size > 0 && (
                    <div className="overflow-auto max-h-48 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full">
                      <table className="w-full text-[10px] border-collapse">
                        <thead>
                          <tr className={`${s.tableHeader} border-b ${s.border}`}>
                            <th className="py-1 px-1 text-left">প্যাটার্ন</th>
                            <th className="py-1 px-1 text-center">ডেটা</th>
                            <th className="py-1 px-1 text-center">EMA%</th>
                            <th className="py-1 px-1 text-center">ট্রেন্ড</th>
                            <th className="py-1 px-1 text-center">সুপারিশ</th>
                          </tr>
                        </thead>
                        <tbody>
                          {getPatternSummaries().map(d => (
                            <tr key={d.patternCode} className={`border-b ${s.borderLight}`}>
                              <td className="py-1 px-1 font-bold text-amber-600">{d.patternCode}</td>
                              <td className="py-1 px-1 text-center">
                                <span className={d.isStatisticallySignificant ? 'text-emerald-600' : 'text-gray-400'}>
                                  {d.totalAppearances}
                                </span>
                              </td>
                              <td className="py-1 px-1 text-center">
                                <span className={d.emaWinRate >= 60 ? 'text-emerald-600 font-bold' : d.emaWinRate <= 40 ? 'text-red-600 font-bold' : ''}>
                                  {Math.round(d.emaWinRate)}%
                                </span>
                              </td>
                              <td className="py-1 px-1 text-center">
                                {d.trend === 'improving' && <TrendingUp className="w-3 h-3 text-emerald-500 mx-auto" />}
                                {d.trend === 'declining' && <TrendingDown className="w-3 h-3 text-red-500 mx-auto" />}
                                {d.trend === 'stable' && <Minus className="w-3 h-3 text-gray-400 mx-auto" />}
                              </td>
                              <td className="py-1 px-1 text-center">
                                <span className={
                                  d.recommendation === 'strong_bet' ? 'text-emerald-600 font-bold' :
                                  d.recommendation === 'avoid' ? 'text-red-600 font-bold' :
                                  d.recommendation === 'cautious_bet' ? 'text-amber-600' : 'text-gray-400'
                                }>
                                  {d.recommendation === 'strong_bet' ? '✅ বেট' :
                                   d.recommendation === 'avoid' ? '❌ বন্ধ' :
                                   d.recommendation === 'cautious_bet' ? '⚠️ সতর্ক' : '—'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {learningStats.totalDataPoints === 0 && (
                    <p className="text-[10px] text-gray-400 text-center py-2">
                      আরও সেশন সেভ করুন — AI স্বয়ংক্রিয়ভাবে শিখবে
                    </p>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Dozen Stats */}
            <Card className={`${s.card} relative z-10`}>
              <CardHeader className="pb-1">
                <CardTitle className="text-sm flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5 text-amber-500" /> ডজন স্ট্যাটস
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {analysis ? ([1, 2, 3] as Dozen[]).map(d => {
                  const stat = analysis.dozenStats.find(st => st.dozen === d);
                  if (!stat) return null;
                  return (
                    <div key={d} className="space-y-0.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          <div className={`w-2 h-2 rounded ${getDozenBarBg(d)}`} />
                          <span className={`text-[10px] font-medium ${getDozenText(d, isLight)}`}>{getDozenLabel(d)}</span>
                          {analysis.hotDozens.includes(d) && <Flame className="w-2.5 h-2.5 text-orange-500" />}
                          {analysis.coldDozens.includes(d) && <Snowflake className="w-2.5 h-2.5 text-cyan-500" />}
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] font-bold">{stat.percentage}%</span>
                          <Badge variant="outline" className="text-[8px] px-1 py-0">গ্যাপ:{stat.gap}</Badge>
                        </div>
                      </div>
                      <div className={`h-1.5 rounded-full overflow-hidden ${isLight ? 'bg-gray-200' : 'bg-gray-800'}`}>
                        <motion.div className={`h-full rounded-full ${getDozenBarBg(d)}`}
                          initial={{ width: 0 }} animate={{ width: `${stat.percentage}%` }} />
                      </div>
                    </div>
                  );
                }) : <p className={`text-xs ${s.textSub} text-center py-2`}>ডাটা দরকার</p>}
              </CardContent>
            </Card>

            {/* Streak */}
            {analysis && (
              <Card className={`${s.card} relative z-10`}>
                <CardHeader className="pb-1">
                  <CardTitle className="text-sm flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-amber-500" /> স্ট্রিক
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {analysis.currentStreak.dozen !== 0 ? (
                    <div className="flex items-center gap-2">
                      <div className={`w-9 h-9 rounded-lg ${getDozenBg(analysis.currentStreak.dozen as Dozen, isLight)} flex items-center justify-center text-white font-bold text-xs`}>
                        D{analysis.currentStreak.dozen}
                      </div>
                      <div>
                        <p className="text-lg font-black">{analysis.currentStreak.length}x</p>
                        <p className={`text-[9px] ${s.textMuted}`}>{getDozenLabel(analysis.currentStreak.dozen as Dozen)}</p>
                      </div>
                      {analysis.currentStreak.length >= 4 && (
                        <Badge className="bg-orange-500/20 text-orange-500 text-[9px] ml-auto">
                          <AlertTriangle className="w-2.5 h-2.5 mr-0.5" /> রিভার্সাল!
                        </Badge>
                      )}
                    </div>
                  ) : <p className={`text-xs ${s.textSub}`}>স্ট্রিক নেই</p>}
                </CardContent>
              </Card>
            )}

            {/* Win Stats */}
            {winRateStats.totalBets > 0 && (
              <Card className={`${s.card} relative z-10`}>
                <CardHeader className="pb-1">
                  <CardTitle className="text-sm flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-amber-500" /> জেতার হার
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-2">
                    <div className={`rounded-md p-2 text-center ${isLight ? 'bg-gray-50' : 'bg-white/5'}`}>
                      <p className="text-base font-black text-emerald-500">{winRateStats.winRate}%</p>
                      <p className={`text-[9px] ${s.textMuted}`}>সামগ্রিক</p>
                    </div>
                    <div className={`rounded-md p-2 text-center ${isLight ? 'bg-gray-50' : 'bg-white/5'}`}>
                      <p className="text-base font-black text-amber-500">{winRateStats.last10WinRate}%</p>
                      <p className={`text-[9px] ${s.textMuted}`}>শেষ ১০</p>
                    </div>
                  </div>
                  <div className={`flex justify-between text-[9px] ${s.textMuted} pt-1.5 mt-1.5 border-t ${s.borderLight}`}>
                    <span>মোট: {winRateStats.totalBets}</span>
                    <span>জয়: {winRateStats.totalWins}</span>
                    <span>হার: {winRateStats.totalBets - winRateStats.totalWins}</span>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Current Session Info */}
            <Card className={`${s.cardAlt2} relative z-10`}>
              <CardContent className="p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Save className="w-3.5 h-3.5 text-violet-500" />
                  <span className="text-xs font-semibold">বর্তমান সেশন</span>
                </div>
                <p className="text-[10px] text-gray-500">
                  {currentSessionId ? '📌 সংযুক্ত সেশন — নতুন স্পিন যোগ করলে আপডেট করুন' : 'নতুন সেশন — সেভ বাটনে ক্লিক করুন'}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* ===== FOOTER ===== */}
      <footer className={`mt-auto border-t px-4 py-2 text-center text-[10px] ${s.header} ${s.textSub}`}>
        Roulette Master Pro v3 — AI Pattern Detection Engine
      </footer>
    </div>
  );
}
