import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us — InstaSave Support",
  description: "Get in touch with the InstaSave development and support team for feedback, inquiries or partnerships.",
};

export default function ContactPage() {
  return (
    <div className="py-12 max-w-xl mx-auto px-4">
      <h1 className="text-3xl font-extrabold text-textPrimary text-center mb-6">
        Contact Us
      </h1>
      <p className="text-sm text-textSecondary text-center leading-relaxed mb-8">
        Have questions, suggestions or technical feedback? Reach out to our team directly.
      </p>

      <div className="bg-white border border-border rounded-lg p-6 shadow-sm space-y-4">
        <div>
          <label className="block text-xs font-semibold text-textPrimary mb-1">Email Address</label>
          <div className="text-sm font-medium text-primary">support@instasave.app</div>
        </div>

        <div className="border-t border-border pt-4">
          <label className="block text-xs font-semibold text-textPrimary mb-1">Copyright & Legal Inquiries</label>
          <div className="text-sm font-medium text-primary">dmca@instasave.app</div>
        </div>

        <div className="border-t border-border pt-4 text-xs text-textSecondary">
          Typical response window: 24 to 48 hours on business days.
        </div>
      </div>
    </div>
  );
}
