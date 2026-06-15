import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Navbar } from '@/components/layout/Navbar';
import { useLanguage } from '@/context/LanguageContext';
import {
  Brain,
  ChevronRight,
  Clock,
  Target,
  Sparkles,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Trophy,
  Zap,
  Timer,
  RotateCcw,
  Star,
  Loader2,
  UploadCloud,
  FileText
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { progressAPI, quizAPI } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

// Topics removed - PDF-only mode for backend-generated questions

// Difficulty settings
const difficulties = [
  { id: 'easy', name: 'Easy', color: 'text-success', bgColor: 'bg-success/20', description: 'Perfect for beginners', xpBonus: 1 },
  { id: 'medium', name: 'Medium', color: 'text-warning', bgColor: 'bg-warning/20', description: 'Test your skills', xpBonus: 1.5 },
  { id: 'hard', name: 'Hard', color: 'text-coral', bgColor: 'bg-coral/20', description: 'Challenge yourself', xpBonus: 2 },
];

type QuizState = 'setup' | 'playing' | 'result';

export default function Quiz() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [quizState, setQuizState] = useState<QuizState>('setup');

  const [selectedDifficulty, setSelectedDifficulty] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const { toast } = useToast();

  // Timer effect
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (quizState === 'playing') {
      timer = setInterval(() => setTimeElapsed(t => t + 1), 1000);
    }
    return () => clearInterval(timer);
  }, [quizState]);

  const startQuiz = async () => {
    if (pdfFile) {
      setIsGenerating(true);
      setQuizError(null);
      try {
        const difficulty = selectedDifficulty || 'medium';
        const data = await quizAPI.generateFromPdf(pdfFile, difficulty);
        
        console.log('📊 Full Quiz response received:', data);
        console.log('🔍 Quiz data type:', typeof data.quiz, 'Is array?', Array.isArray(data.quiz));
        console.log('📚 Learning path included:', data.learning_path ? 'YES' : 'NO');
        if (data.learning_path) {
          console.log('📚 Learning Path structure:', {
            has_overall_progress: !!data.learning_path.overall_progress,
            steps_count: data.learning_path.steps?.length || 0,
            total_steps: data.learning_path.overall_progress?.total_steps,
            completed_steps: data.learning_path.overall_progress?.completed_steps,
            xp_earned: data.learning_path.overall_progress?.xp_earned
          });
        }
        
        if (!data.quiz) {
            throw new Error("No quiz data received from backend.");
        }
        
        if (!Array.isArray(data.quiz)) {
            throw new Error(`Quiz data is not an array. Got: ${typeof data.quiz}`);
        }
        
        if (data.quiz.length === 0) {
            throw new Error("No questions were generated. The PDF might be empty or unreadable.");
        }
        
        // Validate first question structure
        const firstQ = data.quiz[0];
        console.log('❓ First question:', firstQ);
        
        if (!firstQ.question) {
            console.warn('⚠️ First question missing "question" field. Available fields:', Object.keys(firstQ));
            throw new Error(`Invalid question format. Missing question text. Got fields: ${Object.keys(firstQ).join(', ')}`);
        }
        
        if (!Array.isArray(firstQ.options) || firstQ.options.length === 0) {
            console.warn('⚠️ First question missing valid options. Got:', firstQ.options);
            throw new Error(`Invalid question format. Missing answer options.`);
        }

        // Store learning path if included in response (can be null if Gemini failed)
        if (data.learning_path) {
          console.log('💾 Storing learning path in localStorage with key "learningPath"');
          localStorage.setItem('learningPath', JSON.stringify(data.learning_path));
          console.log('✅ Learning path saved successfully');
          console.log('📖 You can now navigate to /learning-path to see your personalized learning path');
        } else {
          console.warn('⚠️ No learning path in response - Gemini may have failed to generate it');
          console.warn('   Learning Path page will show the "Get Started" state');
        }

        setQuestions(data.quiz);
        setQuizState('playing');
        setCurrentQuestion(0);
        setScore(0);
        setAnswers([]);
        setTimeElapsed(0);
        
        const source = data.source || 'AI';
        const description = `Successfully created ${data.quiz.length} questions from your PDF.`;
        
        toast({
          title: `Quiz Generated! 🚀 (${source})`,
          description,
        });
      } catch (error: any) {
        console.error('Quiz generation error:', error);
        console.error('Error response:', error.response);
        
        let errorMessage = "Could not generate AI quiz from the uploaded PDF.";
        let errorDetails = '';
        
        // Check if error response has backend details
        if (error.response?.data) {
          const backendError = error.response.data;
          if (backendError.error === 'Backend Disconnected') {
            errorMessage = `❌ ${backendError.message}`;
            errorDetails = `\n\n📍 Reason: ${backendError.reason}\n\nTroubleshooting:\n${backendError.troubleshooting?.join('\n') || ''}`;
          }
        } else if (error.message?.includes('Failed to fetch')) {
          errorMessage = "❌ Backend server is not responding. Make sure the server is running on http://localhost:5000";
        } else if (error.message?.includes('quota') || error.message?.includes('429')) {
          errorMessage = "API quota exceeded. Please try again in a few minutes.";
        } else if (error.message?.includes('not an array')) {
          errorMessage = `Data format issue: ${error.message}. Check backend logs for details.`;
        } else if (error.message) {
          errorMessage = error.message;
        }
        
        setQuizError(errorMessage + errorDetails);
        
        toast({
          title: "Quiz Generation Failed",
          description: errorMessage,
          variant: "destructive",
        });
      } finally {
        setIsGenerating(false);
      }
    } else {
      toast({
        title: "No PDF Selected",
        description: "Please upload a PDF file to generate questions.",
        variant: "destructive",
      });
    }
  };

  const handleAnswer = async (index: number) => {
    if (showAnswer) return;
    setSelectedAnswer(index);
    
    // Get grading from Qwen backend
    try {
      const currentQuestion_obj = questions[currentQuestion];
      const difficulty = selectedDifficulty || 'medium';
      
      // Build history string from previous answers
      const history = `Answered ${answers.length} questions, ${score} correct`;
      
      const grading = await quizAPI.checkAnswer(
        currentQuestion_obj,
        index,
        difficulty,
        currentQuestion_obj.explanation || '', // Context for grading
        history // Student progress history
      );
      
      const isCorrect = grading.is_correct;
      console.log(`📝 Qwen grade: ${isCorrect ? '✅ Correct' : '❌ Incorrect'}`);
      console.log(`Progress: ${grading.promotion_status || 'continuing'}`);
      
      if (isCorrect) setScore(score + 1);
      setAnswers([...answers, isCorrect]);
    } catch (error) {
      // Fallback to local grading if Flask is unavailable
      console.warn('⚠️ Using local grading - Flask unavailable');
      const isCorrect = index === questions[currentQuestion].correct;
      if (isCorrect) setScore(score + 1);
      setAnswers([...answers, isCorrect]);
    }
    
    setShowAnswer(true);
  };

  const nextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setSelectedAnswer(null);
      setShowAnswer(false);
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = async () => {
    setQuizState('result');
    setIsSubmitting(true);

    try {
      // Submit quiz results to backend
      const difficulty = difficulties.find(d => d.id === selectedDifficulty);
      const result = await progressAPI.recordQuiz({
        quizId: `quiz-${Date.now()}`,
        topic: 'pdf-generated',
        score: score,
        totalQuestions: questions.length
      });

      toast({
        title: `+${result.xpGained} XP Earned! 🎉`,
        description: `You scored ${result.percentage}% on this quiz`,
      });
    } catch (error) {
      // Still show results even if API fails
      console.error('Failed to submit quiz result:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetQuiz = () => {
    setQuizState('setup');
    setSelectedDifficulty(null);
    setPdfFile(null);
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setShowAnswer(false);
    setScore(0);
    setAnswers([]);
    setQuestions([]);
    setTimeElapsed(0);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getScoreMessage = () => {
    const percentage = (score / questions.length) * 100;
    if (percentage === 100) return { emoji: '🏆', text: 'Perfect Score!' };
    if (percentage >= 80) return { emoji: '🌟', text: 'Excellent Work!' };
    if (percentage >= 60) return { emoji: '💪', text: 'Good Job!' };
    if (percentage >= 40) return { emoji: '📚', text: 'Keep Learning!' };
    return { emoji: '🔄', text: 'Try Again!' };
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-24 pb-12">
        <div className="container mx-auto px-4">
          <AnimatePresence mode="wait">
            {/* Setup Phase */}
            {quizState === 'setup' && (
              <motion.div
                key="setup"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-4xl mx-auto"
              >
                {/* Header */}
                <div className="text-center mb-12">
                  <motion.div
                    className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary via-accent to-coral mx-auto mb-6 flex items-center justify-center relative"
                    animate={{
                      boxShadow: [
                        '0 0 20px rgba(0, 245, 255, 0.3)',
                        '0 0 40px rgba(168, 85, 247, 0.3)',
                        '0 0 20px rgba(0, 245, 255, 0.3)',
                      ]
                    }}
                    transition={{ duration: 3, repeat: Infinity }}
                  >
                    <Brain className="w-10 h-10 text-primary-foreground" />
                  </motion.div>
                  <h1 className="font-display text-4xl md:text-5xl font-bold mb-4">
                    {t('startQuiz')} <span className="gradient-text">Quiz</span>
                  </h1>
                  <p className="text-muted-foreground text-lg">
                    {t('selectTopic')}
                  </p>
                </div>

                {/* PDF Upload */}
                <div className="mb-8">
                  <h2 className="font-display text-xl font-semibold mb-4 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary" />
                    {t('uploadMaterial')}
                  </h2>
                  <div className={`glass-card p-8 border-2 border-dashed transition-all text-center ${pdfFile ? 'border-primary bg-primary/5' : 'border-white/10 hover:border-primary/50'}`}>
                    <input 
                      type="file" 
                      accept=".pdf" 
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                            setPdfFile(file);
                        }
                      }}
                      className="hidden" 
                      id="pdf-upload" 
                    />
                    <label htmlFor="pdf-upload" className="cursor-pointer flex flex-col items-center gap-4">
                      <div className={`w-16 h-16 rounded-full flex items-center justify-center ${pdfFile ? 'bg-primary/20 text-primary' : 'bg-white/5 text-muted-foreground'}`}>
                        <UploadCloud className="w-8 h-8" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">{pdfFile ? pdfFile.name : 'Upload PDF Document'}</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {pdfFile ? 'Ready to generate AI quiz' : 'Click to browse to your device (.pdf only)'}
                        </p>
                      </div>
                    </label>
                    {pdfFile && (
                        <Button variant="ghost" size="sm" onClick={() => setPdfFile(null)} className="mt-4 text-muted-foreground hover:text-destructive">
                            Remove File
                        </Button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 mb-8">
                    <div className="flex-1 h-px bg-white/10"></div>
                    <span className="text-muted-foreground font-medium text-sm">OR CHOOSE TOPIC</span>
                    <div className="flex-1 h-px bg-white/10"></div>
                </div>

                {/* Difficulty Selection */}
                <div className="mb-10">
                  <h2 className="font-display text-xl font-semibold mb-4 flex items-center gap-2">
                    <Zap className="w-5 h-5 text-warning" />
                    {t('selectDifficulty')}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {difficulties.map((diff, index) => (
                      <motion.button
                        key={diff.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 + index * 0.05 }}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setSelectedDifficulty(diff.id)}
                        className={`glass-card p-6 text-left transition-all ${selectedDifficulty === diff.id
                            ? 'border-2 border-primary bg-primary/10'
                            : 'hover:bg-white/10'
                          }`}
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <div className={`w-10 h-10 rounded-xl ${diff.bgColor} flex items-center justify-center`}>
                            <Star className={`w-5 h-5 ${diff.color}`} />
                          </div>
                          <h3 className={`font-semibold ${diff.color}`}>{diff.name}</h3>
                        </div>
                        <p className="text-sm text-muted-foreground">{diff.description}</p>
                        <p className="text-xs text-primary mt-2">XP Bonus: {diff.xpBonus}x</p>
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Start Button */}
                <motion.div
                  className="text-center"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                >
                  <Button
                    variant="hero"
                    size="xl"
                    onClick={startQuiz}
                    disabled={isGenerating || !pdfFile}
                    className="group text-lg px-10 py-6 h-auto"
                  >
                    {isGenerating ? (
                        <>
                            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                            Analyzing PDF...
                        </>
                    ) : (
                        <>
                            <Sparkles className="w-5 h-5 mr-2" />
                            Start Quiz
                            <ChevronRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                        </>
                    )}
                  </Button>
                </motion.div>
              </motion.div>
            )}

            {/* Error Display */}
            {quizError && (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="mb-8 p-6 bg-destructive/10 border border-destructive/30 rounded-xl"
              >
                <h3 className="font-semibold text-destructive mb-3">❌ Quiz Generation Failed</h3>
                <div className="text-sm text-destructive/90 mb-4 whitespace-pre-wrap font-mono">
                  {quizError}
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    setQuizError(null);
                    setQuizState('setup');
                  }}
                >
                  Try Again
                </Button>
              </motion.div>
            )}

            {/* Playing Phase */}
            {quizState === 'playing' && questions.length > 0 && (
              <motion.div
                key="playing"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-3xl mx-auto"
              >
                {/* Header with timer */}
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-muted-foreground">
                      Question {currentQuestion + 1} of {questions.length}
                    </span>
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5">
                      <Timer className="w-4 h-4 text-primary" />
                      <span className="text-sm font-mono">{formatTime(timeElapsed)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary/20">
                    <Trophy className="w-4 h-4 text-primary" />
                    <span className="font-semibold text-primary">{score}</span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-8">
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }}
                      className="h-full bg-gradient-to-r from-primary via-accent to-coral rounded-full"
                    />
                  </div>
                </div>

                {/* Question Card */}
                <motion.div
                  key={currentQuestion}
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="glass-card p-8 mb-6"
                >
                  <h2 className="font-display text-xl md:text-2xl font-semibold mb-8">
                    {questions[currentQuestion].question}
                  </h2>

                  <div className="space-y-3">
                    {questions[currentQuestion].options.map((option: string, index: number) => {
                      const isCorrect = index === questions[currentQuestion].correct;
                      const isSelected = selectedAnswer === index;

                      return (
                        <motion.button
                          key={index}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          whileHover={{ scale: showAnswer ? 1 : 1.01 }}
                          whileTap={{ scale: showAnswer ? 1 : 0.99 }}
                          onClick={() => handleAnswer(index)}
                          disabled={showAnswer}
                          className={`w-full p-4 rounded-xl text-left transition-all flex items-center gap-4 ${showAnswer
                              ? isCorrect
                                ? 'bg-success/20 border-2 border-success'
                                : isSelected
                                  ? 'bg-destructive/20 border-2 border-destructive'
                                  : 'bg-white/5 border border-white/10'
                              : 'bg-white/5 border border-white/10 hover:bg-white/10 hover:border-primary/30'
                            }`}
                        >
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-semibold ${showAnswer && isCorrect
                              ? 'bg-success text-primary-foreground'
                              : showAnswer && isSelected
                                ? 'bg-destructive text-primary-foreground'
                                : 'bg-white/10'
                            }`}>
                            {String.fromCharCode(65 + index)}
                          </div>
                          <span className="flex-1">{option}</span>
                          {showAnswer && isCorrect && <CheckCircle2 className="w-6 h-6 text-success" />}
                          {showAnswer && isSelected && !isCorrect && <XCircle className="w-6 h-6 text-destructive" />}
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.div>

                {/* Explanation */}
                <AnimatePresence>
                  {showAnswer && (
                    <motion.div
                      initial={{ opacity: 0, y: 20, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: 'auto' }}
                      exit={{ opacity: 0, y: -20, height: 0 }}
                      className="glass-card p-6 mb-6 border-l-4 border-primary overflow-hidden"
                    >
                      <div className="flex items-start gap-3">
                        <Sparkles className="w-5 h-5 text-primary mt-0.5" />
                        <div className="flex-1">
                          <h4 className="font-semibold mb-3">AI Explanation</h4>
                          
                          {/* Show correct answer if user selected wrong answer */}
                          {selectedAnswer !== questions[currentQuestion].correct && (
                            <div className="mb-4 p-3 bg-success/15 border border-success/30 rounded-lg">
                              <p className="text-sm text-success font-medium">
                                ✅ Correct Answer: {String.fromCharCode(65 + questions[currentQuestion].correct)} - {questions[currentQuestion].options[questions[currentQuestion].correct]}
                              </p>
                            </div>
                          )}
                          
                          <p className="text-muted-foreground text-sm">
                            {questions[currentQuestion].explanation}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Next Button */}
                {showAnswer && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center"
                  >
                    <Button variant="hero" size="lg" onClick={nextQuestion} className="group">
                      {currentQuestion < questions.length - 1 ? 'Next Question' : 'View Results'}
                      <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </motion.div>
                )}
              </motion.div>
            )}

            {/* Result Phase */}
            {quizState === 'result' && (
              <motion.div
                key="result"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="max-w-2xl mx-auto text-center"
              >
                <motion.div
                  className="glass-card p-10 relative overflow-hidden"
                  initial={{ y: 20 }}
                  animate={{ y: 0 }}
                >
                  {/* Confetti effect for good scores */}
                  {score >= questions.length * 0.8 && (
                    <div className="absolute inset-0 pointer-events-none">
                      {[...Array(20)].map((_, i) => (
                        <motion.div
                          key={i}
                          className="absolute w-2 h-2 rounded-full"
                          style={{
                            background: ['#00f5ff', '#a855f7', '#ff6b6b', '#f59e0b'][i % 4],
                            left: `${Math.random() * 100}%`,
                          }}
                          initial={{ y: -20, opacity: 1 }}
                          animate={{ y: 500, opacity: 0, rotate: 360 }}
                          transition={{ duration: 2, delay: i * 0.1, repeat: Infinity }}
                        />
                      ))}
                    </div>
                  )}

                  {/* Score Display */}
                  <motion.div
                    className="w-36 h-36 rounded-full bg-gradient-to-br from-primary via-accent to-coral mx-auto mb-6 flex items-center justify-center relative"
                    animate={{
                      boxShadow: [
                        '0 0 30px rgba(0, 245, 255, 0.4)',
                        '0 0 50px rgba(168, 85, 247, 0.4)',
                        '0 0 30px rgba(0, 245, 255, 0.4)',
                      ]
                    }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <div className="w-32 h-32 rounded-full bg-card flex items-center justify-center">
                      <motion.span
                        className="font-display text-5xl font-bold gradient-text"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", delay: 0.3 }}
                      >
                        {Math.round((score / questions.length) * 100)}%
                      </motion.span>
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                  >
                    <h1 className="font-display text-3xl font-bold mb-2">
                      {getScoreMessage().emoji} {getScoreMessage().text}
                    </h1>
                    <p className="text-muted-foreground mb-8">
                      You answered {score} out of {questions.length} questions correctly in {formatTime(timeElapsed)}
                    </p>
                  </motion.div>

                  {/* Answer Summary */}
                  <motion.div
                    className="flex justify-center gap-2 mb-8"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                  >
                    {answers.map((correct, i) => (
                      <motion.div
                        key={i}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.6 + i * 0.1 }}
                        className={`w-12 h-12 rounded-xl flex items-center justify-center ${correct ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'
                          }`}
                      >
                        {correct ? <CheckCircle2 className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
                      </motion.div>
                    ))}
                  </motion.div>

                  {/* AI Feedback */}
                  <motion.div
                    className="bg-primary/10 border border-primary/20 rounded-xl p-6 mb-8 text-left"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7 }}
                  >
                    <div className="flex items-start gap-3">
                      <Sparkles className="w-5 h-5 text-primary mt-0.5" />
                      <div>
                        <h4 className="font-semibold mb-2">AI Feedback</h4>
                        <p className="text-muted-foreground text-sm">
                          {score === questions.length
                            ? "Outstanding! You've mastered this topic. Consider moving to a higher difficulty level or exploring related topics."
                            : score >= questions.length * 0.7
                              ? "Great performance! Review the questions you missed and try again to achieve a perfect score."
                              : "Keep practicing! Focus on understanding the explanations for each question. You're making progress!"}
                        </p>
                      </div>
                    </div>
                  </motion.div>

                  {/* Actions */}
                  <motion.div
                    className="flex flex-col sm:flex-row gap-4 justify-center flex-wrap"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 }}
                  >
                    <Button variant="hero" size="lg" onClick={resetQuiz} className="gap-2">
                      <Sparkles className="w-4 h-4" />
                      New Quiz
                    </Button>
                    <Button variant="glass" size="lg" onClick={() => { setQuizState('playing'); setCurrentQuestion(0); setSelectedAnswer(null); setShowAnswer(false); setScore(0); setAnswers([]); setTimeElapsed(0); }} className="gap-2">
                      <RotateCcw className="w-4 h-4" />
                      Retry This Quiz
                    </Button>
                    <Button 
                      variant="secondary" 
                      size="lg" 
                      onClick={() => {
                        const learningPath = localStorage.getItem('learningPath');
                        const pathData = learningPath ? JSON.parse(learningPath) : null;
                        navigate('/chat', { 
                          state: { 
                            learningPath: pathData,
                            referredFromQuiz: true 
                          } 
                        });
                      }} 
                      className="gap-2 bg-gradient-to-r from-accent/20 to-primary/20 hover:from-accent/30 hover:to-primary/30 border border-accent/30 text-accent"
                    >
                      <Sparkles className="w-4 h-4" />
                      Continue to Chat
                    </Button>
                    <Button variant="secondary" size="lg" onClick={() => navigate('/learning-path')} className="gap-2 bg-gradient-to-r from-primary/20 to-accent/20 hover:from-primary/30 hover:to-accent/30 border border-primary/30">
                      <Target className="w-4 h-4" />
                      Check Learning Path
                    </Button>
                  </motion.div>

                  {isSubmitting && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground"
                    >
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving your progress...
                    </motion.div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
