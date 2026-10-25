"use client";

import React, { useState } from "react";
import { ShieldAlert, CheckCircle2 } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { apiClient } from "../../../lib/api-client";

export default function CopyrightPage() {
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState<"copyright" | "privacy" | "inappropriate" | "other">("copyright");
  const [email, setEmail] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const res = await apiClient.submitReport({
        url,
        category,
        email,
        description,
      });
      setSubmittedMessage(res.message);
      setUrl("");
      setDescription("");
    } catch (err: any) {
      setErrorMessage(err.message || "Xatolik yuz berdi. Iltimos qayta urinib ko'ring.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="py-12 max-w-2xl mx-auto px-4">
      <div className="text-center mb-8">
        <div className="w-12 h-12 bg-red-50 text-status-error rounded-full flex items-center justify-center mx-auto mb-3">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="text-3xl font-extrabold text-textPrimary">
          DMCA & Copyright Takedown
        </h1>
        <p className="mt-2 text-sm text-textSecondary max-w-md mx-auto">
          If you are the copyright holder of content accessible via our platform, submit a request below for immediate blocking.
        </p>
      </div>

      {submittedMessage ? (
        <div className="p-6 bg-emerald-50 border border-status-success/30 rounded-lg text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-status-success mx-auto" />
          <h3 className="font-bold text-textPrimary text-base">Murojaatingiz Qabul Qilindi</h3>
          <p className="text-sm text-textSecondary">{submittedMessage}</p>
          <Button variant="outline" size="sm" onClick={() => setSubmittedMessage(null)}>
            Yangi shikoyat yuborish
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white border border-border rounded-lg p-6 shadow-sm space-y-4">
          {errorMessage && (
            <div className="p-3 bg-red-50 text-status-error border border-status-error/30 rounded-md text-xs">
              {errorMessage}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-textPrimary mb-1">
              Instagram Media URL *
            </label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.instagram.com/p/..."
              className="w-full px-3 py-2 text-sm border border-border rounded-md focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-textPrimary mb-1">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="w-full px-3 py-2 text-sm border border-border rounded-md focus:outline-none focus:border-primary bg-white"
            >
              <option value="copyright">Copyright Infringement (DMCA)</option>
              <option value="privacy">Privacy Violation</option>
              <option value="inappropriate">Inappropriate / Harmful Content</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-textPrimary mb-1">
              Your Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@example.com"
              className="w-full px-3 py-2 text-sm border border-border rounded-md focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-textPrimary mb-1">
              Details & Proof of Ownership *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Please provide details confirming ownership or the nature of the violation..."
              className="w-full px-3 py-2 text-sm border border-border rounded-md focus:outline-none focus:border-primary"
            />
          </div>

          <Button type="submit" variant="primary" size="md" isLoading={isSubmitting} className="w-full">
            Submit Takedown Notice
          </Button>
        </form>
      )}
    </div>
  );
}
