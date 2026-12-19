"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Server,
  Settings,
  ShieldAlert,
  ListOrdered,
  LogOut,
  RefreshCw,
  CheckCircle,
} from "lucide-react";
import { apiClient, ApiError } from "../../lib/api-client";
import { Button } from "../../components/ui/Button";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"analytics" | "jobs" | "providers" | "settings" | "reports">("analytics");
  const [analytics, setAnalytics] = useState<any>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const loadAllData = async () => {
    setIsLoading(true);
    try {
      const [an, jb, pr, st, rp] = await Promise.allSettled([
        apiClient.getAdminAnalytics(),
        apiClient.getAdminJobs(),
        apiClient.getAdminProviders(),
        apiClient.getAdminSettings(),
        apiClient.getAdminReports(),
      ]);

      const unauthorized = [an, jb, pr, st, rp].some(
        (r) => r.status === "rejected" && r.reason instanceof ApiError && r.reason.code === "UNAUTHORIZED"
      );

      if (unauthorized) {
        router.replace("/admin/login");
        return;
      }

      if (an.status === "fulfilled") setAnalytics(an.value);
      if (jb.status === "fulfilled") setJobs(jb.value);
      if (pr.status === "fulfilled") setProviders(pr.value);
      if (st.status === "fulfilled") setSettings(st.value);
      if (rp.status === "fulfilled") setReports(rp.value);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    await apiClient.adminLogout();
    router.replace("/admin/login");
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    try {
      await apiClient.updateAdminSettings(settings);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      alert("Sozlamalarni saqlashda xatolik: " + err.message);
    }
  };

  const formatBytes = (bytes: number) => {
    if (!bytes) return "0 MB";
    const mb = bytes / (1024 * 1024);
    if (mb < 1024) return `${mb.toFixed(1)} MB`;
    return `${(mb / 1024).toFixed(2)} GB`;
  };

  return (
    <div className="min-h-screen bg-surface">
      {/* Admin Top Navigation */}
      <header className="bg-white border-b border-border sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-extrabold text-xl text-textPrimary tracking-tight">
              Insta<span className="text-primary">Save</span>
            </span>
            <span className="text-[11px] font-semibold bg-primary-light text-primary px-2 py-0.5 rounded-sm">
              Admin Console
            </span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={loadAllData}
              className="p-2 text-textSecondary hover:text-textPrimary rounded-md hover:bg-surface"
              title="Yangilash"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-xs font-medium text-textSecondary hover:text-status-error"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Chiqish</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-4 mb-6">
          <button
            onClick={() => setActiveTab("analytics")}
            className={`flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors ${
              activeTab === "analytics"
                ? "bg-primary text-white"
                : "text-textSecondary hover:text-textPrimary hover:bg-white"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Statistika</span>
          </button>

          <button
            onClick={() => setActiveTab("jobs")}
            className={`flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors ${
              activeTab === "jobs"
                ? "bg-primary text-white"
                : "text-textSecondary hover:text-textPrimary hover:bg-white"
            }`}
          >
            <ListOrdered className="w-4 h-4" />
            <span>Media Ishlar ({jobs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("providers")}
            className={`flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors ${
              activeTab === "providers"
                ? "bg-primary text-white"
                : "text-textSecondary hover:text-textPrimary hover:bg-white"
            }`}
          >
            <Server className="w-4 h-4" />
            <span>Provayderlar ({providers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("settings")}
            className={`flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors ${
              activeTab === "settings"
                ? "bg-primary text-white"
                : "text-textSecondary hover:text-textPrimary hover:bg-white"
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Sozlamalar</span>
          </button>

          <button
            onClick={() => setActiveTab("reports")}
            className={`flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors ${
              activeTab === "reports"
                ? "bg-primary text-white"
                : "text-textSecondary hover:text-textPrimary hover:bg-white"
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Shikoyatlar ({reports.length})</span>
          </button>
        </div>

        {/* Tab 1: Analytics */}
        {activeTab === "analytics" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 bg-white border border-border rounded-lg shadow-xs">
                <span className="text-xs text-textSecondary uppercase font-medium">Jami Resolve So'rovlari</span>
                <p className="text-2xl font-bold text-textPrimary mt-2">
                  {analytics?.totalResolves ?? 0}
                </p>
                <span className="text-[11px] text-status-success font-medium">So'nggi 24 soat</span>
              </div>

              <div className="p-5 bg-white border border-border rounded-lg shadow-xs">
                <span className="text-xs text-textSecondary uppercase font-medium">Yuklab Olingan Fayllar</span>
                <p className="text-2xl font-bold text-textPrimary mt-2">
                  {analytics?.totalDownloads ?? 0}
                </p>
                <span className="text-[11px] text-status-success font-medium">Muvaffaqiyatli stream</span>
              </div>

              <div className="p-5 bg-white border border-border rounded-lg shadow-xs">
                <span className="text-xs text-textSecondary uppercase font-medium">Trafik Hajmi (Bandwidth)</span>
                <p className="text-2xl font-bold text-textPrimary mt-2">
                  {formatBytes(analytics?.totalBytesSent ?? 0)}
                </p>
                <span className="text-[11px] text-textSecondary">To'g'ridan-to'g'ri o'tkazilgan</span>
              </div>

              <div className="p-5 bg-white border border-border rounded-lg shadow-xs">
                <span className="text-xs text-textSecondary uppercase font-medium">Xatoliklar Foizi</span>
                <p className="text-2xl font-bold text-textPrimary mt-2">
                  {analytics?.errorRatePercent ?? 0}%
                </p>
                <span className="text-[11px] text-status-success font-medium">Barqaror holatda</span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Jobs */}
        {activeTab === "jobs" && (
          <div className="bg-white border border-border rounded-lg overflow-hidden shadow-xs">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h3 className="font-bold text-textPrimary text-sm sm:text-base">So'nggi Resolve va Yuklash Ishlari</h3>
              <span className="text-xs text-textSecondary">Jami: {jobs.length} ta yozuv</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-surface border-b border-border text-textSecondary">
                  <tr>
                    <th className="p-3">ID</th>
                    <th className="p-3">Turi</th>
                    <th className="p-3">Provayder</th>
                    <th className="p-3">Holat</th>
                    <th className="p-3">Vaqt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {jobs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-textSecondary">
                        Hozircha faol ishlar mavjud emas
                      </td>
                    </tr>
                  ) : (
                    jobs.map((job) => (
                      <tr key={job.id} className="hover:bg-surface/50">
                        <td className="p-3 font-mono text-xs">{job.id}</td>
                        <td className="p-3 uppercase font-semibold text-xs text-primary">{job.media_type}</td>
                        <td className="p-3">{job.provider}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase bg-emerald-50 text-status-success">
                            {job.status}
                          </span>
                        </td>
                        <td className="p-3 text-textSecondary">
                          {new Date(job.created_at).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Providers */}
        {activeTab === "providers" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {providers.map((prov) => (
                <div key={prov.id} className="bg-white border border-border rounded-lg p-5 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-bold text-textPrimary text-base uppercase">{prov.provider}</h4>
                    <span className="flex items-center gap-1 text-xs font-semibold text-status-success bg-emerald-50 px-2 py-0.5 rounded-sm">
                      <CheckCircle className="w-3.5 h-3.5" />
                      {prov.status}
                    </span>
                  </div>
                  <div className="space-y-2 text-xs text-textSecondary">
                    <div className="flex justify-between">
                      <span>Muvaffaqiyat ko'rsatkichi:</span>
                      <strong className="text-textPrimary">{prov.success_rate}%</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>O'rtacha javob vaqti:</span>
                      <strong className="text-textPrimary">{prov.latency_ms} ms</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Settings */}
        {activeTab === "settings" && settings && (
          <form onSubmit={handleSaveSettings} className="bg-white border border-border rounded-lg p-6 max-w-xl space-y-4 shadow-xs">
            <h3 className="font-bold text-textPrimary text-base border-b border-border pb-3">
              Tizim Sozlamalari
            </h3>

            {saveSuccess && (
              <div className="p-3 bg-emerald-50 text-status-success border border-status-success/30 rounded-md text-xs font-semibold">
                Sozlamalar muvaffaqiyatli yangilandi!
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-textPrimary mb-1">
                Rate Limit (1 daqiqada maksimal so'rovlar soni)
              </label>
              <input
                type="number"
                value={settings.rateLimitMaxRequests || 10}
                onChange={(e) =>
                  setSettings({ ...settings, rateLimitMaxRequests: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border border-border rounded-md focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-textPrimary mb-1">
                Media Token Yashash Muddati (TTL soniyalarda)
              </label>
              <input
                type="number"
                value={settings.downloadTokenTtlSeconds || 300}
                onChange={(e) =>
                  setSettings({ ...settings, downloadTokenTtlSeconds: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border border-border rounded-md focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-textPrimary mb-1">
                Faol Media Provayder (activeProvider)
              </label>
              <select
                value={settings.activeProvider || "mock"}
                onChange={(e) => setSettings({ ...settings, activeProvider: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-border rounded-md focus:outline-none focus:border-primary bg-white"
              >
                <option value="rapidapi">rapidapi (Real Instagram API)</option>
                <option value="mock">mock (Test / Demo)</option>
                <option value="fallback">fallback (Zaxira)</option>
              </select>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="adsEnabled"
                checked={Boolean(settings.adsEnabled)}
                onChange={(e) => setSettings({ ...settings, adsEnabled: e.target.checked })}
                className="w-4 h-4 text-primary rounded-sm border-border focus:ring-primary"
              />
              <label htmlFor="adsEnabled" className="text-xs font-medium text-textPrimary cursor-pointer">
                Reklama slotlarini faollashtirish (ads_enabled)
              </label>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="storiesEnabled"
                checked={Boolean(settings.storiesEnabled)}
                onChange={(e) => setSettings({ ...settings, storiesEnabled: e.target.checked })}
                className="w-4 h-4 text-primary rounded-sm border-border focus:ring-primary"
              />
              <label htmlFor="storiesEnabled" className="text-xs font-medium text-textPrimary cursor-pointer">
                Stories yuklab olishni yoqish (stories_enabled)
              </label>
            </div>

            <Button type="submit" variant="primary" size="md" className="mt-4">
              O'zgarishlarni saqlash
            </Button>
          </form>
        )}

        {/* Tab 5: Reports */}
        {activeTab === "reports" && (
          <div className="bg-white border border-border rounded-lg overflow-hidden shadow-xs">
            <div className="p-4 border-b border-border">
              <h3 className="font-bold text-textPrimary text-base">Mualliflik Huquqi va Shikoyatlar (DMCA)</h3>
            </div>
            <div className="divide-y divide-border">
              {reports.length === 0 ? (
                <div className="p-6 text-center text-textSecondary text-sm">
                  Yangi shikoyatlar yo'q
                </div>
              ) : (
                reports.map((rep) => (
                  <div key={rep.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-primary">{rep.id}</span>
                      <span className="text-[10px] font-bold uppercase bg-amber-50 text-status-warning px-2 py-0.5 rounded-sm">
                        {rep.status}
                      </span>
                    </div>
                    <div className="text-xs text-textPrimary truncate">
                      <strong>Havola:</strong> {rep.url}
                    </div>
                    <div className="text-xs text-textSecondary">
                      <strong>Aloqa:</strong> {rep.email}
                    </div>
                    <div className="text-xs text-textSecondary bg-surface p-2 rounded-sm">
                      {rep.description}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
