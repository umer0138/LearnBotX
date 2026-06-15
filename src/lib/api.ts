import { DEMO_MODE, DEMO_USERS, DEMO_NOTES, DEMO_CHATS, getDemoStats, DEMO_PROGRESS } from './demo-data';

// Force use of local backend for auth/database - ngrok is only for Flask AI endpoints
const API_URL = 'http://localhost:5000/api';

// Get token from localStorage
const getToken = () => localStorage.getItem('token');

// Check if we should use demo mode (backend unreachable or DEMO_MODE is true)
let useDemoMode = DEMO_MODE;

// Track backend connectivity for recovery
let backendConnectionFailed = false;
let backendRetryCount = 0;

// Export function to check/reset backend status
export function resetBackendConnection() {
    backendConnectionFailed = false;
    backendRetryCount = 0;
    useDemoMode = DEMO_MODE;
}

export function getBackendStatus() {
    return {
        isFailed: backendConnectionFailed,
        retryCount: backendRetryCount,
        useDemoMode: useDemoMode,
    };
}

// Retry logic with exponential backoff (only for auth requests)
async function retryableApiRequest<T>(
    endpoint: string,
    options: RequestInit = {},
    isAuthRequest: boolean = false,
    retries: number = 3
): Promise<T> {
    let lastError: any;
    
    for (let attempt = 0; attempt < retries; attempt++) {
        try {
            const token = getToken();
            const headers: HeadersInit = {
                'Content-Type': 'application/json',
                ...(token && { Authorization: `Bearer ${token}` }),
                ...options.headers,
            };

            const response = await fetch(`${API_URL}${endpoint}`, {
                ...options,
                headers,
                signal: AbortSignal.timeout(10000), // 10 second timeout
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Something went wrong');
            }

            // Success! Reset failure state
            if (backendConnectionFailed) {
                console.log('✅ Backend connection restored!');
                backendConnectionFailed = false;
                backendRetryCount = 0;
            }

            return data;
        } catch (error: any) {
            lastError = error;
            const isNetworkError = error.message === 'Failed to fetch' || error.name === 'TypeError' || error.name === 'AbortError';
            
            if (isNetworkError && isAuthRequest && attempt < retries - 1) {
                // For auth requests, retry with exponential backoff
                const delay = Math.min(1000 * Math.pow(2, attempt), 5000); // Max 5 seconds
                console.warn(`⚠️ Auth request failed, retrying in ${delay}ms... (attempt ${attempt + 1}/${retries})`);
                await new Promise(resolve => setTimeout(resolve, delay));
                continue;
            } else if (isNetworkError) {
                backendConnectionFailed = true;
                backendRetryCount = attempt + 1;
                
                if (isAuthRequest) {
                    throw new Error('Backend is currently unavailable. Please check if the server is running on http://localhost:5000');
                } else {
                    throw new Error('DEMO_MODE');
                }
            }
            
            throw error;
        }
    }
    
    throw lastError;
}

// API request helper with fallback to demo mode
async function apiRequest<T>(
    endpoint: string,
    options: RequestInit = {},
    forceRetry: boolean = false
): Promise<T> {
    const isAuthRequest = endpoint.startsWith('/auth');
    
    // For auth requests during backend failure, allow retry
    if (forceRetry && isAuthRequest) {
        resetBackendConnection();
    }

    // If in demo mode, don't even try the API
    if (useDemoMode && !isAuthRequest) {
        throw new Error('DEMO_MODE');
    }

    try {
        // Use retryable logic for auth requests, standard for others
        if (isAuthRequest) {
            return await retryableApiRequest<T>(endpoint, options, true, 3);
        } else {
            return await retryableApiRequest<T>(endpoint, options, false, 1);
        }
    } catch (error: any) {
        if (error.message === 'Failed to fetch' || error.name === 'TypeError' || error.message.includes('unavailable')) {
            if (!isAuthRequest && !useDemoMode) {
                console.warn('⚠️ Backend unreachable, switching to demo mode for non-auth requests');
                useDemoMode = true;
            }
            
            if (isAuthRequest) {
                throw error;
            }
            
            throw new Error('DEMO_MODE');
        }
        throw error;
    }
}

// Demo mode auth functions
function demoLogin(email: string, password: string): AuthResponse | null {
    const user = DEMO_USERS.find(u => u.email === email && u.password === password);
    if (user) {
        const { password: _, ...userWithoutPassword } = user;
        return {
            ...userWithoutPassword,
            token: 'demo-token-' + user._id,
        };
    }
    return null;
}

function demoRegister(name: string, email: string, password: string, level: string): AuthResponse {
    const newUser = {
        _id: 'demo-user-' + Date.now(),
        name,
        email,
        level: level || 'beginner',
        xp: 0,
        streak: { current: 1, longest: 1, lastActive: new Date().toISOString() },
        badges: [],
        progress: { javascript: 0, react: 0, typescript: 0 },
        token: 'demo-token-' + Date.now(),
    };
    return newUser;
}

function getDemoUser(): User | null {
    const token = getToken();
    if (token?.startsWith('demo-token-')) {
        const userId = token.replace('demo-token-', '');
        const user = DEMO_USERS.find(u => u._id === userId);
        if (user) {
            const { password: _, ...userWithoutPassword } = user;
            return userWithoutPassword;
        }
        // Return first demo user as fallback
        const { password: _, ...firstUser } = DEMO_USERS[0];
        return firstUser;
    }
    return null;
}

// Auth API
export const authAPI = {
    register: async (userData: { name: string; email: string; password: string; level?: string }): Promise<AuthResponse> => {
        return await apiRequest<AuthResponse>('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData),
        });
    },

    login: async (credentials: { email: string; password: string }): Promise<AuthResponse> => {
        return await apiRequest<AuthResponse>('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials),
        });
    },

    // Retry login with backend connection reset (for when backend comes back online)
    loginWithRetry: async (credentials: { email: string; password: string }): Promise<AuthResponse> => {
        return await apiRequest<AuthResponse>('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials),
        }, true); // forceRetry = true
    },

    getMe: async (): Promise<User> => {
        return await apiRequest<User>('/auth/me');
    },

    changePassword: async (currentPassword: string, newPassword: string): Promise<{ message: string }> => {
        return await apiRequest<{ message: string }>('/auth/change-password', {
            method: 'PUT',
            body: JSON.stringify({ currentPassword, newPassword }),
        });
    },
};

