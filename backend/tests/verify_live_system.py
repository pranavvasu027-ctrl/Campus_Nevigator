import urllib.request
import json

base = "http://127.0.0.1:5001/api"

def post(endpoint, data):
    req = urllib.request.Request(
        f"{base}{endpoint}", 
        data=json.dumps(data).encode("utf-8"), 
        headers={"Content-Type": "application/json"}
    )
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode())

def get(endpoint):
    with urllib.request.urlopen(f"{base}{endpoint}") as resp:
        return resp.status, json.loads(resp.read().decode())

print("--- 1. Health ---")
status, data = get("/health")
assert status == 200 and data["status"] == "healthy"
print("✓ Health OK")

print("--- 2. Locations ---")
status, data = get("/locations")
assert status == 200 and len(data["locations"]) == 16
print("✓ 16 Locations verified")

print("--- 3. Shortest Distance vs Fastest Time ---")
status, r_dist = post("/route", {"source": "LOC_LHC", "destination": "LOC_LIB", "weight_metric": "distance"})
status, r_time = post("/route", {"source": "LOC_LHC", "destination": "LOC_LIB", "weight_metric": "time"})

dist_m = r_dist["route"]["total_distance_meters"]
dist_t = r_dist["route"]["total_time_seconds"]
time_m = r_time["route"]["total_distance_meters"]
time_t = r_time["route"]["total_time_seconds"]

print(f"Distance mode: {r_dist['route']['path_nodes']} -> {dist_m}m, {dist_t}s")
print(f"Time mode:     {r_time['route']['path_nodes']} -> {time_m}m, {time_t}s")

assert dist_m <= time_m, "Distance mode must yield smaller or equal distance"
assert time_t <= dist_t, "Time mode must yield smaller or equal time"
assert r_dist["route"]["path_nodes"] != r_time["route"]["path_nodes"], "Distance and Time modes should pick different optimal paths"
print("✓ Distance mode picked shorter distance, Time mode picked faster time!")

print("--- 4. Accessibility Filtering ---")
status, r_normal = post("/route", {"source": "LOC_MAIN", "destination": "LOC_LIB", "accessible_only": False})
status, r_acc = post("/route", {"source": "LOC_MAIN", "destination": "LOC_LIB", "accessible_only": True})
assert "W21" in r_normal["route"]["edge_ids"]
assert "W21" not in r_acc["route"]["edge_ids"]
print("✓ Accessible mode successfully avoided stairs walkway W21!")

print("--- 5. Block Walkway & Recalculate ---")
status, r_init = post("/route", {"source": "LOC_MG", "destination": "LOC_H10"})
assert r_init["route"]["edge_ids"] == ["W01"]
post("/walkways/block", {"walkway_id": "W01"})
status, r_blocked = post("/route", {"source": "LOC_MG", "destination": "LOC_H10"})
assert "W01" not in r_blocked["route"]["edge_ids"]
assert r_blocked["route"]["path_nodes"] == ["LOC_MG", "LOC_LHC", "LOC_KRE", "LOC_H10"]
print("✓ Walkway W01 blocked and dynamically rerouted via LHC & KReSIT!")

print("--- 6. Alternative Routes (Yen) ---")
post("/walkways/reset", {})
status, alt_data = post("/alternative-routes", {"source": "LOC_MG", "destination": "LOC_LIB"})
assert alt_data["data"]["has_primary"] is True
assert alt_data["data"]["has_alternative"] is True
assert alt_data["data"]["comparison"]["distance_difference_meters"] >= 0
summary = alt_data["data"]["comparison"]["summary"]
print(f"✓ Alternative route found: {summary}")

print("--- 7. Graph Analysis & Handshaking Lemma ---")
status, analysis = get("/graph/analysis")
assert analysis["analysis"]["handshaking_lemma"]["is_verified"] is True
sum_deg = analysis["analysis"]["handshaking_lemma"]["sum_of_degrees"]
two_e = analysis["analysis"]["handshaking_lemma"]["two_times_edges"]
print(f"✓ Handshaking Lemma verified: sum(deg) = {sum_deg} == 2|E| = {two_e}")

print("--- 8. Simple Paths Counting (Unit 2) ---")
status, paths = post("/graph/paths", {"source": "LOC_MG", "destination": "LOC_MAIN", "max_depth": 4})
assert paths["data"]["total_paths_found"] >= 1
print(f"✓ Found {paths['data']['total_paths_found']} simple paths for Unit 2 combinatorics demonstration")

print("\nALL 8 SYSTEM INTEGRATION TESTS PASSED PERFECTLY!")
