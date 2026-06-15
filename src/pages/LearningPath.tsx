import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Navbar } from '@/components/layout/Navbar';
import { ParticleBackground } from '@/components/effects/ParticleBackground';
import {
  Route,
  CheckCircle2,
  Circle,
  Lock,
  ChevronRight,
  Sparkles,
  Clock,
  Star,
  BookOpen,
  Upload,
  Loader2,
  AlertCircle,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const API_URL = 'http://localhost:5000/api';

interface LearningStep {
  step_number: number;
  title: string;
  status: 'completed' | 'in_progress' | 'locked';
  description: string;
  duration_hours?: number;
  estimated_hours?: number;
  lessons_count?: number;
  topics?: any[];
  xp?: number;
  xp_reward?: number;
  progress_percent: number;
}

interface OverallProgress {
  total_steps: number;
  completed_steps: number;
  xp_earned: number;
  percent_complete?: number;
  completion_percentage?: number;
}

interface LearningPathData {
  overall_progress: OverallProgress;
  steps: LearningStep[];
}

function StepCard({ step, index }: { step: LearningStep; index: number }) {
  const navigate = useNavigate();

  const getStatusIcon = () => {
    switch (step.status) {
      case 'completed':
        return <CheckCircle2 className="w-5 h-5 text-white" />;
      case 'in_progress':
        return <Circle className="w-5 h-5 text-white" />;
      default:
        return <Lock className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getStatusBg = () => {
    switch (step.status) {
      case 'completed':
        return 'bg-success';
      case 'in_progress':
        return 'bg-primary';
      default:
        return 'bg-muted';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="relative"
    >
      {/* Connection line to next card */}
      {index < 10 && (
        <div className="absolute left-6 top-full w-0.5 h-4 bg-gradient-to-b from-white/20 to-transparent z-0" />
      )}

      <div
        className={`glass-card overflow-hidden transition-all hover:scale-[1.01] ${step.status === 'in_progress' ? 'border-2 border-primary ring-2 ring-primary/20' :
            step.status === 'locked' ? 'opacity-60' : 'border border-white/10'
          }`}
      >
        {/* Progress bar at top for in_progress step */}
        {step.status === 'in_progress' && (
          <div className="h-1 bg-white/10">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${step.progress_percent}%` }}
              className="h-full bg-gradient-to-r from-primary to-accent"
            />
          </div>
        )}

        <div className="p-5 sm:p-6">
          {/* Header with step number and status */}
          <div className="flex items-start gap-4">
            {/* Status Icon */}
            <div className={`w-12 h-12 rounded-xl ${getStatusBg()} flex items-center justify-center flex-shrink-0 ${step.status === 'in_progress' ? 'animate-pulse' : ''
              }`}>
              {getStatusIcon()}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              {/* Step label and badge */}
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Step {step.step_number}
                </span>
                {step.status === 'in_progress' && (
                  <span className="px-2 py-0.5 rounded-full bg-primary/20 text-primary text-xs font-medium">
                    In Progress
                  </span>
                )}
                {step.status === 'completed' && (
                  <span className="px-2 py-0.5 rounded-full bg-success/20 text-success text-xs font-medium">
                    Completed
                  </span>
                )}
              </div>

              {/* Title */}
              <h3 className="font-display text-lg sm:text-xl font-semibold mb-1.5">
                {step.title}
              </h3>

              {/* Description */}
              <p className="text-muted-foreground text-sm mb-4">
                {step.description}
              </p>

              {/* Meta info */}
              <div className="flex flex-wrap items-center gap-4 text-sm mb-4">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  {step.duration_hours || step.estimated_hours || 0.5} hours
                </span>
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <BookOpen className="w-4 h-4" />
                  {step.lessons_count || (step.topics ? step.topics.length : 3)} lessons
                </span>
                <span className="flex items-center gap-1.5 text-warning">
                  <Star className="w-4 h-4" />
                  {step.xp || step.xp_reward || 100} XP
                </span>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-white/5">
                {step.status === 'in_progress' && (
                  <>
                    <div className="text-sm">
                      <span className="text-muted-foreground">Progress: </span>
                      <span className="text-primary font-semibold">{step.progress_percent}%</span>
                    </div>
                    <Button variant="hero" size="sm" className="group" onClick={() => {
                      const pathData = localStorage.getItem('learningPath');
                      navigate('/chat', { 
                        state: { 
                          topic: step.title, 
                          stepNumber: step.step_number,
                          learningPath: pathData ? JSON.parse(pathData) : null
                        } 
                      });
                    }}>
                      Continue
                      <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </>
                )}
                {step.status === 'completed' && (
                  <>
                    <div className="flex items-center gap-1.5 text-success text-sm">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>+{step.xp} XP earned</span>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => {
                        const pathData = localStorage.getItem('learningPath');
                        navigate('/chat', { 
                          state: { 
                            topic: step.title, 
                            stepNumber: step.step_number,
                            learningPath: pathData ? JSON.parse(pathData) : null
                          } 
                        });
                      }}
                    >
                      Review
                    </Button>
                  </>
                )}
                {step.status === 'locked' && (
                  <span className="text-sm text-muted-foreground">
                    🔒 Complete previous step to unlock
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function LearningPath() {
  const [learningPath, setLearningPath] = useState<LearningPathData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadLearningPath = () => {
    const persisted = localStorage.getItem('learningPath');
    console.log('🔍 Learning Path page: Checking localStorage for "learningPath"');
    
    if (!persisted) {
      console.log('❌ No learningPath found in localStorage');
      setLearningPath(null);
      return;
    }

    try {
      const parsedPath = JSON.parse(persisted);
      console.log('✅ Learning path found and parsed from localStorage');
      console.log('📊 Learning path structure:', {
        has_overall_progress: !!parsedPath.overall_progress,
        steps_count: parsedPath.steps?.length || 0,
        overall_progress: parsedPath.overall_progress
      });
      
      if (parsedPath.steps && parsedPath.steps.length > 0) {
        console.log('✅ Learning path has valid steps, rendering learning path view');
        setLearningPath(parsedPath);
        setError(null);
      } else {
        console.warn('⚠️ Learning path exists but has no steps');
        setLearningPath(null);
        setError('Learning path loaded but contains no steps.');
      }
    } catch (e) {
      console.error('❌ Failed to parse persisted learning path:', e);
      setError('Failed to load learning path. Please generate a new one.');
      setLearningPath(null);
    }
  };

  // Load persisted learning path from localStorage on mount
  useEffect(() => {
    loadLearningPath();

    // Listen for storage changes from other tabs/components
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'learningPath') {
        console.log('📡 Storage change detected - Learning path updated from another source');
        loadLearningPath();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const handleRefresh = () => {
    console.log('🔄 Manually refreshing learning path');
    setIsRefreshing(true);
    setTimeout(() => {
      loadLearningPath();
      setIsRefreshing(false);
    }, 500);
  };

  const handleClearPath = () => {
    console.log('🗑️ Clearing learning path');
    setLearningPath(null);
    localStorage.removeItem('learningPath');
    setError(null);
  };

  // Show empty state when no path exists
  if (!learningPath) {
    return (
      <div className="min-h-screen bg-background relative">
        <ParticleBackground />
        <Navbar />

        <main className="pt-24 pb-12 relative z-10">
          <div className="container mx-auto px-4">
            {/* Header */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center mb-12"
            >
              <motion.div
                className="w-16 h-16 rounded-2xl bg-gradient-to-br from-coral to-warning mx-auto mb-6 flex items-center justify-center"
                whileHover={{ scale: 1.1, rotate: 5 }}
              >
                <Route className="w-8 h-8 text-primary-foreground" />
              </motion.div>
              <h1 className="font-display text-3xl md:text-4xl font-bold mb-4">
                Your <span className="gradient-text-coral">Learning Path</span>
              </h1>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                {error 
                  ? 'Learning path couldn\'t be generated this time.' 
                  : 'Upload a PDF in the Quiz section to generate a personalized learning path'}
              </p>
            </motion.div>

            {/* Info Cards */}
            <div className="max-w-2xl mx-auto space-y-6">
              {/* Error Message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-start gap-3 p-4 bg-destructive/10 rounded-lg border border-destructive/20"
                >
                  <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-destructive">{error}</p>
                </motion.div>
              )}

              {/* Empty State Info */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-card p-6 border-l-4 border-primary"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold mb-2">How to get started</h3>
                    <p className="text-muted-foreground text-sm mb-4">
                      Navigate to the <strong>Quiz</strong> section and upload your PDF material. Our AI will analyze the content and automatically generate both a quiz and a personalized learning path for you.
                    </p>
                    <div className="flex gap-2 flex-wrap">
                      <Button variant="hero" asChild>
                        <a href="/quiz">
                          Go to Quiz Section
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </a>
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                      >
                        {isRefreshing ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Checking...
                          </>
                        ) : (
                          <>
                            <RotateCcw className="w-4 h-4 mr-2" />
                            Refresh Learning Path
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Benefits */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="glass-card p-6"
              >
                <h3 className="font-semibold mb-4">What you'll get</h3>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0 mt-1">
                      <CheckCircle2 className="w-4 h-4 text-success" />
                    </div>
                    <p className="text-sm text-muted-foreground">Structured learning steps tailored to your PDF content</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0 mt-1">
                      <CheckCircle2 className="w-4 h-4 text-success" />
                    </div>
                    <p className="text-sm text-muted-foreground">Progress tracking with XP rewards for each step</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0 mt-1">
                      <CheckCircle2 className="w-4 h-4 text-success" />
                    </div>
                    <p className="text-sm text-muted-foreground">Personalized difficulty levels based on your performance</p>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Show learning path once generated
  const { overall_progress, steps } = learningPath;

  return (
    <div className="min-h-screen bg-background relative">
      <ParticleBackground />
      <Navbar />

      <main className="pt-24 pb-12 relative z-10">
        <div className="container mx-auto px-4">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <motion.div
              className="w-16 h-16 rounded-2xl bg-gradient-to-br from-coral to-warning mx-auto mb-6 flex items-center justify-center"
              whileHover={{ scale: 1.1, rotate: 5 }}
            >
              <Route className="w-8 h-8 text-primary-foreground" />
            </motion.div>
            <h1 className="font-display text-3xl md:text-4xl font-bold mb-4">
              Your <span className="gradient-text-coral">Learning Path</span>
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Follow this personalized roadmap to master the material
            </p>
          </motion.div>

          {/* Progress Overview */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card p-6 mb-10 max-w-3xl mx-auto"
          >
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
              <div>
                <p className="text-muted-foreground text-sm mb-1">Overall Progress</p>
                <h3 className="font-display text-2xl font-bold">
                  {overall_progress.completed_steps} of {overall_progress.total_steps} Steps Complete
                </h3>
              </div>
              <div className="flex items-center gap-8">
                <div className="text-center">
                  <p className="font-display text-2xl font-bold text-primary">
                    {overall_progress.xp_earned}
                  </p>
                  <p className="text-xs text-muted-foreground">XP Earned</p>
                </div>
                <div className="text-center">
                  <p className="font-display text-2xl font-bold text-coral">
                    {overall_progress.percent_complete ?? overall_progress.completion_percentage ?? 0}%
                  </p>
                  <p className="text-xs text-muted-foreground">Complete</p>
                </div>
              </div>
            </div>
            <div className="mt-4 h-3 bg-white/5 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${overall_progress.percent_complete ?? overall_progress.completion_percentage ?? 0}%` }}
                transition={{ duration: 1, delay: 0.5 }}
                className="h-full bg-gradient-to-r from-coral to-warning rounded-full"
              />
            </div>
          </motion.div>

          {/* Learning Steps */}
          <div className="max-w-3xl mx-auto space-y-4">
            {steps.map((step, index) => (
              <StepCard key={step.step_number} step={step} index={index} />
            ))}
          </div>

          {/* AI Recommendation */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="max-w-3xl mx-auto mt-10"
          >
            <div className="glass-card p-6 border-l-4 border-primary">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4 flex-1">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">AI Recommendation</h3>
                    <p className="text-muted-foreground text-sm">
                      Keep following your learning path step-by-step. The recommended approach will help you build a strong foundation before moving to advanced concepts. Consistency is key to success!
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearPath}
                  className="mt-2"
                >
                  Generate New Path
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
