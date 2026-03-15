import requests

def test_paradip_mumbai_detail():
    url = "http://localhost:8000/predict"
    payload = {
        "origin_city": "Paradip Port",
        "destination_city": "Mumbai Port",
        "shipping_mode": "Waterways",
        "carrier_name": "COSCO",
        "shipment_date": "2026-03-13",
        "sla_delivery_days": 5
    }
    
    print(f"Testing detailed maritime routing...")
    try:
        resp = requests.post(url, json=payload)
        if resp.status_code == 200:
            data = resp.json()
            routing = data.get("routing_info", {})
            primary = next((r for r in routing.get("routes", []) if r.get("is_primary")), None)
            if primary:
                geom = primary.get("geometry", [])
                print("Geometry Points:")
                for p in geom:
                    print(f"  {p}")
            else: print("No primary route.")
        else: print(f"Error: {resp.status_code}")
    except Exception as e: print(f"Failed: {e}")

if __name__ == "__main__":
    test_paradip_mumbai_detail()
