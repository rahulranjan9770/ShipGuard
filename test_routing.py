import math
import random
import requests
import json

# Mocking parts of main.py for testing
CITY_COORDS = {
    "Mumbai": [72.8777, 19.0760],
    "Delhi": [77.1025, 28.6139],
    "Bangalore": [77.5946, 12.9716],
    "Kochi Airport": [76.4019, 10.1519],
    "Kochi Port": [76.2705, 9.9667],
}

def get_city_coords(city):
    return CITY_COORDS.get(city, [75, 20])

def find_nearest_facility(coords, type):
    # Mocking for testing
    if type == "Airport": return "Kochi Airport"
    if type == "Port": return "Kochi Port"

COASTAL_CORRIDOR = [[76.27, 9.96], [80.30, 13.09]]

# Paste the logic from get_routing_info for standalone verification
def get_routing_info_test(origin, destination, transport_type="road"):
    origin_coords = get_city_coords(origin)
    dest_coords   = get_city_coords(destination)
    
    def get_road_leg(start_coords, end_coords):
        dist_deg = math.sqrt((start_coords[0]-end_coords[0])**2 + (start_coords[1]-end_coords[1])**2)
        km = round(dist_deg * 125, 2)
        return {"distance_km": km, "travel_time_minutes": round(km/50*60, 1), "geometry": [start_coords, end_coords]}

    legs = []
    if transport_type == "road":
        legs.append(get_road_leg(origin_coords, dest_coords))
    elif transport_type == "air":
        hub_a = find_nearest_facility(origin_coords, "Airport")
        hub_b = find_nearest_facility(dest_coords, "Airport")
        hub_a_coords = get_city_coords(hub_a)
        hub_b_coords = get_city_coords(hub_b)
        l1 = get_road_leg(origin_coords, hub_a_coords); legs.append(l1)
        if hub_a != hub_b:
            dist = math.sqrt(((hub_a_coords[0]-hub_b_coords[0])*111)**2 + ((hub_a_coords[1]-hub_b_coords[1])*111)**2)
            legs.append({"distance_km": round(dist, 2), "travel_time_minutes": 120, "geometry": [hub_a_coords, hub_b_coords]})
        l3 = get_road_leg(hub_b_coords, dest_coords); legs.append(l3)
        
    total_dist = sum(l["distance_km"] for l in legs)
    unified_geom = []
    for l in legs: unified_geom.extend(l["geometry"])
    
    return {"distance_km": total_dist, "legs_count": len(legs), "geom_len": len(unified_geom)}

print("ROAD test:", get_routing_info_test("Mumbai", "Delhi", "road"))
print("AIR test:", get_routing_info_test("Mumbai", "Delhi", "air"))
