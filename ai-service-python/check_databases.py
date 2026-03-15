import sqlite3
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DB = os.path.join(BASE_DIR, "data.db")
SHIP_DB = os.path.join(BASE_DIR, "shipment.db")

def check():
    print(f"Checking {DATA_DB}...")
    if os.path.exists(DATA_DB):
        conn = sqlite3.connect(DATA_DB)
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
        tables = [r[0] for r in cursor.fetchall()]
        print(f"Tables in data.db: {tables}")
        conn.close()
    else:
        print("data.db NOT FOUND")

    print(f"\nChecking {SHIP_DB}...")
    if os.path.exists(SHIP_DB):
        conn = sqlite3.connect(SHIP_DB)
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
        tables = [r[0] for r in cursor.fetchall()]
        print(f"Tables in shipment.db: {tables}")
        conn.close()
    else:
        print("shipment.db NOT FOUND")

if __name__ == "__main__":
    check()
