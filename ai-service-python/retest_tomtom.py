import requests
import os
from dotenv import load_dotenv

load_dotenv()

TOMTOM_API_KEY = os.getenv("TOMTOM_API_KEY")
print(f"Testing TomTom with Key: {TOMTOM_API_KEY}")

# Mumbai to Delhi
# TomTom expects lat,lon for calculateRoute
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
        print("SUCCESS: TomTom Routing is working!")
        data = resp.json()
        print(f"Distance: {data['routes'][0]['summary']['lengthInMeters']/1000:.2f} km")
    else:
        print("STILL 403: TomTom key lacks Routing permissions.")
        print(f"Response: {resp.text}")
except Exception as e:
    print(f"Request failed: {e}")
