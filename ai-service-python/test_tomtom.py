import requests
import os
from dotenv import load_dotenv

load_dotenv()

TOMTOM_API_KEY = os.getenv("TOMTOM_API_KEY")
print(f"Testing TomTom with Key: {TOMTOM_API_KEY[:6]}...")

# Mumbai to Delhi
locs = "19.0760,72.8777:28.7041,77.1025"
url = f"https://api.tomtom.com/routing/1/calculateRoute/{locs}/json"
params = {
    "key": TOMTOM_API_KEY,
    "routeType": "fastest",
    "traffic": "true",
    "maxAlternatives": 1
}

try:
    resp = requests.get(url, params=params, timeout=10)
    print(f"Status: {resp.status_code}")
    if resp.status_code == 200:
        data = resp.json()
        route = data["routes"][0]
        summary = route["summary"]
        points = route["legs"][0]["points"]
        print(f"Distance: {summary['lengthInMeters']/1000:.2f} km")
        print(f"Time: {summary['travelTimeInSeconds']/60:.1f} minutes")
        print(f"First 3 points: {points[:3]}")
    else:
        print("Error details:")
        print(resp.text)
except Exception as e:
    print(f"Request failed: {e}")
