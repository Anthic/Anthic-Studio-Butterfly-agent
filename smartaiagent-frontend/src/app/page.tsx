"use client";

import React, { useState, useEffect, useRef } from "react";
import { uploadFile, sendChatMessage, streamChatMessage } from "@/lib/api";
import { IngestedDoc, Message } from "@/types/types";

export default function Home() {
  const [sessionId, setSessionId] = useState<string>("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState<string>("");
  const [docs, setDocs] = useState<IngestedDoc[]>([]);
  

  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [debugLog, setDebugLog] = useState<any[]>([]);
  const [showDebug, setShowDebug] = useState<boolean>(false);
  const [dragOver, setDragOver] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [streamingMessage, setStreamingMessage] = useState<string>("");
  const [streamingSource, setStreamingSource] = useState<string>("");


  // Generate unique session ID on mount
  useEffect(() => {
    setSessionId(`sess_${Math.random().toString(36).substring(2, 11)}`);
  }, []);

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  // File Ingestion Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await processUpload(e.target.files[0]);
    }
  };

  const processUpload = async (file: File) => {
    setIsUploading(true);
    setErrorMessage("");
    try {
      const response = await uploadFile(file);
      const newDoc: IngestedDoc = {
        name: response.source_file,
        chunks: response.chunks_stored,
        summary: response.summary || undefined,
        questions: response.suggested_questions || undefined,
        selected: true,
      };
      setDocs((prev) => {
        const filtered = prev.filter((d) => d.name !== file.name);
        return [...filtered, newDoc];
      });
      
      logDebug("Document Ingested Successfully", {
        file: file.name,
        chunks: response.chunks_stored,
        summary: response.summary,
      });
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to upload document.");
    } finally {
      setIsUploading(false);
    }
  };

  // Chat Submission Handlers
  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isSending) return;

    if (!textToSend) setInput("");
    setErrorMessage("");
    setIsSending(true);

    const userMsgId = `msg_${Date.now()}`;
    setMessages((prev) => [...prev, { id: userMsgId, role: "user", content: text }]);

    try {
      const activeFilters = docs.filter((d) => d.selected).map((d) => d.name);
      const response = await sendChatMessage(text, sessionId, activeFilters);
      
      setMessages((prev) => [
        ...prev,
        {
          id: `msg_${Date.now() + 1}`,
          role: "assistant",
          content: response.reply,
          source: response.source,
          metadata: response.metadata,
        },
      ]);
      
      logDebug(`Agent Decision (Source: ${response.source.toUpperCase()})`, {
        query: text,
        source: response.source,
        metadata: response.metadata,
      });
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to process message.");
    } finally {
      setIsSending(false);
    }
  };