// Chat API
export const chatAPI = {
    sendMessage: async (message: string, chatId?: string): Promise<ChatResponse> => {
        try {
            return await apiRequest<ChatResponse>('/chat/message', {
                method: 'POST',
                body: JSON.stringify({ message, chatId }),
            });
        } catch (error: any) {
            if (error.message === 'DEMO_MODE' || useDemoMode) {
                // Demo AI responses
                const responses = [
                    "That's a great question! In demo mode, I can provide basic responses. The key concept here involves understanding the fundamentals first, then building up to more complex topics.",
                    "I'm running in demo mode right now. For full AI-powered responses, please connect to the backend. But I can tell you that practice is the best way to learn programming!",
                    "Demo mode active! This is a simulated response. When connected to the backend, you'll get real AI-powered tutoring with Gemini.",
                ];
                return {
                    chatId: chatId || 'demo-chat-' + Date.now(),
                    message: {
                        role: 'assistant',
                        content: responses[Math.floor(Math.random() * responses.length)],
                        timestamp: new Date().toISOString(),
                    },
                };
            }
            throw error;
        }
    },

    getHistory: async (): Promise<ChatHistory[]> => {
        try {
            return await apiRequest<ChatHistory[]>('/chat/history');
        } catch (error: any) {
            if (error.message === 'DEMO_MODE' || useDemoMode) {
                return DEMO_CHATS;
            }
            throw error;
        }
    },

    getChat: async (chatId: string): Promise<Chat> => {
        try {
            return await apiRequest<Chat>(`/chat/${chatId}`);
        } catch (error: any) {
            if (error.message === 'DEMO_MODE' || useDemoMode) {
                const chat = DEMO_CHATS.find(c => c._id === chatId);
                if (chat) return chat;
                throw new Error('Chat not found');
            }
            throw error;
        }
    },

    deleteChat: async (chatId: string): Promise<{ message: string }> => {
        try {
            return await apiRequest<{ message: string }>(`/chat/${chatId}`, { method: 'DELETE' });
        } catch (error: any) {
            if (error.message === 'DEMO_MODE' || useDemoMode) {
                return { message: 'Chat deleted (demo mode)' };
            }
            throw error;
        }
    },
};

