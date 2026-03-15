import sqlite3
import os

db_path = 'd:/project/ai-service-python/data.db'
conn = sqlite3.connect(db_path)
cursor = conn.cursor()
cursor.execute("DELETE FROM users WHERE username='Muskan' OR email='muskan@gmail.com'")
count = cursor.rowcount
conn.commit()
conn.close()
print(f"Removed {count} users from database.")
