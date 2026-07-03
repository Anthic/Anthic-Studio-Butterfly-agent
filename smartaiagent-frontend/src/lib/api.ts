import { ChatResponse, IngestResponse } from "@/types/types";


const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

export async function uploadFile(file: File): Promise<IngestResponse> {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(`${BACKEND_URL}/ingest`, {
    method: "POST",
    body: formData,
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: "Upload failed." }));
    throw new Error(errorData.detail || "Failed to upload document.");
  }
  return response.json();
}

export async function sendChatMessage(
  message: string,
  sessionId: string,
  sourceFiles?: string[]
): Promise<ChatResponse> {
  const payload = {
    session_id: sessionId,
    message: message,
    source_files: sourceFiles && sourceFiles.length > 0 ? sourceFiles : null,
  };
  const response = await fetch(`${BACKEND_URL}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: "Chat failed." }));
    throw new Error(errorData.detail || "Failed to process chat message.");
  }
  return response.json();
}

export async function streamChatMessage(
  message: string,
  sessionId: string,
  sourceFiles?: string[],
  onToken?: (token: string, source?: string) => void,
  onDone?: () => void
): Promise<void> {
  const payload = {
    session_id: sessionId,
    message: message,
    source_files: sourceFiles && sourceFiles.length > 0 ? sourceFiles : null,
  };

  const response = await fetch(`${BACKEND_URL}/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok || !response.body) {
    const errorData = await response.json().catch(() => ({ detail: "Stream failed." }));
    throw new Error(errorData.detail || "Failed to start stream.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const raw = decoder.decode(value, { stream: true });

    
    const lines = raw.split("\n").filter((l) => l.startsWith("data:"));

    for (const line of lines) {
      const payload = line.replace("data: ", "").trim();
      if (payload === "[DONE]") {
        onDone?.();
        return;
      }
      try {
        const parsed = JSON.parse(payload);
        onToken?.(parsed.token, parsed.source);
      } catch {
        
      }
    }
  }

  onDone?.();
}

