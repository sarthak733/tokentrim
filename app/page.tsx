import { APP_CONFIG } from "@/lib/config";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 px-6 py-16">
      <div className="space-y-3">
        <p className="text-sm font-medium text-muted-foreground">
          Built for {APP_CONFIG.parentBrand}
        </p>
        <h1 className="text-4xl font-semibold tracking-tight">{APP_CONFIG.name}</h1>
        <p className="text-lg text-muted-foreground">{APP_CONFIG.tagline}</p>
      </div>
      <div>
        <Button type="button" disabled>
          Setup complete — ready for Phase 1
        </Button>
      </div>
    </main>
  );
}
