import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Navbar } from '@/components/layout/Navbar';
import {
  Settings as SettingsIcon,
  Sun,
  Moon,
  Bell,
  Globe,
  Shield,
  Trash2,
  LogOut,
  User,
  Palette,
  Volume2,
  Eye,
  Loader2,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { authAPI } from '@/lib/api';

export default function Settings() {
  const { user, logout } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordLoading, setPasswordLoading] = useState(false);

  const [settings, setSettings] = useState({
    theme: theme,
    notifications: {
      quizReminders: true,
      achievementAlerts: true,
      weeklyProgress: true,
    },
    language: language,
    accessibility: {
      reduceMotion: false,
      highContrast: false,
      soundEffects: true,
    }
  });

  const updateNotification = (key: keyof typeof settings.notifications) => {
    setSettings({
      ...settings,
      notifications: {
        ...settings.notifications,
        [key]: !settings.notifications[key],
      },
    });
    saveSettings();
  };

  const updateAccessibility = (key: keyof typeof settings.accessibility) => {
    setSettings({
      ...settings,
      accessibility: {
        ...settings.accessibility,
        [key]: !settings.accessibility[key],
      },
    });

    // Apply accessibility changes to document
    if (key === 'reduceMotion') {
      const newValue = !settings.accessibility.reduceMotion;
      document.documentElement.style.setProperty(
        '--animation-duration',
        newValue ? '0s' : '0.3s'
      );
      if (newValue) {
        document.documentElement.classList.add('reduce-motion');
      } else {
        document.documentElement.classList.remove('reduce-motion');
      }
    } else if (key === 'highContrast') {
      const newValue = !settings.accessibility.highContrast;
      if (newValue) {
        document.documentElement.classList.add('high-contrast');
      } else {
        document.documentElement.classList.remove('high-contrast');
      }
    } else if (key === 'soundEffects') {
      const newValue = !settings.accessibility.soundEffects;
      localStorage.setItem('soundEffects', JSON.stringify(newValue));
    }

    saveSettings();
  };

  const handleChangePassword = async () => {
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      toast({
        title: 'Error',
        description: 'All fields are required',
        variant: 'destructive',
      });
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast({
        title: 'Error',
        description: 'New passwords do not match',
        variant: 'destructive',
      });
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      toast({
        title: 'Error',
        description: 'Password must be at least 6 characters',
        variant: 'destructive',
      });
      return;
    }

    setPasswordLoading(true);
    try {
      await authAPI.changePassword(passwordForm.currentPassword, passwordForm.newPassword);
      toast({
        title: 'Success',
        description: 'Password changed successfully',
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setShowPasswordModal(false);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to change password',
        variant: 'destructive',
      });
    } finally {
      setPasswordLoading(false);
    }
  };

  const saveSettings = async () => {
    setIsSaving(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 500));
    setIsSaving(false);
    toast({
      title: "Settings saved",
      description: "Your preferences have been updated",
    });
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    toast({
      title: "Logged out",
      description: "See you next time!",
    });
  };

  const handleDeleteAccount = () => {
    toast({
      title: "Account deletion",
      description: "Please contact support to delete your account",
      variant: "destructive",
    });
  };

  const settingSections = [
    {
      id: 'appearance',
      title: 'Appearance',
      icon: Palette,
      content: (
        <div className="grid grid-cols-2 gap-4">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              setTheme('light');
              setSettings({ ...settings, theme: 'light' });
              toast({
                title: 'Theme Changed',
                description: 'Light mode activated',
              });
            }}
            className={`p-4 rounded-xl border-2 transition-all ${settings.theme === 'light'
                ? 'border-primary bg-primary/10'
                : 'border-white/10 hover:border-white/20'
              }`}
          >
            <div className="w-12 h-12 rounded-xl bg-white mx-auto mb-3 flex items-center justify-center">
              <Sun className="w-6 h-6 text-yellow-500" />
            </div>
            <p className="font-medium">{t('light')}</p>
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              setTheme('dark');
              setSettings({ ...settings, theme: 'dark' });
              toast({
                title: 'Theme Changed',
                description: 'Dark mode activated',
              });
            }}
            className={`p-4 rounded-xl border-2 transition-all ${settings.theme === 'dark'
                ? 'border-primary bg-primary/10'
                : 'border-white/10 hover:border-white/20'
              }`}
          >
            <div className="w-12 h-12 rounded-xl bg-slate-800 mx-auto mb-3 flex items-center justify-center">
              <Moon className="w-6 h-6 text-blue-400" />
            </div>
            <p className="font-medium">{t('dark')}</p>
          </motion.button>
        </div>
      )
    },
    {
      id: 'notifications',
      title: 'Notifications',
      icon: Bell,
      content: (
        <div className="space-y-4">
          {[
            { key: 'quizReminders', label: 'quizReminders', description: 'getRemindedQuiz' },
            { key: 'achievementAlerts', label: 'achievementAlerts', description: 'notificationsUnlock' },
            { key: 'weeklyProgress', label: 'weeklyProgress', description: 'weeklySummary' },
          ].map((item, index) => (
            <motion.div
              key={item.key}
              className="flex items-center justify-between py-3 px-4 rounded-xl bg-white/5"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <div>
                <Label className="font-medium">{t(item.label as any)}</Label>
                <p className="text-sm text-muted-foreground">{t(item.description as any)}</p>
              </div>
              <Switch
                checked={settings.notifications[item.key as keyof typeof settings.notifications]}
                onCheckedChange={() => updateNotification(item.key as keyof typeof settings.notifications)}
              />
            </motion.div>
          ))}
        </div>
      )
    },
    {
      id: 'language',
      title: 'Language',
      icon: Globe,
      content: (
        <div className="grid grid-cols-2 gap-4">
          {['en', 'ur'].map((lang, index) => {
            const langLabel = lang === 'en' ? 'English' : 'اردو (Urdu)';
            return (
              <motion.button
                key={lang}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setSettings({ ...settings, language: lang as any });
                  setLanguage(lang as any);
                  toast({
                    title: lang === 'en' ? 'Language Changed' : 'زبان تبدیل کر دی گئی',
                    description: lang === 'en' ? 'English selected' : 'اردو منتخب کر دی گئی',
                  });
                }}
                className={`px-6 py-4 rounded-xl text-sm font-medium transition-all ${settings.language === lang
                    ? 'bg-primary/20 border-2 border-primary text-primary'
                    : 'bg-white/5 border border-white/10 text-muted-foreground hover:bg-white/10'
                  }`}
              >
                {langLabel}
              </motion.button>
            );
          })}
        </div>
      )
    },
    {
      id: 'accessibility',
      title: 'Accessibility',
      icon: Eye,
      content: (
        <div className="space-y-4">
          {[
            { key: 'reduceMotion', label: 'reduceMotion', description: 'minimizeAnimations', icon: Eye },
            { key: 'highContrast', label: 'highContrast', description: 'increaseText', icon: Sun },
            { key: 'soundEffects', label: 'soundEffects', description: 'playSounds', icon: Volume2 },
          ].map((item, index) => (
            <motion.div
              key={item.key}
              className="flex items-center justify-between py-3 px-4 rounded-xl bg-white/5"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <div className="flex items-center gap-3">
                <item.icon className="w-5 h-5 text-muted-foreground" />
                <div>
                  <Label className="font-medium">{t(item.label as any)}</Label>
                  <p className="text-sm text-muted-foreground">{t(item.description as any)}</p>
                </div>
              </div>
              <Switch
                checked={settings.accessibility[item.key as keyof typeof settings.accessibility]}
                onCheckedChange={() => updateAccessibility(item.key as keyof typeof settings.accessibility)}
              />
            </motion.div>
          ))}
        </div>
      )
    },
    {
      id: 'account',
      title: 'Account',
      icon: Shield,
      content: (
        <div className="space-y-3">
          <div className="p-4 rounded-xl bg-white/5 mb-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                <User className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="font-medium">{user?.name || 'User'}</p>
                <p className="text-sm text-muted-foreground">{user?.email || 'email@example.com'}</p>
              </div>
            </div>
          </div>

          <Button 
            variant="ghost" 
            className="w-full justify-start h-12"
            onClick={() => setShowPasswordModal(true)}
          >
            <Shield className="w-4 h-4 mr-3" />
            {t('changePassword')}
          </Button>
          <Button variant="ghost" className="w-full justify-start h-12 text-warning hover:text-warning" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-3" />
            {t('signOut')}
          </Button>
          <Button variant="ghost" className="w-full justify-start h-12 text-destructive hover:text-destructive" onClick={handleDeleteAccount}>
            <Trash2 className="w-4 h-4 mr-3" />
            {t('deleteAccount')}
          </Button>
        </div>
      )
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-24 pb-12">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            {/* Header */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center mb-12"
            >
              <motion.div
                className="w-16 h-16 rounded-2xl bg-gradient-to-br from-muted to-muted-foreground mx-auto mb-6 flex items-center justify-center"
                animate={{ rotate: [0, 5, 0, -5, 0] }}
                transition={{ duration: 5, repeat: Infinity }}
              >
                <SettingsIcon className="w-8 h-8 text-primary-foreground" />
              </motion.div>
              <h1 className="font-display text-3xl md:text-4xl font-bold mb-4">
                {t('settingsTitle')}
              </h1>
              <p className="text-muted-foreground">
                {t('customizeExperience')}
              </p>
            </motion.div>

            {/* Settings Sections */}
            {settingSections.map((section, index) => (
              <motion.div
                key={section.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
                className="glass-card p-6 mb-6"
              >
                <h2 className="font-display text-lg font-semibold mb-4 flex items-center gap-2">
                  <section.icon className="w-5 h-5 text-primary" />
                  {t(section.title.toLowerCase() as any)}
                </h2>
                {section.content}
              </motion.div>
            ))}

            {/* Save indicator */}
            {isSaving && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-primary-foreground shadow-lg"
              >
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </motion.div>
            )}

            {/* Change Password Modal */}
            <AnimatePresence>
              {showPasswordModal && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center"
                  onClick={() => setShowPasswordModal(false)}
                >
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-background border border-white/10 rounded-2xl p-6 max-w-md w-full mx-4 shadow-xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-xl font-bold">{t('changePassword')}</h3>
                      <button
                        onClick={() => setShowPasswordModal(false)}
                        className="p-1 hover:bg-white/10 rounded-lg transition"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <Label className="mb-2 block">{t('currentPassword') || 'Current Password'}</Label>
                        <Input
                          type="password"
                          placeholder="Enter current password"
                          value={passwordForm.currentPassword}
                          onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                          className="bg-white/5 border-white/10"
                        />
                      </div>

                      <div>
                        <Label className="mb-2 block">{t('newPassword') || 'New Password'}</Label>
                        <Input
                          type="password"
                          placeholder="Enter new password"
                          value={passwordForm.newPassword}
                          onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                          className="bg-white/5 border-white/10"
                        />
                      </div>

                      <div>
                        <Label className="mb-2 block">{t('confirmPassword') || 'Confirm Password'}</Label>
                        <Input
                          type="password"
                          placeholder="Confirm new password"
                          value={passwordForm.confirmPassword}
                          onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                          className="bg-white/5 border-white/10"
                        />
                      </div>
                    </div>

                    <div className="flex gap-3 mt-6">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => setShowPasswordModal(false)}
                      >
                        {t('cancel') || 'Cancel'}
                      </Button>
                      <Button
                        className="flex-1"
                        onClick={handleChangePassword}
                        disabled={passwordLoading}
                      >
                        {passwordLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          t('changePassword')
                        )}
                      </Button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
}
