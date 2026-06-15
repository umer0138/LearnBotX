import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI, User, AuthResponse, resetBackendConnection } from '@/lib/api';

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (email: string, password: string) => Promise<void>;
    loginWithRetry: (email: string, password: string) => Promise<void>;
    register: (name: string, email: string, password: string, level?: string) => Promise<void>;
    logout: () => void;
    updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Check for existing token on mount
    useEffect(() => {
        const checkAuth = async () => {
            const token = localStorage.getItem('token');
            if (token) {
                try {
                    const userData = await authAPI.getMe();
                    setUser(userData);
                } catch (error: any) {
                    // Only clear token if it's a "genuine" auth error (e.g. 401)
                    // If it's a connection error, we keep it and maybe retry later
                    if (error.message.includes('Connection to authentication server failed') || 
                        error.message.includes('unavailable') ||
                        error.message.includes('Backend')) {
                        console.warn('📡 Auth check failed: Backend unreachable - keeping token for recovery');
                    } else {
                        console.error('🔐 Auth check failed: Token invalid or expired');
                        localStorage.removeItem('token');
                    }
                }
            }
            setIsLoading(false);
        };

        checkAuth();
    }, []);

    const login = async (email: string, password: string) => {
        const response = await authAPI.login({ email, password });
        localStorage.setItem('token', response.token);
        setUser(response);
    };

    const loginWithRetry = async (email: string, password: string) => {
        // Reset backend connection state before retrying
        resetBackendConnection();
        const response = await authAPI.loginWithRetry({ email, password });
        localStorage.setItem('token', response.token);
        setUser(response);
    };

    const register = async (name: string, email: string, password: string, level?: string) => {
        const response = await authAPI.register({ name, email, password, level });
        localStorage.setItem('token', response.token);
        setUser(response);
    };

    const logout = () => {
        localStorage.removeItem('token');
        setUser(null);
        resetBackendConnection();
    };

    const updateUser = (userData: User) => {
        setUser(userData);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isLoading,
                isAuthenticated: !!user,
                login,
                loginWithRetry,
                register,
                logout,
                updateUser,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
