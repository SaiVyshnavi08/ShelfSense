import sys, os
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

def run(inventory_df, demand_forecast):
    forecast_map = {
        r['product_id']: r for r in demand_forecast
    }

    alerts = []

    for _, row in inventory_df.iterrows():
        pid = row['product_id']
        qty = row['qty_on_hand']
        expiry = row['expiry_days']
        price = row['unit_price']

        if expiry > 3:
            continue

        forecast = forecast_map.get(pid, {})
        forecast_7d = forecast.get('forecast_7d', 0)
        daily_demand = forecast.get('avg_daily_demand', 1)

        expected_sales = round(daily_demand * expiry)
        surplus = max(0, qty - expected_sales)

        if surplus == 0:
            continue

        if expiry <= 1:
            recommended_discount = 45
        elif expiry <= 2:
            recommended_discount = 30
        else:
            recommended_discount = 18

        discounted_price = round(price * (1 - recommended_discount / 100), 2)
        revenue_saved = round(surplus * discounted_price, 2)

        alerts.append({
            'product_id': pid,
            'product_name': row['product_name'],
            'qty_on_hand': int(qty),
            'expiry_days': int(expiry),
            'expected_sales': expected_sales,
            'surplus_units': int(surplus),
            'recommended_discount': recommended_discount,
            'original_price': float(price),
            'discounted_price': discounted_price,
            'revenue_saved': revenue_saved,
            'urgency': 'critical' if expiry <= 1 else 'high' if expiry <= 2 else 'medium'
        })

    alerts.sort(key=lambda x: (x['expiry_days'], -x['surplus_units']))
    return alerts