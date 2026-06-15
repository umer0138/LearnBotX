import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Navbar } from '@/components/layout/Navbar';
import { LearningPathSidebar } from '@/components/LearningPathSidebar';
import {
  Send,
  Sparkles,
  User,
  Loader2,
  BookOpen,
  Code,
  Lightbulb,
  HelpCircle,
  History,
  Trash2,
  Plus,
  Save
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { chatAPI, notesAPI, ChatMessage } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const suggestedQuestions = [
  { icon: Code, text: 'Explain closures in JavaScript' },
  { icon: BookOpen, text: 'How do React hooks work?' },
  { icon: Lightbulb, text: 'Best practices for TypeScript' },
  { icon: HelpCircle, text: 'What is the virtual DOM?' },
];

const defaultMessage: Message = {
  id: '1',
  role: 'assistant',
  content: "Hi! I'm LearnBotX, your AI learning assistant! 🚀\n\nI can help you understand programming concepts, debug code, and guide you through your learning journey. What would you like to learn today?",
  timestamp: new Date(),
};

export default function Chat() {
  const location = useLocation();
  const navigate = useNavigate();
  const [learningTopic, setLearningTopic] = useState(location.state?.topic || null);
  const [learningStepNumber, setLearningStepNumber] = useState(location.state?.stepNumber || null);
  const [learningPath, setLearningPath] = useState<any>(location.state?.learningPath || null);
  const [showSidebar, setShowSidebar] = useState(location.state?.learningPath ? true : false);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [chatHistory, setChatHistory] = useState<Array<{ _id: string; title: string; updatedAt: string }>>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Fallback: Try to get learning path from localStorage if not in state
  useEffect(() => {
    if (!learningPath) {
      const storedPath = localStorage.getItem('learningPath');
      if (storedPath) {
        try {
          const pathData = JSON.parse(storedPath);
          setLearningPath(pathData);
          setShowSidebar(true);
        } catch (e) {
          console.error('Failed to parse learning path from localStorage', e);
        }
      }
    }
  }, [learningPath]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load chat history on mount
  useEffect(() => {
    loadChatHistory();
    
    // Priority 1: If coming from learning path with actual questions in modules
    if (learningPath && learningPath.steps && learningPath.steps.length > 0) {
      // Collect all questions from all modules
      let allQuestions: any[] = [];
      learningPath.steps.forEach((step: any) => {
        if (step.questions && Array.isArray(step.questions)) {
          allQuestions = allQuestions.concat(step.questions);
        }
      });

      // If we found actual questions in modules, display them
      if (allQuestions.length > 0) {
        const questionsText = allQuestions
          .map((q: any) => {
            const optionsText = q.options
              .map((opt: string, i: number) => `${String.fromCharCode(65 + i)}) ${opt}`)
              .join('\n');
            return `**Question ${q.question_number || allQuestions.indexOf(q) + 1}:**\n${q.question}\n\nOptions:\n${optionsText}\n\n📌 **Correct Answer:** ${String.fromCharCode(65 + (q.correct_answer || 0))}`;
          })
          .join('\n\n---\n\n');

        setMessages([{
          id: '1',
          role: 'assistant',
          content: `Welcome to the AI Tutor! 🚀\n\nHere are your quiz questions from the learning modules:\n\n${questionsText}\n\n---\n\nI'm ready to help you understand these questions in detail. Which question would you like to explore first? I can explain concepts, discuss alternatives, and help you master the material!`,
          timestamp: new Date(),
        }]);
      } else {
        // Fallback: Learning path without questions in modules
        const quizQuestionsText = learningPath.steps
          .slice(0, 2)
          .map((step: any) => `**Module ${step.step_number}: ${step.title}**\n${step.description}`)
          .join('\n\n---\n\n');

        setMessages([{
          id: '1',
          role: 'assistant',
          content: `Welcome to the AI Tutor! 🚀\n\nHere are your learning modules:\n\n${quizQuestionsText}\n\n---\n\nWhich module would you like to focus on?`,
          timestamp: new Date(),
        }]);
      }
    } else if (learningTopic) {
      // Use proper initial message if learning topic is present
      setMessages([{
        id: '1',
        role: 'assistant',
        content: `Welcome to the AI Tutor for **${learningTopic}**! 🚀\n\nI am ready to help you master this module. What specific questions do you have about this topic?`,
        timestamp: new Date(),
      }]);
    } else {
      setMessages([defaultMessage]);
    }
  }, [learningTopic, learningPath]);

  const loadChatHistory = async () => {
    try {
      const history = await chatAPI.getHistory();
      setChatHistory(history);
    } catch (error) {
      console.error('Failed to load chat history:', error);
    }
  };

  const handleSend = async (text?: string) => {
    const message = text || input;
    if (!message.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: message,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Send message to backend
      const response = await chatAPI.sendMessage(message, currentChatId || undefined);

      // Update chat ID for conversation continuity
      if (response.chatId) {
        setCurrentChatId(response.chatId);
      }

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.message.content,
        timestamp: new Date(response.message.timestamp),
      };

      setMessages((prev) => [...prev, aiMessage]);

      // Refresh chat history
      loadChatHistory();
    } catch (error: any) {
      console.error('Chat error:', error);

      // Fallback response if backend is unavailable
      const fallbackMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "I'm having trouble connecting to the server right now. Please make sure the backend server is running on http://localhost:5000.\n\nTo start the server:\n```bash\ncd server\nnpm install\nnpm run dev\n```",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, fallbackMessage]);

      toast({
        title: "Connection Error",
        description: "Could not connect to the AI server. Using offline mode.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const startNewChat = () => {
    setMessages([defaultMessage]);
    setCurrentChatId(null);
  };

  const loadChat = async (chatId: string) => {
    try {
      const chat = await chatAPI.getChat(chatId);
      setCurrentChatId(chatId);
      setMessages(chat.messages.map((m: ChatMessage, i: number) => ({
        id: i.toString(),
        role: m.role,
        content: m.content,
        timestamp: new Date(m.timestamp),
      })));
      setShowHistory(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load chat",
        variant: "destructive",
      });
    }
  };

  const deleteChat = async (chatId: string) => {
    try {
      await chatAPI.deleteChat(chatId);
      setChatHistory((prev) => prev.filter(c => c._id !== chatId));
      if (currentChatId === chatId) {
        startNewChat();
      }
      toast({
        title: "Chat deleted",
        description: "The conversation has been removed",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete chat",
        variant: "destructive",
      });
    }
  };

  // Format message content with markdown-like styling
  const formatContent = (content: string) => {
    // Simple markdown parsing for display
    return content.split('\n').map((line, i) => {
      // Code blocks
      if (line.startsWith('```')) {
        return null; // Skip code block markers
      }

      // Bold text
      line = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

      // Inline code
      line = line.replace(/`(.+?)`/g, '<code class="text-primary bg-primary/10 px-1 rounded">$1</code>');

      return (
        <span key={i} className="block" dangerouslySetInnerHTML={{ __html: line || '<br/>' }} />
      );
    });
  };

  const markModuleComplete = () => {
    if (!learningStepNumber) return;

    try {
      const persisted = localStorage.getItem('learningPath');
      if (persisted) {
        const pathData = JSON.parse(persisted);
        
        // Find current step
        const currentStep = pathData.steps.find((s: any) => s.step_number === learningStepNumber);
        if (currentStep) {
          currentStep.status = 'completed';
          currentStep.progress_percent = 100;
          
          // Update XP
          const earned = currentStep.xp || currentStep.xp_reward || 100;
          pathData.overall_progress.xp_earned += earned;
          pathData.overall_progress.completed_steps += 1;
          pathData.overall_progress.percent_complete = Math.round(
            (pathData.overall_progress.completed_steps / pathData.overall_progress.total_steps) * 100
          );
        }

        // Unlock next step
        const nextStep = pathData.steps.find((s: any) => s.step_number === learningStepNumber + 1);
        if (nextStep && nextStep.status === 'locked') {
          nextStep.status = 'in_progress';
          nextStep.progress_percent = 0;
        }

        // Save back
        localStorage.setItem('learningPath', JSON.stringify(pathData));
        window.dispatchEvent(new Event('storage'));

        toast({
          title: "Module Complete! 🎉",
          description: `You've unlocked the next learning module.`,
        });

        // Remove the button and redirect to learning path
        setLearningStepNumber(null);
        navigate('/learning-path');
      }
    } catch (e) {
      console.error('Failed to mark complete', e);
    }
  };

  const saveToNotes = async () => {
    if (messages.length <= 1) {
      toast({
        title: "Cannot save note",
        description: "There are no messages in this chat yet.",
        variant: "destructive"
      });
      return;
    }

    try {
      // Format chat messages into a note format
      let noteContent = '';
      messages.forEach(m => {
        if (m.id !== '1') { // Skip the default welcome message
          const roleName = m.role === 'user' ? 'You' : 'AI Tutor';
          noteContent += `### ${roleName}:\n${m.content}\n\n`;
        }
      });

      const noteTitle = learningTopic 
        ? `Notes: ${learningTopic}`
        : `Chat Session: ${new Date().toLocaleDateString()}`;

      await notesAPI.create({
        title: noteTitle,
        content: noteContent,
        category: 'Chat Saved',
      });

      toast({
        title: "Saved to Notes successfully! 📝",
        description: "You can view this conversation in your Notes section.",
        variant: "default"
      });

      // Redirect to the notes page after a short delay
      setTimeout(() => navigate('/notes'), 500);

    } catch (e: any) {
      console.error("Save to notes failed:", e);
      
      // Fallback: Save to localStorage if API fails (so Demo mode works for notes)
      try {
        const storedNotes = JSON.parse(localStorage.getItem('fallback_notes') || '[]');
        storedNotes.push({
          _id: 'note-' + Date.now(),
          title: noteTitle,
          content: noteContent,
          category: 'Chat Saved',
          tags: [],
          isPinned: false,
          color: 'cyan',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        localStorage.setItem('fallback_notes', JSON.stringify(storedNotes));
        
        toast({
          title: "Saved offline! 📝",
          description: "Saved locally since server connection failed.",
        });
        setTimeout(() => navigate('/notes'), 500);
      } catch(fallbackErr) {
        toast({
          title: "Save failed",
          description: e.message || "Could not save chat to notes. Please try again.",
          variant: "destructive"
        });
      }
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-1 pt-20 pb-4 flex flex-col">
        <div className="container mx-auto px-4 flex-1 flex flex-col lg:flex-row gap-6 max-w-7xl">
          {/* Chat Section */}
          <div className="flex-1 flex flex-col">
            {/* Header */}
            <div className="py-4 flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium">AI Tutor</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {learningStepNumber && (
                  <Button 
                    onClick={markModuleComplete} 
                    className="bg-success hover:bg-success/90 text-primary-foreground gap-2 shrink-0 border border-success"
                  >
                    <Sparkles className="w-4 h-4" />
                    Mark Module Complete
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={saveToNotes}
                  className="gap-2"
                  title="Save this conversation to Notes"
                >
                  <Save className="w-4 h-4" />
                  Save to Notes
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={startNewChat}
                  className="gap-2"
                >
                  <Plus className="w-4 h-4" />
                  New Chat
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowHistory(!showHistory)}
                  className="gap-2"
                >
                  <History className="w-4 h-4" />
                  History
                </Button>
              </div>
            </div>

            {/* Chat History Sidebar */}
            <AnimatePresence>
              {showHistory && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="glass-card p-4 mb-4 overflow-hidden"
                >
                  <h3 className="font-semibold mb-3">Recent Conversations</h3>
                  {chatHistory.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No previous conversations</p>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {chatHistory.map((chat) => (
                        <div
                          key={chat._id}
                          className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5 cursor-pointer group"
                          onClick={() => loadChat(chat._id)}
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm truncate">{chat.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(chat.updatedAt).toLocaleDateString()}
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteChat(chat._id);
                            }}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2">
              <AnimatePresence initial={false}>
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {message.role === 'assistant' && (
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0">
                        <Sparkles className="w-5 h-5 text-primary-foreground" />
                      </div>
                    )}

                    <div className={`max-w-[80%] ${message.role === 'user' ? 'order-1' : ''}`}>
                      <div className={`rounded-2xl p-4 ${message.role === 'user'
                          ? 'bg-primary text-primary-foreground rounded-br-md'
                          : 'glass-card rounded-bl-md'
                        }`}>
                        <div className="text-sm leading-relaxed">
                          {formatContent(message.content)}
                        </div>
                      </div>
                      <span className={`text-xs text-muted-foreground mt-1 block ${message.role === 'user' ? 'text-right' : ''
                        }`}>
                        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {message.role === 'user' && (
                      <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0">
                        <User className="w-5 h-5" />
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* Loading indicator */}
              {isLoading && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex gap-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div className="glass-card rounded-2xl rounded-bl-md p-4">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      <span className="text-sm text-muted-foreground">Thinking...</span>
                    </div>
                  </div>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Suggested Questions */}
            {messages.length === 1 && (
              <div className="mb-4">
                <p className="text-xs text-muted-foreground mb-3 text-center">Suggested questions</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {suggestedQuestions.map((q, i) => (
                    <motion.button
                      key={i}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      onClick={() => handleSend(q.text)}
                      className="glass-card p-3 text-left hover:bg-white/10 transition-colors flex items-center gap-3 text-sm"
                    >
                      <q.icon className="w-4 h-4 text-primary flex-shrink-0" />
                      <span className="text-muted-foreground">{q.text}</span>
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="glass-card p-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="flex gap-3"
              >
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask anything about your learning..."
                  className="flex-1 h-12 bg-white/5 border-white/10 focus:border-primary"
                  disabled={isLoading}
                />
                <Button
                  type="submit"
                  variant="hero"
                  size="icon"
                  className="h-12 w-12"
                  disabled={!input.trim() || isLoading}
                >
                  <Send className="w-5 h-5" />
                </Button>
              </form>
            </div>
          </div>

          {/* Learning Path Sidebar */}
          {showSidebar && learningPath && (
            <LearningPathSidebar
              steps={learningPath.steps}
              overallProgress={learningPath.overall_progress}
              onNavigateToPath={() => navigate('/learning-path')}
            />
          )}
        </div>
      </main>
    </div>
  );
}
