import os
import sys
sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from groq import Groq
from dotenv import load_dotenv
from utils.rag_store import query as rag_query

load_dotenv()

def run(inventory_df, demand_forecast, max_items=10):
    client = Groq(api_key=os.environ.get("GROQ_API_KEY"))

    forecast_map = {r['product_id']: r for r in demand_forecast}
    candidates = []

    for _, row in inventory_df.iterrows():
        pid = row['product_id']
        qty = row['qty_on_hand']
        forecast = forecast_map.get(pid, {})
        forecast_7d = forecast.get('forecast_7d', 0)

        reorder_threshold = forecast_7d * 1.5
        if qty >= reorder_threshold:
            continue

        units_needed = int(forecast_7d * 1.2 - qty)
        if units_needed <= 0:
            continue

        candidates.append({
            'product_id':   pid,
            'product_name': row['product_name'],
            'category':     row['category'],
            'current_stock': int(qty),
            'forecast_7d':  forecast_7d,
            'units_to_order': units_needed,
            'supplier_name': row.get('supplier_name', 'Unknown')
        })

    # Sort by urgency — lowest stock relative to forecast first
    candidates.sort(key=lambda x: x['current_stock'] / max(x['forecast_7d'], 1))
    top_candidates = candidates[:max_items]

    if not top_candidates:
        return []

    # Get supplier policy once via RAG
    policy_context = rag_query("minimum order quantities and lead times for all suppliers")

    # ONE batch LLM call for all restock items
    items_text = "\n".join([
        f"{i+1}. {c['product_name']} ({c['category']}) — "
        f"stock={c['current_stock']}, need={c['units_to_order']} units, "
        f"supplier={c['supplier_name']}"
        for i, c in enumerate(top_candidates)
    ])

    prompt = f"""You are a grocery store inventory manager. For each item give ONE sentence restock order.

Supplier policy:
{policy_context}

Items to restock:
{items_text}

Reply in this exact format:
1. [order instruction]
2. [order instruction]
etc."""

    response = client.chat.completions.create(
       model="llama-3.1-8b-instant",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=400,
        temperature=0.2
    )

    raw = response.choices[0].message.content.strip()
    lines = [l.strip() for l in raw.split('\n') if l.strip()]

    advice_map = {}
    for line in lines:
        for i in range(1, len(top_candidates) + 1):
            if line.startswith(f"{i}."):
                advice_map[i-1] = line[len(f"{i}."):].strip()
                break

    orders = []
    for i, c in enumerate(top_candidates):
        orders.append({
            **c,
            'restock_advice': advice_map.get(i, f"Order {c['units_to_order']} units from {c['supplier_name']} immediately.")
        })

    return orders