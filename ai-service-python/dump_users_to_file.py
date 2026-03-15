import sqlite3
import json

conn = sqlite3.connect('d:/project/ai-service-python/data.db')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()
cursor.execute('SELECT id, username, email FROM users')
rows = [dict(row) for row in cursor.fetchall()]
with open('users_list_debug.json', 'w', encoding='utf-8') as f:
    json.dump(rows, f, indent=2)
conn.close()
