import requests
import os
from dotenv import load_dotenv

load_dotenv()

TOMTOM_API_KEY = os.getenv("TOMTOM_API_KEY")
print(f"Testing TomTom Tiles with Key: {TOMTOM_API_KEY[:6]}...")

# Standard Raster Tile request
url = f"https://api.tomtom.com/map/1/tile/basic/main/0/0/0.png?key={TOMTOM_API_KEY}"

try:
    resp = requests.get(url, timeout=10)
    print(f"Status: {resp.status_code}")
    if resp.status_code == 200:
        print("Success! Key works for Tiles.")
    else:
        print("Error details:")
        print(resp.text)
except Exception as e:
    print(f"Request failed: {e}")
