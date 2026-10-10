import { useTranslation } from 'react-i18next';
import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import Label from '@/components/form/Label';
import Input from '@/components/form/input/InputField';
import Button from '@/components/ui/button/Button';
import { EyeCloseIcon, EyeIcon } from '@/icons';
import { useAuth } from '@/context/AuthContext';
import Alert from '@/components/ui/alert/Alert';

export default function SignInForm() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!email || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const data = await login({ email, password });
      const role = data.user?.role?.name;

      if (role === 'admin') {
        navigate('/admin/dashboard');
      } else if (role === 'teacher') {
        navigate('/teacher/dashboard');
      } else {
        navigate('/student/dashboard');
      }
    } catch (err: any) {
      const msg = err?.message || 'Invalid email or password. Try the demo buttons above.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
    setLoading(true);

    login({ email: demoEmail, password: demoPass })
      .then((data) => {
        const role = data.user?.role?.name;
        if (role === 'admin') navigate('/admin/dashboard');
        else if (role === 'teacher') navigate('/teacher/dashboard');
        else navigate('/student/dashboard');
      })
      .catch((err: any) => {
        const msg = err?.message || 'Quick login failed.';
        setError(msg);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="flex flex-1 flex-col justify-center mx-auto w-full max-w-md py-6">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <span className="w-8 h-8 rounded-lg bg-brand-500 text-white flex items-center justify-center font-bold text-sm">
            SU
          </span>
          <span className="text-xs font-bold text-brand-500 uppercase tracking-widest">
            SUEMS Portal
          </span>
        </div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">
          Smart University Exam System
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Sign in to access your examinations, results & analytics.
        </p>
      </div>

      {/* Demo Credentials Quick Switcher */}
      <div className="mb-6 p-4 rounded-xl bg-gray-50 dark:bg-gray-800/80 border border-gray-200/80 dark:border-gray-700">
        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider block mb-2">
          🚀 Demo Mode — click to sign in instantly:
        </span>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => handleQuickLogin('admin@demo.com', 'demo')}
            className="py-1.5 px-2 bg-white dark:bg-gray-700 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/20 text-gray-700 dark:text-gray-200 text-xs font-semibold rounded-lg border border-gray-200 dark:border-gray-600 transition"
          >
            👨‍💼 Admin
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleQuickLogin('teacher@demo.com', 'demo')}
            className="py-1.5 px-2 bg-white dark:bg-gray-700 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/20 text-gray-700 dark:text-gray-200 text-xs font-semibold rounded-lg border border-gray-200 dark:border-gray-600 transition"
          >
            👨‍🏫 Teacher
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleQuickLogin('student@demo.com', 'demo')}
            className="py-1.5 px-2 bg-white dark:bg-gray-700 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/20 text-gray-700 dark:text-gray-200 text-xs font-semibold rounded-lg border border-gray-200 dark:border-gray-600 transition"
          >
            🎓 Student
          </button>
        </div>
        <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-2 text-center">
          All demo accounts use password: <strong>demo</strong>
        </p>
      </div>

      {error && (
        <div className="mb-4">
          <Alert variant="error" title="Sign In Error" message={error} />
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <Label htmlFor="signin-email">
            University Email <span className="text-error-500">*</span>
          </Label>
          <Input
            id="signin-email"
            autoComplete="username"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g. admin@versity.edu"
            required
          />
        </div>

        <div>
          <Label htmlFor="signin-password">
            Password <span className="text-error-500">*</span>
          </Label>
          <div className="relative">
            <Input
              id="signin-password"
              autoComplete="current-password"
              className="pe-12"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
            <button type="button" aria-label={t(showPassword ? "upgrade.hidePassword" : "upgrade.showPassword")} aria-pressed={showPassword}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-e-4 top-1/2 -translate-y-1/2 cursor-pointer z-30"
            >
              {showPassword ? (
                <EyeIcon className="size-5 fill-gray-500 dark:fill-gray-400" />
              ) : (
                <EyeCloseIcon className="size-5 fill-gray-500 dark:fill-gray-400" />
              )}
            </button>
          </div>
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            className="w-full justify-center"
            size="md"
            disabled={loading}
          >
            {loading ? 'Authenticating...' : 'Sign In to Portal'}
          </Button>
        </div>
      </form>
    </div>
  );
}
