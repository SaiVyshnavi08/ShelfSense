ShelfSense is a production-grade multi-agent AI system that helps grocery store managers make smarter decisions. Type one question — watch four specialized AI agents activate in real time — get a complete action plan in 15 seconds.
Ask: "What needs my attention today?"
Get:

166 waste alerts with AI-generated discount recommendations
10 restock purchase orders with supplier names and quantities
$3,049 in recoverable revenue identified
A plain-English morning briefing written by Llama 3.1


The Problem
A grocery store with 990 products loses money in two ways every day:
ProblemAnnual LossFood waste (items expire unsold)~10% of revenueStockouts (popular items run out)~5% of revenueManual checking time2 hours/day
A manager currently checks hundreds of products every morning using spreadsheets and gut instinct. ShelfSense automates the entire process in 15 seconds.

Architecture
Manager Question
      │
      ▼
 Orchestrator
      │
 ┌────┴────────────────────────────────┐
 │                                     │
 ▼                                     ▼
Demand Agent          ──►         Waste Agent
(NumPy forecasting)               (Rule engine)
                                       │
                                       ▼
                                 Pricing Agent
                                 (Llama 3.1 via Groq)
                                       │
                                       ▼
                                 Restock Agent
                                 (ChromaDB RAG)
                                       │
                                       ▼
                              Action Plan + Summary
The 4 Agents
AgentTechniqueWhat It DoesDemand AgentNumPy · Rolling averagesGenerates 30-day synthetic sales history. Forecasts 7-day demand per product with weekend seasonality (1.4× boost) and trend detectionWaste AgentPython rule engineFinds products expiring in ≤3 days with surplus stock. Assigns discount tiers: 45% (1 day), 30% (2 days), 18% (3 days)Pricing AgentLlama 3.1 8B · Groq APISends top 10 waste alerts in ONE batch prompt. Returns specific plain-English markdown recommendationsRestock AgentChromaDB · RAG · sentence-transformersSearches supplier policy documents via vector similarity. Generates purchase orders with supplier names, quantities, and lead times
Total LLM API calls per query: 3 — efficient by design.

Tech Stack
Everything is 100% free.
Backend
ToolPurposeCostPython 3.9Core languageFreeFastAPI + uvicornREST API serverFreepandas + NumPyData processingFreeGroq API (Llama 3.1 8B)LLM reasoningFree (1M tokens/day)ChromaDBVector databaseFree (local)sentence-transformersText embeddings (all-MiniLM-L6-v2)Free (local)python-dotenvEnvironment managementFree
Frontend
ToolPurposeCostReact 18 + ViteUI frameworkFreelucide-reactIconsFreeOutfit + JetBrains MonoFontsFree
Dataset
990-product grocery inventory from Kaggle with real product names, supplier names, categories, and prices. Expiry dates regenerated relative to today using category-aware distributions.

Features
Tab 1 — Agent Pipeline

5 nodes light up in sequence as each agent runs
Color-coded: Orchestrator (purple) → Demand (blue) → Waste (red) → Pricing (amber) → Restock (green)
Live trace terminal streams agent logs in real time
5 stat counters animate from — to real values

Tab 2 — Dashboard

Full waste alerts table with product, category, expiry, surplus, discount, new price, revenue saved
Full restock orders table with supplier names and AI-generated instructions
AI action summary written by Llama 3.1

Tab 3 — Digital Shelf

990 products displayed as color-coded cards
Red = critical (expires today), Amber = high risk, Blue = medium, Green = safe
Click any card → expiry countdown, surplus units, AI recommendation
One-click Approve to mark actions done
Filter by risk level

Tab 4 — Savings Counter

Dollar amount animates from $0 to real recovered revenue
Progress bar toward $5,000 daily target
Annual projection calculated live
4 stat counters for critical items, high risk, orders, products scanned


Project Structure
ShelfSense/
├── agents/
│   ├── __init__.py
│   ├── demand_agent.py      # NumPy forecasting + trend detection
│   ├── waste_agent.py       # Rule engine + surplus calculation
│   ├── pricing_agent.py     # Batch LLM prompting via Groq
│   └── restock_agent.py     # RAG-based supplier query + orders
├── data/
│   ├── grocery_inventory_2026.csv   # 990 products
│   └── supplier_policy.txt          # RAG document
├── utils/
│   ├── __init__.py
│   ├── data_loader.py       # pandas CSV loading + feature engineering
│   └── rag_store.py         # ChromaDB + sentence-transformers setup
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Main React app — 4 tabs
│   │   └── App.css          # Dark theme styles
│   ├── vite.config.js       # Proxy to FastAPI backend
│   └── package.json
├── orchestrator.py          # Coordinates all 4 agents + synthesis
├── api.py                   # FastAPI endpoints
├── app.py                   # Gradio fallback UI
├── .env                     # GROQ_API_KEY (not committed)
└── requirements.txt

Quick Start
Prerequisites

Python 3.9+
Node.js 18+
A free Groq API key

1. Clone the repo
bashgit clone https://github.com/yourusername/shelfsense-ai.git
cd shelfsense-ai
2. Set up Python environment
bashpython3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
3. Add your Groq API key
Create a .env file in the project root:
bashGROQ_API_KEY=gsk_your_key_here
Get your free key at console.groq.com — no credit card required.
4. Start the Python backend
bashsource venv/bin/activate
python3 -m uvicorn api:app --port 9000
You should see:
INFO: Uvicorn running on http://127.0.0.1:9000
5. Start the React frontend
Open a new terminal tab:
bashcd frontend
npm install
npm run dev
6. Open the app
Go to http://localhost:5173 and click any demo question.

How It Works — Step by Step
1. Manager types a question
React sends POST /api/ask to FastAPI with { "question": "What needs my attention today?" }
2. Orchestrator loads inventory
pandas reads grocery_inventory_2026.csv, renames columns, strips $ from prices, and generates expiry_days per product using category-aware distributions.
3. Demand Agent runs
For each of 990 products, NumPy generates 30 days of synthetic sales history using np.random.seed(42) for reproducibility. It calculates a 7-day rolling average, a 14-day rolling average, and a forecast. Trend is detected by comparing the two averages — if 7-day is >10% above 14-day, trend is rising.
4. Waste Agent runs
Loops through every product where expiry_days ≤ 3. Calculates expected_sales = avg_daily_demand × expiry_days. If qty_on_hand > expected_sales, that's a surplus. Assigns discount tier, calculates discounted price and revenue saved. Sorts by urgency.
5. Pricing Agent runs
Takes the top 10 waste alerts. Builds a single batch prompt with all 10 items numbered 1–10. Makes one API call to llama-3.1-8b-instant on Groq. Parses the numbered response back into per-product recommendations.
6. Restock Agent runs
Finds products where qty_on_hand < forecast_7d × 1.5. Queries ChromaDB for supplier policy context. Makes one batch LLM call for the top 10 understocked items. Returns purchase orders with quantities and supplier instructions.
7. Orchestrator synthesizes
Builds a final prompt with all results and makes one more LLM call for the morning briefing. Returns { trace, summary, recommendations, orders } to FastAPI.
8. React renders everything
Pipeline nodes animate, trace streams in, summary appears, tables populate, savings counter animates.

Requirements
groq
fastapi
uvicorn
pandas
numpy
chromadb
sentence-transformers
python-dotenv
gradio
scikit-learn
pydantic

Environment Variables
VariableDescriptionRequiredGROQ_API_KEYYour Groq API key from console.groq.comYes
