import requests

def test_paradip_mumbai():
    url = "http://localhost:8000/predict"
    payload = {
        "origin_city": "Paradip Port",
        "destination_city": "Mumbai Port",
        "shipping_mode": "Waterways",
        "carrier_name": "COSCO",
        "shipment_date": "2026-03-13",
        "sla_delivery_days": 5
    }
    
    print(f"Testing maritime routing from {payload['origin_city']} to {payload['destination_city']}...")
    try:
        resp = requests.post(url, json=payload)
        if resp.status_code == 200:
            data = resp.json()
            routing = data.get("routing_info", {})
            routes = routing.get("routes", [])
            primary = next((r for r in routes if r.get("is_primary")), None)
            
            if primary:
                geom = primary.get("geometry", [])
                print(f"Success! Route contains {len(geom)} points.")
                # Check if it includes Cape Comorin (~77.5, 8.0)
                passed_south = any(p[1] < 10 for p in geom)
                if passed_south:
                    print("Verified: Route rounds the southern tip of India.")
                else:
                    print("Warning: Route might still be crossing land.")
            else:
                print("Error: No primary route found.")
        else:
            print(f"Error: {resp.status_code} - {resp.text}")
    except Exception as e:
        print(f"Connection failed: {e}")

if __name__ == "__main__":
    test_paradip_mumbai()
