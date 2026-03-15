import requests
import json

base_url = "http://localhost:8000"

def test_login(email, password):
    print(f"Testing login for {email}...")
    try:
        resp = requests.post(f"{base_url}/auth/login", json={"email": email, "password": password}, timeout=5)
        print(f"Status: {resp.status_code}")
        print(f"Response: {resp.json()}")
    except Exception as e:
        print(f"Error: {e}")

# Try current test user
test_login("test789@example.com", "password123")
# Try admin
test_login("admin@shipguard.com", "admin123")