// Notes API with demo storage
let demoNotes = [...DEMO_NOTES];

export const notesAPI = {
    getAll: async (): Promise<Note[]> => {
        try {
            return await apiRequest<Note[]>('/notes');
        } catch (error: any) {
            if (error.message === 'DEMO_MODE' || useDemoMode) {
                return demoNotes;
            }
            throw error;
        }
    },

    create: async (note: Partial<Note>): Promise<Note> => {
        try {
            return await apiRequest<Note>('/notes', {
                method: 'POST',
                body: JSON.stringify(note),
            });
        } catch (error: any) {
            if (error.message === 'DEMO_MODE' || useDemoMode) {
                const newNote: Note = {
                    _id: 'note-' + Date.now(),
                    title: note.title || 'Untitled',
                    content: note.content || '',
                    category: note.category || 'General',
                    tags: note.tags || [],
                    isPinned: false,
                    color: note.color || 'cyan',
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                };
                demoNotes.push(newNote);
                return newNote;
            }
            throw error;
        }
    },

    update: async (id: string, note: Partial<Note>): Promise<Note> => {
        try {
            return await apiRequest<Note>(`/notes/${id}`, {
                method: 'PUT',
                body: JSON.stringify(note),
            });
        } catch (error: any) {
            if (error.message === 'DEMO_MODE' || useDemoMode) {
                const index = demoNotes.findIndex(n => n._id === id);
                if (index >= 0) {
                    demoNotes[index] = { ...demoNotes[index], ...note, updatedAt: new Date().toISOString() };
                    return demoNotes[index];
                }
                throw new Error('Note not found');
            }
            throw error;
        }
    },

    delete: async (id: string): Promise<{ message: string }> => {
        try {
            return await apiRequest<{ message: string }>(`/notes/${id}`, { method: 'DELETE' });
        } catch (error: any) {
            if (error.message === 'DEMO_MODE' || useDemoMode) {
                demoNotes = demoNotes.filter(n => n._id !== id);
                return { message: 'Note deleted (demo mode)' };
            }
            throw error;
        }
    },
};

// Progress API
export const progressAPI = {
    get: async (): Promise<Progress> => {
        try {
            return await apiRequest<Progress>('/progress');
        } catch (error: any) {
            if (error.message === 'DEMO_MODE' || useDemoMode) {
                return DEMO_PROGRESS;
            }
            throw error;
        }
    },

    updateStep: async (stepId: number, data: { progress?: number; lessonId?: number }): Promise<Progress> => {
        try {
            return await apiRequest<Progress>(`/progress/step/${stepId}`, {
                method: 'PUT',
                body: JSON.stringify(data),
            });
        } catch (error: any) {
            if (error.message === 'DEMO_MODE' || useDemoMode) {
                return DEMO_PROGRESS;
            }
            throw error;
        }
    },

    recordQuiz: async (quizData: { quizId: string; topic: string; score: number; totalQuestions: number }): Promise<QuizResult> => {
        try {
            return await apiRequest<QuizResult>('/progress/quiz', {
                method: 'POST',
                body: JSON.stringify(quizData),
            });
        } catch (error: any) {
            if (error.message === 'DEMO_MODE' || useDemoMode) {
                const percentage = Math.round((quizData.score / quizData.totalQuestions) * 100);
                const xpGained = quizData.score * 20;
                return {
                    progress: DEMO_PROGRESS,
                    xpGained,
                    percentage,
                };
            }
            throw error;
        }
    },

    getStats: async (): Promise<Stats> => {
        try {
            return await apiRequest<Stats>('/progress/stats');
        } catch (error: any) {
            if (error.message === 'DEMO_MODE' || useDemoMode) {
                return getDemoStats('demo');
            }
            throw error;
        }
    },
};

// Quiz API - Orchestration with Qwen-Universal-Teacher via Flask
const FLASK_API_BASE_URL = import.meta.env.VITE_FLASK_API_URL || "https://untidy-carload-freebie.ngrok-free.dev";

