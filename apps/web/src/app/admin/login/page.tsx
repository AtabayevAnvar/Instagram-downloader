"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Shield, ArrowRight } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { apiClient } from "../../../lib/api-client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@instasave.app");
  const [password, setPassword] = useState("AdminPassword123!");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      await apiClient.adminLogin(email, password);
      router.push("/admin");
    } catch (err: any) {
      setError(err.message || "Kirishda xatolik yuz berdi");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-border rounded-lg shadow-md p-6 sm:p-8">
        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-primary-light text-primary rounded-full flex items-center justify-center mx-auto mb-3">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-textPrimary">InstaSave Admin</h1>
          <p className="text-xs text-textSecondary mt-1">
            Xavfsiz boshqaruv paneliga kirish
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 text-status-error border border-status-error/30 rounded-md text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-textPrimary mb-1">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-border rounded-md focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-textPrimary mb-1">
              Parol
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-border rounded-md focus:outline-none focus:border-primary"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isLoading}
            className="w-full mt-2"
          >
            <span>Tizimga kirish</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-[11px] text-textSecondary">
            Standart test ma'lumotlari to'ldirilgan.
          </p>
        </div>
      </div>
    </div>
  );
}
