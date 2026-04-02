import os
import sys
sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

def run(waste_alerts, max_items=10):
    client = Groq(api_key=os.environ.get("GROQ_API_KEY"))

    # Only call LLM for top priority items — sorted by urgency and surplus
    priority = sorted(waste_alerts, key=lambda x: (x['expiry_days'], -x['surplus_units']))
    top_alerts = priority[:max_items]

    # Build ONE batch prompt instead of one call per item
    items_text = "\n".join([
        f"{i+1}. {a['product_name']} — expires in {a['expiry_days']} day(s), "
        f"surplus {a['surplus_units']} units, current price ${a['original_price']}, "
        f"suggested discount {a['recommended_discount']}%"
        for i, a in enumerate(top_alerts)
    ])

    prompt = f"""You are a grocery store pricing expert. For each item below give ONE sentence of advice for the store manager. Be direct and specific.

{items_text}

Reply in this exact format for each item:
1. [advice]
2. [advice]
etc."""

    response = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=400,
        temperature=0.3
    )

    raw = response.choices[0].message.content.strip()
    lines = [l.strip() for l in raw.split('\n') if l.strip()]

    # Parse numbered responses
    advice_map = {}
    for line in lines:
        for i in range(1, len(top_alerts) + 1):
            if line.startswith(f"{i}."):
                advice_map[i-1] = line[len(f"{i}."):].strip()
                break

    recommendations = []
    for i, alert in enumerate(top_alerts):
        recommendations.append({
            **alert,
            'ai_advice': advice_map.get(i, f"Discount {alert['recommended_discount']}% immediately to clear surplus before expiry.")
        })

    return recommendations