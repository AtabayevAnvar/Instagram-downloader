import Link from "next/link";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-4 text-center">
      <div className="w-16 h-16 rounded-full bg-red-50 text-status-error flex items-center justify-center mb-4">
        <AlertCircle className="w-8 h-8" />
      </div>
      <h1 className="text-3xl font-extrabold text-textPrimary">404 — Sahifa Topilmadi</h1>
      <p className="mt-2 text-sm text-textSecondary max-w-sm">
        Siz qidirayotgan sahifa o'chirilgan, nomi o'zgargan yoki vaqtincha mavjud emas.
      </p>
      <Link
        href="/en"
        className="mt-6 px-4 py-2 bg-primary text-white rounded-md text-sm font-semibold hover:opacity-90 transition-opacity"
      >
        Bosh sahifaga qaytish
      </Link>
    </div>
  );
}
