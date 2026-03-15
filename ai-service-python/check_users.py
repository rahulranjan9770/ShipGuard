import sqlite3
import os

db_path = 'data.db'
if not os.path.exists(db_path):
    print(f"Database {db_path} not found")
else:
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    # Check for the specific user
    query = "SELECT id, username, email FROM users WHERE username='Muskan' OR email='muskan@gmail.com'"
    cursor.execute(query)
    rows = cursor.fetchall()
    
    if rows:
        print("Found matching users:")
        for row in rows:
            print(f"ID: {row['id']}, Username: {row['username']}, Email: {row['email']}")
    else:
        print("No matching users found in data.db")
        
    # Also list all users for context
    print("\nAll users in database:")
    cursor.execute("SELECT id, username, email FROM users")
    all_users = cursor.fetchall()
    for user in all_users:
         print(f"ID: {user['id']}, Username: {user['username']}, Email: {user['email']}")
         
    conn.close()
