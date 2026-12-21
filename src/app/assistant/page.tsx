import type { Metadata } from "next";

import { AiAssistant } from "@/components/assistant/ai-assistant";

export const metadata: Metadata = {
  title: "AI Assistant — PixelMart",
  description:
    "A data-grounded assistant that answers questions using live PixelMart catalog data.",
};

export default function AssistantPage() {
  return (
    <div className="page-shell py-12">
      <h1 className="text-3xl">AI Assistant</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Ask about trending products, categories, personalized recommendations, or the
        product catalog. Every answer is grounded in live PixelMart data.
      </p>
      <AiAssistant />
    </div>
  );
}
