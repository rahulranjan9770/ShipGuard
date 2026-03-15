import requests

print("Testing OSRM for Mumbai to Delhi...")

# lon,lat
p1 = "72.8777,19.0760"
p2 = "77.1025,28.7041"
url = f"http://router.project-osrm.org/route/v1/driving/{p1};{p2}"
params = {
    "overview": "full",
    "geometries": "geojson"
}

try:
    resp = requests.get(url, params=params, timeout=10)
    print(f"Status: {resp.status_code}")
    if resp.status_code == 200:
        data = resp.json()
        route = data["routes"][0]
        print("SUCCESS: OSRM is working!")
        print(f"Distance: {route['distance']/1000:.2f} km")
        print(f"Time: {route['duration']/60:.1f} minutes")
        print(f"Number of points: {len(route['geometry']['coordinates'])}")
    else:
        print(f"OSRM Error: {resp.text}")
except Exception as e:
    print(f"Request failed: {e}")