export const quizAPI = {
    /**
     * Generate quiz from PDF using Qwen-Universal-Teacher
     * Sends to Express backend which forwards to Flask
     * Also includes learning_path data when available
     */
    generateFromPdf: async (pdfFile: File, difficulty: string, history?: string): Promise<{ quiz: any[]; learning_path?: any; source?: string; model?: string }> => {
        const formData = new FormData();
        formData.append('pdf', pdfFile);
        formData.append('tier', difficulty);
        if (history) formData.append('history', history);

        // Use Express backend as orchestrator
        if (useDemoMode) {
            throw new Error('DEMO_MODE');
        }

        try {
            console.log('🚀 Sending PDF to Qwen backend via Express...');
            const token = getToken();
            const response = await fetch(`${API_URL}/quiz/generate-from-pdf`, {
                method: 'POST',
                body: formData,
                headers: {
                    ...(token && { Authorization: `Bearer ${token}` }),
                },
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to generate quiz from PDF');
            }

            console.log('✅ Qwen backend generated quiz successfully!');
            console.log(`Model: ${data.model || 'Qwen-Universal-Teacher-v1'}`);
            console.log('📚 Learning path included:', data.learning_path ? 'yes' : 'no');
            return data;
        } catch (error: any) {
            console.error('❌ Quiz Generation Error:', error.message);
            throw error;
        }
    },

    /**
     * Check answer using Qwen-Universal-Teacher progress analysis
     * Evaluates student answer and tracks progress
     */
    checkAnswer: async (questionObj: any, userChoice: number, difficulty?: string, context?: string, history?: string): Promise<{ is_correct: boolean; feedback: string }> => {
        if (!questionObj || userChoice === undefined) {
            throw new Error('Question object and user choice are required');
        }

        if (useDemoMode) {
            throw new Error('DEMO_MODE');
        }

        try {
            console.log('📝 Sending answer to Qwen backend for progress analysis...');
            const token = getToken();
            const response = await fetch(`${API_URL}/quiz/check-answer`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token && { Authorization: `Bearer ${token}` }),
                },
                body: JSON.stringify({
                    question_obj: questionObj,
                    user_choice: userChoice,
                    difficulty: difficulty || 'medium',
                    context: context || '',
                    history: history || ''
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to check answer');
            }

            console.log('✅ Qwen backend progress analysis completed!');
            return data;
        } catch (error: any) {
            console.error('❌ Answer Check Error:', error.message);
            throw error;
        }
    }
};

// Types
export interface User {
    _id: string;
    name: string;
    email: string;
    level: string;
    xp: number;
    streak: {
        current: number;
        longest: number;
        lastActive: string;
    };
    badges: Array<{ id: string; name: string; earnedAt: string }>;
    progress: {
        javascript: number;
        react: number;
        typescript: number;
    };
}

export interface AuthResponse extends User {
    token: string;
}

export interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
}

export interface ChatResponse {
    chatId: string;
    message: ChatMessage;
}

export interface Chat {
    _id: string;
    title: string;
    messages: ChatMessage[];
    createdAt: string;
    updatedAt: string;
}

export interface ChatHistory {
    _id: string;
    title: string;
    updatedAt: string;
    messages: ChatMessage[];
}

export interface Note {
    _id: string;
    title: string;
    content: string;
    category: string;
    tags: string[];
    isPinned: boolean;
    color: string;
    createdAt: string;
    updatedAt: string;
}

export interface LearningStep {
    stepId: number;
    title: string;
    status: 'locked' | 'current' | 'completed';
    progress: number;
    completedLessons: Array<{ lessonId: number; completedAt: string }>;
    startedAt?: string;
    completedAt?: string;
}

export interface Progress {
    _id: string;
    learningPath: LearningStep[];
    quizzes: Array<{
        quizId: string;
        topic: string;
        score: number;
        totalQuestions: number;
        completedAt: string;
    }>;
    totalXP: number;
    currentTopic: string;
}

export interface QuizResult {
    progress: Progress;
    xpGained: number;
    percentage: number;
}

export interface Stats {
    xp: number;
    streak: {
        current: number;
        longest: number;
    };
    badges: Array<{ id: string; name: string; earnedAt: string }>;
    overallProgress: number;
    completedSteps: number;
    totalSteps: number;
    avgQuizScore: number;
    lastQuizScore: number;
    totalQuizzes: number;
}