const handleStreamSend = async (textToSend?: string) => {
  const text = (textToSend || input).trim();
  if (!text || isSending) return;

  if (!textToSend) setInput("");
  setErrorMessage("");
  setIsSending(true);
  setStreamingMessage("");
  setStreamingSource("");

  const userMsgId = `msg_${Date.now()}`;
  setMessages((prev) => [...prev, { id: userMsgId, role: "user", content: text }]);

  const activeFilters = docs.filter((d) => d.selected).map((d) => d.name);

  try {
    let accumulatedReply = "";
    let detectedSource = "llm";

    await streamChatMessage(
      text,
      sessionId,
      activeFilters,
    
      (token, source) => {
        accumulatedReply += token;
        if (source) detectedSource = source;
        setStreamingMessage(accumulatedReply);
        setStreamingSource(detectedSource);
      },
      
      () => {
        setMessages((prev) => [
          ...prev,
          {
            id: `msg_${Date.now() + 1}`,
            role: "assistant",
            content: accumulatedReply,
            source: detectedSource as "llm" | "tool" | "rag",
          },
        ]);
        setStreamingMessage("");
        setStreamingSource("");
        setIsSending(false);
      }
    );
  } catch (err: any) {
    setErrorMessage(err.message || "Streaming failed.");
    setStreamingMessage("");
    setIsSending(false);
  }
};

  const toggleDocSelect = (name: string) => {
    setDocs((prev) =>
      prev.map((d) => (d.name === name ? { ...d, selected: !d.selected } : d))
    );
  };

  const removeDoc = (name: string) => {
    setDocs((prev) => prev.filter((d) => d.name !== name));
    logDebug("Document Removed", { file: name });
  };

  const logDebug = (title: string, details: any) => {
    setDebugLog((prev) => [{ timestamp: new Date().toLocaleTimeString(), title, details }, ...prev]);
  };

  
  const renderMessageContent = (content: string) => {
    const lines = content.split("\n");
    const elements: React.ReactNode[] = [];
    let tableRows: string[][] = [];
    let inTable = false;

    lines.forEach((line, index) => {
      const trimmed = line.trim();
      
   
      if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
        inTable = true;
        const cols = line.split("|").map(c => c.trim()).filter((_, i, arr) => i > 0 && i < arr.length - 1);
        if (cols.every(c => c.match(/^:?-+:?$/))) {
          return; 
        }
        tableRows.push(cols);
        return;
      } else if (inTable) {
        elements.push(renderTable(tableRows, `table_${index}`));
        tableRows = [];
        inTable = false;
      }

      if (trimmed.startsWith("###")) {
        elements.push(<h4 key={index} className="text-sm font-semibold text-zinc-100 mt-3 mb-1.5">{parseInlineStyles(trimmed.slice(3))}</h4>);
      } else if (trimmed.startsWith("##")) {
        elements.push(<h3 key={index} className="text-base font-bold text-zinc-50 mt-4 mb-2">{parseInlineStyles(trimmed.slice(2))}</h3>);
      } else if (trimmed.startsWith("-") || trimmed.startsWith("*")) {
        elements.push(
          <li key={index} className="ml-5 list-disc text-sm text-zinc-300 py-1 leading-relaxed">
            {parseInlineStyles(trimmed.slice(1).trim())}
          </li>
        );
      } else if (trimmed) {
        elements.push(<p key={index} className="text-sm text-zinc-300 py-1.5 leading-relaxed">{parseInlineStyles(trimmed)}</p>);
      }
    });

    if (inTable && tableRows.length > 0) {
      elements.push(renderTable(tableRows, `table_end`));
    }

    return elements;
  };

  const renderTable = (rows: string[][], key: string) => {
    if (rows.length === 0) return null;
    const headers = rows[0];
    const dataRows = rows.slice(1);

    return (
      <div key={key} className="overflow-x-auto my-3 border border-zinc-800 rounded-lg">
        <table className="min-w-full divide-y divide-zinc-800 text-left text-xs bg-zinc-950/60">
          <thead className="bg-zinc-900/60 text-zinc-300 font-semibold uppercase tracking-wider">
            <tr>
              {headers.map((h, i) => (
                <th key={i} className="px-4 py-2.5 border-r border-zinc-800 last:border-0">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800 text-zinc-400">
            {dataRows.map((row, rowIndex) => (
              <tr key={rowIndex} className="hover:bg-zinc-900/30 transition-colors">
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className="px-4 py-2.5 border-r border-zinc-800 last:border-0">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const parseInlineStyles = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={index} className="font-semibold text-white">{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  return (
    <div className="flex h-screen w-screen flex-col bg-zinc-950 font-sans text-zinc-200 antialiased overflow-hidden">
      {/* Sleek Minimalist Header */}
      <header className="flex h-14 items-center justify-between border-b border-zinc-900 bg-zinc-950 px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-7 w-7 items-center justify-center rounded bg-zinc-800 text-sm font-semibold text-zinc-100 border border-zinc-700">
            AI
          </div>
          <div>
            <h1 className="text-sm font-medium tracking-tight text-zinc-100">Studio Butterfly Support</h1>
            <p className="text-[10px] text-zinc-500 font-mono">Status: Connected</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-zinc-500"></span>
          <span className="text-[11px] text-zinc-500 font-medium">Session: {sessionId}</span>
        </div>
      </header>

      {/* Main Workspace Dashboard */}
      <main className="flex flex-1 overflow-hidden">
        {/* Left Panel: Knowledge & Files (35% width) */}
        <section className="w-[35%] flex flex-col border-r border-zinc-900 bg-zinc-950 p-6 overflow-y-auto gap-6">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">Knowledge Ingestion</h2>
            <p className="text-xs text-zinc-500">Upload documents to inject custom assistant memory.</p>
          </div>

          {/* Standard Drag & Drop Area */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`flex flex-col items-center justify-center border border-dashed rounded-lg p-6 cursor-pointer transition-colors duration-200 ${
              dragOver
                ? "border-zinc-400 bg-zinc-900/50"
                : "border-zinc-800 bg-zinc-900/10 hover:border-zinc-700 hover:bg-zinc-900/20"
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept=".pdf,.txt,.md,.markdown"
              className="hidden"
            />
            {isUploading ? (
              <div className="flex items-center gap-2.5">
                <svg className="animate-spin h-4 w-4 text-zinc-400" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span className="text-xs text-zinc-400 font-mono">Processing chunks...</span>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center">
                <svg className="w-5 h-5 text-zinc-500 mb-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span className="text-xs font-medium text-zinc-300">Drop PDF / TXT / MD files here</span>
                <span className="text-[10px] text-zinc-500 mt-0.5">Click to browse (max 10MB)</span>
              </div>
            )}
          </div>

          {/* Active Documents Filters */}
          <div className="flex flex-col flex-1 min-h-[220px]">
            <h3 className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-3">Active Context Catalog</h3>
            {docs.length === 0 ? (
              <div className="flex flex-col flex-1 items-center justify-center border border-zinc-900 rounded-lg bg-zinc-900/5 p-6 text-center">
                <p className="text-xs text-zinc-500">No documents cataloged in memory yet.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {docs.map((doc, idx) => (
                  <div key={idx} className="flex flex-col border border-zinc-800 rounded-lg bg-zinc-900/10 p-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={doc.selected}
                          onChange={() => toggleDocSelect(doc.name)}
                          className="h-3.5 w-3.5 rounded border-zinc-800 bg-zinc-950 text-zinc-200 focus:ring-zinc-800"
                        />
                        <span className="text-xs font-medium text-zinc-200 truncate max-w-[140px]">{doc.name}</span>
                        <span className="text-[9px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full font-mono">{doc.chunks} chunks</span>
                      </div>
                      <button
                        onClick={() => removeDoc(doc.name)}
                        className="text-zinc-600 hover:text-zinc-400 p-0.5 transition-colors"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>

                    {/* Auto generated Summary */}
                    {doc.summary && (
                      <div className="mt-2.5 border-t border-zinc-800 pt-2.5">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Document Summary</div>
                        <p className="text-[11px] text-zinc-400 leading-relaxed italic">{doc.summary}</p>
                      </div>
                    )}

                    {/* Suggested Questions */}
                    {doc.questions && doc.questions.length > 0 && (
                      <div className="mt-2.5">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Suggested Questions</div>
                        <div className="flex flex-col gap-1.5">
                          {doc.questions.map((q, qIdx) => (
                            <button
                              key={qIdx}
                              onClick={() => handleStreamSend(q)}
                              className="text-left text-[11px] text-zinc-400 hover:text-zinc-200 hover:underline truncate"
                            >
                              • {q}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right Panel: Chat Area & Debug Log (65% width) */}
        <section className="flex flex-1 flex-col bg-zinc-950 relative overflow-hidden">
          {/* Chat Window */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center max-w-sm mx-auto select-none">
                <div className="h-9 w-9 rounded-lg bg-zinc-900 flex items-center justify-center text-zinc-400 mb-3 border border-zinc-800">
                  💭
                </div>
                <h3 className="text-xs font-semibold text-zinc-300">New Support Session</h3>
                <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                  Ask general support questions, search for items in stock, request order tracking (e.g. `ORD001`), or query uploaded document context.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col max-w-[85%] ${
                      msg.role === "user" ? "ml-auto items-end" : "mr-auto items-start"
                    }`}
                  >
                    <div
                      className={`rounded-lg px-4 py-3 shadow-sm ${
                        msg.role === "user"
                          ? "bg-zinc-800 text-zinc-100 rounded-br-none"
                          : "bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-bl-none"
                      }`}
                    >
                      {msg.role === "user" ? (
                        <p className="text-sm">{msg.content}</p>
                      ) : (
                        <div className="space-y-1">
                          {renderMessageContent(msg.content)}
                        </div>
                      )}
                    </div>
                    {msg.role === "assistant" && msg.source && (
                      <div className="flex items-center gap-2 mt-1.5 px-1 select-none">
                        <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded border border-zinc-800 bg-zinc-900 text-zinc-400">
                          Route: {msg.source}
                        </span>
                        
                        {msg.metadata?.chunks && msg.metadata.chunks.length > 0 && (
                          <span className="text-[9px] text-zinc-500">
                            (Matched {msg.metadata.chunks.length} chunks)
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
                {isSending && streamingMessage && (
                  <div className="flex flex-col max-w-[85%] mr-auto items-start">
                    <div className="rounded-lg px-4 py-3 shadow-sm bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-bl-none">
                      <div className="space-y-1">
                        {renderMessageContent(streamingMessage)}
                      </div>
                    </div>
                    {streamingSource && (
                      <div className="flex items-center gap-2 mt-1.5 px-1 select-none">
                        <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded border border-zinc-800 bg-zinc-900 text-zinc-400">
                          Route: {streamingSource}
                        </span>
                      </div>
                    )}
                  </div>
                )}
                {isSending && !streamingMessage && (
                  <div className="flex items-center gap-1.5 max-w-[55px] bg-zinc-900 border border-zinc-800 rounded px-3 py-2">
                    <span className="h-1 w-1 bg-zinc-500 rounded-full animate-bounce"></span>
                    <span className="h-1 w-1 bg-zinc-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                    <span className="h-1 w-1 bg-zinc-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            )}
          </div>

          {/* Error Message Box */}
          {errorMessage && (
            <div className="mx-6 my-2 p-3 bg-zinc-900 border border-red-950 rounded-lg text-xs text-red-400 flex items-center justify-between">
              <span>{errorMessage}</span>
              <button onClick={() => setErrorMessage("")} className="hover:text-white">✕</button>
            </div>
          )}

          {/* Chat Input */}
          <div className="p-6 border-t border-zinc-900 bg-zinc-950 flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleStreamSend()}
              placeholder="Ask a support question or type order ID..."
              className="flex-1 h-10 px-4 bg-zinc-900 border border-zinc-800 rounded text-sm focus:outline-none focus:border-zinc-700 transition-colors placeholder-zinc-600 text-zinc-300"
            />
            <button
              onClick={() => handleStreamSend()}
              disabled={isSending || !input.trim()}
              className="h-10 px-4 bg-zinc-100 hover:bg-zinc-200 disabled:bg-zinc-900 disabled:text-zinc-600 rounded text-sm font-medium text-zinc-950 transition-colors flex items-center gap-2"
            >
              Send
            </button>
          </div>

          {/* Developer Debug Console (Floating bottom panel) */}
          <div className={`border-t border-zinc-900 bg-zinc-950 transition-all duration-300 ${
            showDebug ? "h-[200px]" : "h-9"
          } flex flex-col`}>
            {/* Header tab */}
            <div
              onClick={() => setShowDebug(!showDebug)}
              className="flex h-9 items-center justify-between px-6 bg-zinc-900/20 hover:bg-zinc-900/40 border-b border-zinc-900 cursor-pointer select-none"
            >
              <div className="flex items-center gap-2 text-[10px] font-mono font-semibold text-zinc-500">
                <span> Engine Execution logs</span>
              </div>
              <span className="text-[10px] text-zinc-600">{showDebug ? "▼ Minimize" : "▲ Expand Logs"}</span>
            </div>

            {/* Logs area */}
            {showDebug && (
              <div className="flex-1 p-4 overflow-y-auto font-mono text-[10px] text-zinc-500 space-y-2.5 bg-zinc-950">
                {debugLog.length === 0 ? (
                  <div className="text-zinc-700 italic">No agent execution steps logged yet.</div>
                ) : (
                  debugLog.map((log, index) => (
                    <div key={index} className="border-b border-zinc-900 pb-2 last:border-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[9px] text-zinc-700">[{log.timestamp}]</span>
                        <span className="text-zinc-300 font-bold">{log.title}</span>
                      </div>
                      
                      {/* JSON Details */}
                      <pre className="bg-zinc-900/40 p-2 rounded border border-zinc-900 text-[10px] overflow-x-auto text-zinc-400">
                        {JSON.stringify(log.details, null, 2)}
                      </pre>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
