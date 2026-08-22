import React, { useState } from 'react';
import { Shield, Lock, User, Loader2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password || isSubmitting) return;

    setError(null);
    setIsSubmitting(true);
    const result = await login(username, password);
    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0e17] px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="p-3 rounded-lg bg-[#0f1420] border border-[#1e2433] mb-3">
            <Shield size={32} className="text-[#00ff9d]" />
          </div>
          <h1 className="text-xl font-bold text-[#e0e0e0] tracking-wide">OBSIDIAN SOC</h1>
          <p className="text-xs text-[#5a6478] mt-1">Command Center Access</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[#0f1420] border border-[#1e2433] rounded-lg p-6 space-y-4"
        >
          {error && (
            <div className="flex items-start gap-2 bg-[#2a0a0a] border border-[#ff4757]/40 text-[#ff4757] text-xs rounded-md px-3 py-2">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs text-[#5a6478] mb-1.5" htmlFor="username">
              Username
            </label>
            <div className="relative">
              <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5a6478]" />
              <input
                id="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-[#0a0e17] border border-[#1e2433] rounded-md pl-9 pr-3 py-2 text-sm text-[#e0e0e0] focus:outline-none focus:border-[#00ff9d]/50"
                placeholder="analyst"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#5a6478] mb-1.5" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5a6478]" />
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#0a0e17] border border-[#1e2433] rounded-md pl-9 pr-3 py-2 text-sm text-[#e0e0e0] focus:outline-none focus:border-[#00ff9d]/50"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !username || !password}
            className="w-full flex items-center justify-center gap-2 bg-[#00ff9d] text-[#0a0e17] font-semibold text-sm rounded-md py-2.5 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#00e08a] transition-colors"
          >
            {isSubmitting && <Loader2 size={14} className="animate-spin" />}
            {isSubmitting ? 'Authenticating…' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-[10px] text-[#5a6478] mt-6">
          All access is authenticated and logged. Unauthorized use is prohibited.
        </p>
      </div>
    </div>
  );
};
