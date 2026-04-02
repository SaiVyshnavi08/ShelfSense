import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

def generate_synthetic_sales(inventory_df):
    np.random.seed(42)
    records = []
    today = datetime.today()

    for _, row in inventory_df.iterrows():
        for days_ago in range(30, 0, -1):
            date = today - timedelta(days=days_ago)
            base_demand = np.random.randint(5, 25)
            weekend_boost = 1.4 if date.weekday() >= 5 else 1.0
            noise = np.random.uniform(0.8, 1.2)
            qty_sold = max(1, int(base_demand * weekend_boost * noise))
            records.append({
                'product_id': row['product_id'],
                'product_name': row['product_name'],
                'date': date.strftime('%Y-%m-%d'),
                'qty_sold': qty_sold,
                'category': row['category']
            })

    return pd.DataFrame(records)


def run(inventory_df):
    sales_df = generate_synthetic_sales(inventory_df)

    results = []
    today = datetime.today()

    for product_id in inventory_df['product_id'].unique():
        product_sales = sales_df[sales_df['product_id'] == product_id].copy()
        product_sales['date'] = pd.to_datetime(product_sales['date'])
        product_sales = product_sales.sort_values('date')

        recent_7d = product_sales.tail(7)['qty_sold']
        recent_14d = product_sales.tail(14)['qty_sold']

        avg_7d = recent_7d.mean()
        avg_14d = recent_14d.mean()
        forecast_7d = round(avg_7d * 7)

        if avg_7d > avg_14d * 1.1:
            trend = 'rising'
        elif avg_7d < avg_14d * 0.9:
            trend = 'falling'
        else:
            trend = 'stable'

        product_name = inventory_df[
            inventory_df['product_id'] == product_id
        ]['product_name'].values[0]

        results.append({
            'product_id': product_id,
            'product_name': product_name,
            'avg_daily_demand': round(avg_7d, 1),
            'forecast_7d': forecast_7d,
            'trend': trend
        })

    return results