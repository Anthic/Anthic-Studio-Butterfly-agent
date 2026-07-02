export interface IngestResponse {
  status: string;
  source_file: string;
  chunks_stored: number;
  summary: string | null;
  suggested_questions: string[] | null;
}
export interface ChatResponse {
  reply: string;
  session_id: string;
  source: "llm" | "tool" | "rag";
  metadata: {
    tool_results?: Array<{
      tool_name: string;
      tool_args: any;
      tool_result: any;
    }>;
    chunks?: Array<{
      text: string;
      score: number;
      source_file: string;
      chunk_index: number;
    }>;
    finish_reason?: string;
  } | null;
}


export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  source?: "llm" | "tool" | "rag";
  metadata?: ChatResponse["metadata"];
}
export interface IngestedDoc {
  name: string;
  chunks: number;
  summary?: string;
  questions?: string[];
  selected: boolean;
}