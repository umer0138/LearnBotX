import { motion } from 'framer-motion';
import { useState } from 'react';
import {
  Sparkles,
  BookOpen,
  Target,
  ChevronRight,
  HelpCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface LearningStep {
  step_number: number;
  title: string;
  status: 'completed' | 'in_progress' | 'locked';
  description: string;
  progress_percent: number;
  xp_reward?: number;
  question?: string;
}

interface OverallProgress {
  total_steps: number;
  completed_steps: number;
  xp_earned: number;
  percent_complete?: number;
}

interface LearningPathSidebarProps {
  steps: LearningStep[];
  overallProgress: OverallProgress;
  onNavigateToPath?: () => void;
}

export function LearningPathSidebar({
  steps,
  overallProgress,
  onNavigateToPath,
}: LearningPathSidebarProps) {
  // Show only first 2 questions/modules
  const displaySteps = steps.slice(0, 2);
  const [expandedQuestion, setExpandedQuestion] = useState<number | null>(null);

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="w-full lg:w-80 h-fit glass-card p-5 rounded-xl border-2 border-primary/40 bg-primary/5 sticky top-24 shadow-lg shadow-primary/20"
    >
      {/* Header - Quiz Questions Reminder */}
      <div className="flex items-center gap-2 mb-5 pb-3 border-b border-primary/20">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center animate-pulse">
          <BookOpen className="w-4 h-4 text-primary-foreground" />
        </div>
        <div>
          <h3 className="font-semibold text-sm text-primary">Quiz Questions</h3>
          <p className="text-xs text-muted-foreground">Reference while chatting</p>
        </div>
      </div>

      {/* Info Banner */}
      <div className="mb-4 p-3 rounded-lg bg-accent/10 border border-accent/20">
        <p className="text-xs text-accent font-medium">💡 These are the questions from your quiz. Ask the AI tutor for explanations!</p>
      </div>

      {/* Questions List */}
      <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
          Review Questions
        </p>
        {displaySteps.map((step, index) => {
          const isActive = step.status === 'in_progress';
          return (
            <motion.div
              key={step.step_number}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`p-3.5 rounded-lg border transition-all ${isActive ? 'bg-primary/15 border-primary/40 ring-1 ring-primary/30' : 'bg-white/5 border-white/10'}`}
            >
              {/* Question Number */}
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs font-bold px-2 py-1 rounded-md bg-primary/20 text-primary">Q{step.step_number}</span>
                <span className="text-xs text-muted-foreground font-medium">{step.title}</span>
                {isActive && <Sparkles className="w-3 h-3 text-primary animate-pulse" />}
              </div>

              {/* Question Text - Main Focus */}
              {(step.question || step.description) && (
                <motion.div 
                  className="mb-3"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <div 
                    onClick={() => setExpandedQuestion(expandedQuestion === step.step_number ? null : step.step_number)}
                    className="p-3 bg-white/5 border border-primary/20 rounded-lg cursor-pointer hover:bg-primary/10 transition-all hover:border-primary/40 group"
                  >
                    <p className={`text-xs leading-relaxed text-muted-foreground group-hover:text-white transition-colors ${expandedQuestion === step.step_number ? '' : 'line-clamp-3'}`}>
                      {step.question || step.description}
                    </p>
                  </div>
                  
                  {/* Expanded View */}
                  {expandedQuestion === step.step_number && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-2 p-3 bg-primary/20 border border-primary/40 rounded-lg space-y-2"
                    >
                      <p className="text-xs font-semibold text-primary flex items-center gap-1">
                        <HelpCircle className="w-3.5 h-3.5" />
                        Full Question:
                      </p>
                      <p className="text-xs leading-relaxed text-white">
                        {step.question || step.description}
                      </p>
                      <div className="pt-2 border-t border-primary/20 mt-2">
                        <p className="text-xs text-primary font-medium">→ Ask the AI tutor for detailed explanation</p>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              )}

              {/* Progress Bar */}
              {(step.status === 'in_progress' || step.status === 'completed') && (
                <div className="mb-2">
                  <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${step.progress_percent}%` }}
                      transition={{ duration: 0.5 }}
                      className={`h-full ${
                        step.status === 'completed'
                          ? 'bg-success'
                          : 'bg-gradient-to-r from-primary to-accent'
                      }`}
                    />
                  </div>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mt-5 pt-4 border-t border-primary/20"
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={onNavigateToPath}
          className="w-full justify-between text-xs h-9 hover:bg-primary/20 text-primary hover:text-primary"
        >
          <span className="flex items-center gap-1">
            <Target className="w-3 h-3" />
            Full Learning Path
          </span>
          <ChevronRight className="w-3 h-3" />
        </Button>
      </motion.div>
    </motion.div>
  );
}
