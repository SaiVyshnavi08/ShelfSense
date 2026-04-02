import os
import sys
sys.path.append(os.path.dirname(__file__))
from groq import Groq
from dotenv import load_dotenv
from utils.data_loader import load_inventory
from agents.demand_agent import run as demand_run
from agents.waste_agent import run as waste_run
from agents.pricing_agent import run as pricing_run
from agents.restock_agent import run as restock_run

load_dotenv()

def run(user_query):
    trace = []
    client = Groq(api_key=os.environ.get("GROQ_API_KEY"))

    trace.append("[ Orchestrator ] Received query: " + user_query)
    trace.append("[ Orchestrator ] Loading store inventory...")

    df = load_inventory()
    trace.append(f"[ Orchestrator ] Loaded {len(df)} products from inventory")

    trace.append("[ Demand Agent ] Forecasting 7-day demand...")
    forecast = demand_run(df)
    trace.append(f"[ Demand Agent ] Done — forecast ready for {len(forecast)} products")

    trace.append("[ Waste Agent  ] Scanning for expiry risks...")
    alerts = waste_run(df, forecast)
    trace.append(f"[ Waste Agent  ] Found {len(alerts)} products at risk")

    trace.append("[ Pricing Agent] Generating AI markdown recommendations...")
    recommendations = pricing_run(alerts)
    trace.append(f"[ Pricing Agent] Done — {len(recommendations)} recommendations ready")

    trace.append("[ Restock Agent] Checking reorder needs via RAG...")
    orders = restock_run(df, forecast)
    trace.append(f"[ Restock Agent] Done — {len(orders)} restock orders generated")

    trace.append("[ Orchestrator ] Synthesizing final action plan...")

    waste_summary = "\n".join([
        f"- {r['product_name']}: {r['surplus_units']} surplus units, "
        f"expires in {r['expiry_days']} day(s), "
        f"discount {r['recommended_discount']}% → ${r['discounted_price']}"
        for r in recommendations
    ])

    restock_summary = "\n".join([
        f"- {o['product_name']}: order {o['units_to_order']} units "
        f"(stock={o['current_stock']}, forecast={o['forecast_7d']})"
        for o in orders[:5]
    ])

    total_savings = sum(r['revenue_saved'] for r in recommendations)

    prompt = f"""You are ShelfSense, an AI store intelligence system.
A grocery store manager asked: "{user_query}"

Here is today's analysis:

WASTE ALERTS ({len(recommendations)} items):
{waste_summary}

TOP RESTOCK ORDERS ({min(5, len(orders))} of {len(orders)} items):
{restock_summary}

TOTAL RECOVERABLE REVENUE: ${round(total_savings, 2)}

Write a clear, friendly morning briefing for the manager.
Use this structure:
1. One sentence summary of the situation
2. Top 3 urgent actions (numbered)
3. One encouraging closing line

Keep it under 150 words. Be specific with product names and numbers."""

    response = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=150,
        temperature=0.4
    )

    final_summary = response.choices[0].message.content.strip()
    trace.append("[ Orchestrator ] Action plan ready!")

    return "\n".join(trace), final_summary, recommendations, orders