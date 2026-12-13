import React, { useState, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../common/Toast';
import { Sparkles, ShieldCheck, ArrowRight } from 'lucide-react';
import { Interactive3DCore } from '../common/Interactive3DCore';
import { GlowCard } from '../motion';

const AuthReactorScene = lazy(() => import('../three/AuthReactorScene'));

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  fullScreen?: boolean;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, fullScreen = false }) => {
  const { login, signup, forgotPassword, loginAsDemo, isLoading } = useAuth();
  const { reduceEffects } = useTheme();
  const toast = useToast();
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [isPortalTransition, setIsPortalTransition] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    university: '',
    major: '',
  });

  const triggerPortalAndClose = (callback: () => void) => {
    if (reduceEffects) {
      callback();
      onClose();
      return;
    }
    setIsPortalTransition(true);
    setTimeout(() => {
      callback();
      onClose();
    }, 380);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email) {
      toast.error('Please enter your email address');
      return;
    }

    if (mode === 'login') {
      await login(formData.email, formData.password);
      toast.success('Welcome back to AI StudyOS');
      triggerPortalAndClose(() => {});
    } else if (mode === 'signup') {
      if (!formData.name) {
        toast.error('Please enter your full name');
        return;
      }
      await signup(formData);
      toast.success('Your student workspace is ready');
      triggerPortalAndClose(() => {});
    } else if (mode === 'forgot') {
      await forgotPassword(formData.email);
      toast.info('Password reset instructions sent to your email');
      setMode('login');
    }
  };

  const handleDemo = () => {
    triggerPortalAndClose(() => {
      loginAsDemo();
      toast.success('Loaded student demo workspace');
    });
  };

  const formContent = (
    <form onSubmit={handleSubmit} className="space-y-4">
      {mode === 'signup' && (
        <Input
          label="Full Name"
          placeholder="e.g. Alex Rivera"
          value={formData.name}
          onChange={e => setFormData({ ...formData, name: e.target.value })}
          required
        />
      )}

      <Input
        label="Student Email"
        type="email"
        placeholder="e.g. student@university.edu"
        value={formData.email}
        onChange={e => setFormData({ ...formData, email: e.target.value })}
        required
      />

      {mode !== 'forgot' && (
        <Input
          label="Password"
          type="password"
          placeholder="••••••••"
          value={formData.password}
          onChange={e => setFormData({ ...formData, password: e.target.value })}
          required
        />
      )}

      {mode === 'signup' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="University"
            placeholder="e.g. AJIET / VTU"
            value={formData.university}
            onChange={e => setFormData({ ...formData, university: e.target.value })}
          />
          <Input
            label="Major"
            placeholder="e.g. CSE (AI & ML)"
            value={formData.major}
            onChange={e => setFormData({ ...formData, major: e.target.value })}
          />
        </div>
      )}

      <div className="pt-2 space-y-2.5">
        <Button
          type="submit"
          className="w-full shadow-hud-cyan"
          disabled={isLoading || isPortalTransition}
          icon={!isLoading ? <ArrowRight className="w-4 h-4" /> : undefined}
        >
          {isLoading
            ? 'Initializing Core...'
            : mode === 'login'
            ? 'Enter Command Center'
            : mode === 'signup'
            ? 'Create Workspace'
            : 'Send Reset Link'}
        </Button>

        {mode === 'login' && (
          <Button
            type="button"
            variant="outline"
            className="w-full text-xs"
            disabled={isPortalTransition}
            onClick={handleDemo}
            icon={<Sparkles className="w-3.5 h-3.5 text-hud-gold" />}
          >
            Continue with Demo Workspace
          </Button>
        )}
      </div>

      <div className="flex items-center justify-between pt-3 text-xs text-muted-foreground border-t border-border/70">
        {mode === 'login' ? (
          <>
            <button
              type="button"
              onClick={() => setMode('forgot')}
              className="hover:text-foreground transition-colors"
            >
              Forgot password?
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className="text-primary hover:underline font-medium"
            >
              Create account
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setMode('login')}
            className="text-primary hover:underline font-medium mx-auto"
          >
            Back to Sign In
          </button>
        )}
      </div>

      <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground/80">
        <ShieldCheck className="w-3.5 h-3.5 text-success" />
        <span>Local-first &amp; private student workspace</span>
      </div>
    </form>
  );

  if (fullScreen) {
    if (!isOpen) return null;
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={
              isPortalTransition
                ? { opacity: 0, scale: 1.12, filter: 'blur(12px)' }
                : { opacity: 1, scale: 1, y: 0 }
            }
            transition={{ duration: 0.32, ease: [0.2, 0.9, 0.3, 1] }}
            className="w-full max-w-4xl relative z-10"
          >
            <GlowCard
              accent="cyan"
              animatedBorder
              className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
            >
              <div className="md:col-span-6 space-y-3">
                {reduceEffects ? (
                  <div className="h-64 flex flex-col items-center justify-center rounded-2xl bg-[#05060A] border border-hud-cyan/20">
                    <Interactive3DCore size={160} label="AI StudyOS" sublabel="HUD Core Ready" />
                  </div>
                ) : (
                  <Suspense
                    fallback={
                      <div className="h-64 md:h-80 flex flex-col items-center justify-center rounded-2xl bg-[#05060A] border border-hud-cyan/20">
                        <Interactive3DCore size={150} label="Initializing 3D Core..." />
                      </div>
                    }
                  >
                    <AuthReactorScene />
                  </Suspense>
                )}
                <p className="text-[11px] text-muted-foreground text-center font-mono">
                  Personalized AI Learning • PDF Q&amp;A • Adaptive Exam Engine
                </p>
              </div>

              <div className="md:col-span-6">
                <div className="mb-5">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-primary">
                    System Authentication
                  </span>
                  <h2 className="font-heading text-2xl font-bold text-hud-gradient tracking-tight mt-0.5">
                    {mode === 'login' ? 'AI StudyOS Access' : mode === 'signup' ? 'Initialize Workspace' : 'Reset Credentials'}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    {mode === 'login'
                      ? 'Sign in to enter your holographic command center.'
                      : mode === 'signup'
                      ? 'Set up your personal academic command center.'
                      : 'Enter your email to receive reset instructions.'}
                  </p>
                </div>

                {formContent}
              </div>
            </GlowCard>
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        mode === 'login'
          ? 'Sign in to StudyOS'
          : mode === 'signup'
          ? 'Create Student Workspace'
          : 'Reset Your Password'
      }
      description={
        mode === 'login'
          ? 'Enter your academic credentials to access your operating system'
          : mode === 'signup'
          ? 'Join StudyOS to organize your entire academic life'
          : 'We will send a secure reset link to your email address'
      }
      maxWidth="sm"
    >
      {formContent}
    </Modal>
  );
};
