import sqlite3
import pandas as pd
import os

db_path = "ai-service-python/data.db"

if not os.path.exists(db_path):
    print(f"Error: Database file not found at {db_path}")
else:
    conn = sqlite3.connect(db_path)
    print("\n--- USERS ---")
    users = pd.read_sql_query("SELECT id, username, email, role, created_at FROM users", conn)
    print(users if not users.empty else "No users registered yet.")

    print("\n--- RECENT SHIPMENTS ---")
    shipments = pd.read_sql_query("SELECT id, origin_city, destination_city, risk_level, status, created_at FROM shipments ORDER BY id DESC LIMIT 10", conn)
    print(shipments if not shipments.empty else "No shipments found.")
    
    conn.close()
