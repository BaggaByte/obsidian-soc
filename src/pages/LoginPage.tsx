import React, { useState } from 'react';
import { Shield, Lock, User, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('analyst');
  const [password, setPassword] = useState('ChangeMe@Analyst1!');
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

  const quickSelect = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b0f19] px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Logo & Title */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-950/80 border border-blue-800/80 text-blue-400 mb-3 shadow-lg">
            <Shield className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">OBSIDIAN DEFENSE</h1>
          <p className="text-xs text-slate-400 mt-1">Enterprise Security Operations Command Center</p>
        </div>

        {/* Login Form Card */}
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-6 shadow-xl space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-sm font-semibold text-slate-200">Authenticate Session</h2>
            <p className="text-xs text-slate-400 mt-0.5">Enter your SOC credentials to access real-time telemetry</p>
          </div>

          {error && (
            <div className="flex items-start gap-2 bg-rose-950/40 border border-rose-800/60 text-rose-300 text-xs rounded-md px-3 py-2.5">
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="username">
                Operator Username
              </label>
              <div className="relative">
                <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-[#0b0f19] border border-slate-700 rounded-md pl-9 pr-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
                  placeholder="analyst"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="password">
                Password
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#0b0f19] border border-slate-700 rounded-md pl-9 pr-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !username || !password}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs rounded-md py-2.5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              {isSubmitting && <Loader2 size={14} className="animate-spin" />}
              {isSubmitting ? 'Authenticating Operator...' : 'Sign In to Command Center'}
            </button>
          </form>

          {/* Quick Demo Credentials */}
          <div className="border-t border-slate-800 pt-3 space-y-2">
            <div className="text-[11px] font-medium text-slate-400">Quick-Select Pre-configured Roles:</div>
            <div className="grid grid-cols-3 gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => quickSelect('admin', 'ChangeMe@Admin1!')}
                className="p-1.5 rounded bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 text-center font-mono"
              >
                admin
              </button>
              <button
                type="button"
                onClick={() => quickSelect('analyst', 'ChangeMe@Analyst1!')}
                className="p-1.5 rounded bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 text-center font-mono"
              >
                analyst
              </button>
              <button
                type="button"
                onClick={() => quickSelect('viewer', 'ChangeMe@Viewer1!')}
                className="p-1.5 rounded bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 text-center font-mono"
              >
                viewer
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-500">
          Obsidian SOC Defense Suite • Confidential & Regulated System
        </p>
      </div>
    </div>
  );
};
