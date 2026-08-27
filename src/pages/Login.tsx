import React from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { useAuth, UserRole } from '@/store/AuthContext';
import { Activity, ShieldAlert, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = (role: UserRole) => {
    login(role);
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="mx-auto w-12 h-12 bg-white rounded-xl shadow-sm border border-zinc-200 flex items-center justify-center mb-4">
            <Activity className="h-6 w-6 text-zinc-900" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Lab/OS Login</h1>
          <p className="text-sm text-zinc-500 mt-2 uppercase tracking-widest">Hospital Optimization & Numerical Lab</p>
        </div>

        <Card className="border-zinc-200 shadow-sm bg-white overflow-hidden">
          <CardHeader className="pb-4 border-b border-zinc-100 bg-zinc-50/50">
            <CardTitle className="text-lg">Select Profile</CardTitle>
            <p className="text-sm text-zinc-500 mt-1.5">Choose your access level to enter the workspace.</p>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <button
              onClick={() => handleLogin('admin')}
              className="w-full flex items-center gap-4 p-4 rounded-lg border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 transition-all text-left group"
            >
              <div className="h-10 w-10 rounded-full bg-zinc-100 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                <ShieldAlert className="h-5 w-5 text-zinc-900" />
              </div>
              <div>
                <div className="font-semibold text-zinc-900 text-sm">System Administrator</div>
                <div className="text-xs text-zinc-500 mt-0.5">Full access to optimization engines & numerical lab</div>
              </div>
            </button>

            <button
              onClick={() => handleLogin('staff')}
              className="w-full flex items-center gap-4 p-4 rounded-lg border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 transition-all text-left group"
            >
              <div className="h-10 w-10 rounded-full bg-zinc-100 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                <Users className="h-5 w-5 text-zinc-900" />
              </div>
              <div>
                <div className="font-semibold text-zinc-900 text-sm">Clinical Staff</div>
                <div className="text-xs text-zinc-500 mt-0.5">View-only access to allocation dashboards</div>
              </div>
            </button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
