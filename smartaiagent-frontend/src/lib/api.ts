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
