# Studio Butterfly AI Support Agent Portal
**A Production-Grade Decision-Making AI Agent with RAG, Stateful Memory, and Mock Tool Calling**

> [!TIP]
> **Video Tutorial:** To make the installation and setup process as easy as possible, a video tutorial walkthrough has been provided. You can watch the full setup and demo here: [Watch Setup & Demo Video](https://go.screenpal.com/watch/cOie6CnU2zT)

Welcome! This repository hosts a robust and modern **Studio Butterfly AI Support Agent** designed with autonomous decision-making routing capabilities. Depending on the user's message, the agent dynamically decides whether to answer directly using general knowledge, query the uploaded document database of Studio Butterfly (RAG), or trigger mock tools to look up order and product information.

This document provides a comprehensive, step-by-step setup guide covering everything from cloning the repository to configuring backend and frontend environments and integrating them.

---

## How the AI Agent Works (Architecture & Flow)

The diagram below describes the core routing logic executed when a new user message is received:

### Engine Flow Diagram

```mermaid
flowchart TD
    A[User Message / User Input] --> B[Load Chat History / Memory]
    B --> C[Call Mistral LLM + Tool Definitions]
    
    C --> D{LLM Decision Finish Reason?}
    
    %% Tool Calling Route
    D -->|tool_calls| E[Execute Mock Tool matching function]
    E --> F[Fetch Data from products.json / orders.json]
    F --> G[Feed Tool Result back to LLM]
    G --> H[Generate Final Answer using Tool Data]
    
    %% Direct Reply & RAG fallback
    D -->|stop / direct reply| I{Is the reply asking for uploaded files?}
    I -->|No| H
    I -->|Yes / Fallback Needed| J[Retrieve Context from Qdrant Vector Store]
    
    J --> K{Did Qdrant find matches? score > 0.65}
    K -->|Yes| L[Rebuild System Prompt with Document Context]
    L --> M[Ask LLM to answer using context]
    M --> H
    
    K -->|No| N[Return Fallback Message: 'I couldn't find that information...']
    
    %% Save to Memory
    H --> O[Save Conversation Turn to Memory deque maxlen=10]
    N --> O
    O --> P[Send Final Output to Next.js Frontend UI]
```

### Core Logic Explanation
1. **User Input:** The user sends a prompt (e.g., "Do you have a wireless mouse in stock?" or "Explain the remote policy from the PDF").
2. **Router Decision:** The system invokes the Mistral AI model to assess if the message matches any registered tool definitions.
3. **Tool Calling Route:** If it detects tool keywords or structured parameters (like order IDs such as "ORD001"), the agent performs a local JSON search in "orders.json" or "products.json" and uses the result to format a final answer.
4. **RAG Search Route:** If the user is asking about uploaded document contexts, the agent translates the query into an embedding, runs a similarity search against the Qdrant database, fetches relevant chunks, and returns the answer.
5. **Fallback Safety Guard:** If the retrieved similarity score is below the confidence threshold (0.65), the agent displays the exact fallback message: "I couldn't find that information in the uploaded documents."
6. **Stateful Memory:** The agent remembers the last 10 conversation turns in the current session for multi-turn coherence.

### Mock Data Sources
To support the tool calling capabilities without requiring real external database or API integrations, the backend relies on static local JSON mock databases located in the `smartAiAgent/data/` folder:
* **Orders Mock Database (`smartAiAgent/data/orders.json`):** Contains mock order records including order IDs (e.g., `ORD001`, `ORD002`), shipment status, and estimated delivery dates.
* **Products Mock Database (`smartAiAgent/data/products.json`):** Contains mock product items with their names, prices, categories, and stock availability metrics (e.g., `Wireless Mouse`, `Mechanical Keyboard`).

These mock files act as the data sources for the agent tools `get_order_status` and `search_product`.

---

## Phase 1: Backend Setup (FastAPI & Python)

The Studio Butterfly AI Support Agent backend is built using FastAPI and Python, utilizing uv for high-performance dependency management.

### 1. Prerequisites
* Python 3.10+
* Qdrant DB (No Docker is required by default; the system configures a local, persistent file-based client ./qdrant_data automatically if needed)
* Mistral AI API Key

### 2. Clone the Repo & Navigate
```bash
# Clone the repository
git clone <your-repository-url>
cd smartAiChatBot/smartAiAgent
```

### 3. Initialize Python Virtual Environment
Using uv is recommended for high-speed package management:

```bash
# Install uv globally if you don't have it
pip install uv

# Create a virtual environment
uv venv

# Activate the virtual environment
# Windows (PowerShell):
.venv\Scripts\Activate.ps1
# Windows (CMD):
.venv\Scripts\activate.bat
# macOS/Linux:
source .venv/bin/activate
```

### 4. Install Backend Dependencies
Since the project uses `pyproject.toml` and `uv.lock` for package management, you can easily synchronize and install all dependencies using `uv sync`:
```bash
uv sync
```

### 5. Configuration Setup (.env)
Create a .env file in the root of the smartAiAgent directory (using .env.example as a starting template):

```env
# --- Mistral AI Credentials ---
# Insert your Mistral API Key (obtained from your Mistral console)
MISTRAL_API_KEY=your_mistral_api_key_here
MISTRAL_CHAT_MODEL=mistral-small-latest
MISTRAL_EMBED_MODEL=mistral-embed

# --- Qdrant Vector DB Settings ---
# Set the Qdrant instance URL. If you don't run Qdrant in Docker, 
# the agent falls back to local file storage at ./qdrant_data
QDRANT_URL=http://localhost:6333
QDRANT_API_KEY=your_optional_qdrant_key
QDRANT_COLLECTION_NAME=SmartAiChatbot
```

### 6. Run the FastAPI Server
Start the backend application locally:
```bash
uv run uvicorn app.main:app --reload --port 8000
```
* **Interactive Swagger Documentation:** View API schemas and endpoints at http://localhost:8000/docs.
* **Health Check API:** Verify API status at http://localhost:8000/health.

---

## Phase 2: Frontend Setup (Next.js & React)

The dashboard UI is built with Next.js (App Router) and TailwindCSS, representing the Studio Butterfly support center.

### 1. Navigate to the Frontend Folder
Open a separate terminal window and move to the frontend folder:
```bash
cd smartAiChatBot/smartaiagent-frontend
```

### 2. Install Node Packages
Ensure Node.js (v18+) is installed. Run the command below to install dependencies:
```bash
npm install
```

### 3. Configure Environment Variables (.env.local)
Create a .env.local file inside the smartaiagent-frontend directory:
```env
NEXT_PUBLIC_BACKEND_URL="http://localhost:8000"
```

### 4. Run the Dev Server
Launch the Next.js frontend application:
```bash
npm run dev
```
Open http://localhost:3000 in your browser to interact with the premium Studio Butterfly AI Support Agent dashboard UI.

---

## Integration Details (API Communication)

The frontend and backend interact asynchronously via standardized JSON REST endpoints.

### 1. Document Ingest Endpoint (/ingest)
When a file (PDF, TXT, or MD) is uploaded, the frontend triggers a multipart request:
* **Route:** POST http://localhost:8000/ingest
* **Content-Type:** multipart/form-data
* **Request Structure:** file: [binary object]
* **Expected JSON Response:**
  ```json
  {
    "status": "success",
    "chunks_stored": 12,
    "source_file": "company_policy.pdf",
    "summary": "This document outlines standard policies for Studio Butterfly...",
    "suggested_questions": [
      "What is the remote work policy?",
      "Who should I contact for IT support?"
    ]
  }
  ```

### 2. Chat Query Endpoint (/chat)
Sends the user's prompt, session tracker, and active document filters to the AI agent:
* **Route:** POST http://localhost:8000/chat
* **Content-Type:** application/json
* **Request Payload:**
  ```json
  {
    "session_id": "sess_x9y2z81",
    "message": "Do you have a wireless mouse in stock?",
    "source_files": null
  }
  ```
* **Expected JSON Response:**
  ```json
  {
    "reply": "Yes, we have the Wireless Mouse in stock. It is priced at $29.99.",
    "session_id": "sess_x9y2z81",
    "source": "tool",
    "metadata": {
      "tool_results": [
        {
          "tool_name": "search_product",
          "tool_args": {"product_name": "wireless mouse"},
          "tool_result": {"name": "Wireless Mouse", "price": 29.99, "in_stock": true}
        }
      ]
    }
  }
  ```

---

## Testing Scenarios (Verification Steps)

Verify that all routing modes and functions are active by executing these scenarios:

1. **Stateful Conversation Memory:**
   * Enter: "Hello! My name is Alex."
   * Next, enter: "What is my name?"
   * *The agent should reply: "Your name is Alex."* (Verifies memory sequence).

2. **Product Lookup (Mock Tool):**
   * Enter: "Do you have a mechanical keyboard?"
   * *The agent should lookup products.json and return price/stock details.*

3. **Order Status Check (Mock Tool):**
   * Enter: "Where is my order ORD001?"
   * *The agent queries orders.json and reports shipping status/delivery date.*

4. **Document Ingestion & RAG Fallback:**
   * Upload a custom text file or PDF in the left catalog panel.
   * Ask questions related to the document content.
   * Ask an out-of-context question. *The agent must reply with: "I couldn't find that information in the uploaded documents."*

---

## Senior Dev Decisions & Rationale

* **Custom Agent Router:** Bypassed bloated agent frameworks like LangChain in favor of a clean, direct routing script. This maintains full pipeline control and simplifies optimization.
* **Native Tool Calls:** Leveraged Mistral's native tool calling protocol, which prevents formatting syntax issues common with manual regex parser agents.
* **Vector Database Selection (Why Qdrant over FAISS/ChromaDB):** While the assignment permits FAISS or ChromaDB, we selected **Qdrant** as the primary vector store for several architectural reasons:
  * **Enterprise-grade & Scalable:** FAISS is a flat vector search library (not a database) lacking native metadata filtering, while ChromaDB can be unstable in multi-tenant environments. Qdrant is a robust, cloud-native vector database.
  * **Local-first / Serverless Execution:** Qdrant supports running as a lightweight, local, file-based database (`./qdrant_data`) directly in Python without requiring a separate Docker container, making it ideal for evaluation.
  * **Powerful Payload Filtering:** It enables precise metadata-based queries (e.g., isolating searches to specific user documents or session context) which is critical for scalable RAG pipelines.
* **Memory Buffer Constraints:** Constrained in-memory conversations using a Pydantic-friendly deque structure capped at 10 items. This prevents memory leaks and ensures high query performance.

---
