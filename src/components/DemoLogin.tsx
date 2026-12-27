import { Sparkles } from "lucide-react";
import { demoLogin } from "@/app/actions";
import type { Dict } from "@/i18n/dictionaries";

export function DemoLogin({ t, next }: { t: Dict; next?: string }) {
  return (
    <form action={demoLogin} className="rounded-2xl border border-want-200 bg-want-50 p-4">
      <input type="hidden" name="next" value={next ?? "/"} />
      <button className="btn-want w-full">
        <Sparkles className="h-4 w-4" />
        {t.auth.demo}
      </button>
      <p className="mt-2 text-center text-xs text-want-700">{t.auth.demoHint}</p>
    </form>
  );
}
