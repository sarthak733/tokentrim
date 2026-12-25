import { OptimizerApp } from "@/components/optimizer-app";
import { isAiIntakeConfigured } from "@/lib/server/env";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const aiEnabled = isAiIntakeConfigured();
  return <OptimizerApp aiEnabled={aiEnabled} />;
}
