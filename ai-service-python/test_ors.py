import requests
import os
from dotenv import load_dotenv

load_dotenv()

ORS_API_KEY = os.getenv("ORS_API_KEY")
print(f"Testing ORS with Key: {ORS_API_KEY[:10]}...")

url = "https://api.openrouteservice.org/v2/directions/driving-car/geojson"
headers = {"Authorization": ORS_API_KEY, "Content-Type": "application/json"}
payload = {
    "coordinates": [[72.8777, 19.0760], [77.1025, 28.7041]], # Mumbai to Delhi
    "units": "km"
}

try:
    resp = requests.post(url, json=payload, headers=headers, timeout=10)
    print(f"Status: {resp.status_code}")
    if resp.status_code == 200:
        print("Success! First few coords:")
        print(resp.json()["features"][0]["geometry"]["coordinates"][:5])
    else:
        print("Error details:")
        print(resp.text)
except Exception as e:
    print(f"Request failed: {e}")
