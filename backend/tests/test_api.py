import pytest
from backend.app import create_app

@pytest.fixture
def client():
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client

def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.get_json()
    assert data["status"] == "healthy"
    assert "MM0705" in data["course"]

def test_get_locations(client):
    res = client.get("/api/locations")
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    assert data["count"] >= 15
    assert any(loc["id"] == "LOC_MG" for loc in data["locations"])

def test_get_locations_with_category_filter(client):
    res = client.get("/api/locations?category=academic")
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    for loc in data["locations"]:
        assert loc["category"] == "academic"

def test_get_graph(client):
    res = client.get("/api/graph")
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    assert "locations" in data
    assert "walkways" in data
    assert len(data["walkways"]) >= 30

def test_calculate_route_valid(client):
    payload = {
        "source": "LOC_MG",
        "destination": "LOC_LIB",
        "weight_metric": "distance",
        "accessible_only": False
    }
    res = client.post("/api/route", json=payload)
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    route = data["route"]
    assert route["source"] == "LOC_MG"
    assert route["destination"] == "LOC_LIB"
    assert route["total_distance_meters"] > 0
    assert len(route["instructions"]) >= 2

def test_calculate_route_same_source_and_destination(client):
    payload = {
        "source": "LOC_MG",
        "destination": "LOC_MG"
    }
    res = client.post("/api/route", json=payload)
    assert res.status_code == 400
    data = res.get_json()
    assert data["success"] is False
    assert "cannot be the same" in data["error"]

def test_calculate_route_missing_fields(client):
    res = client.post("/api/route", json={"source": "LOC_MG"})
    assert res.status_code == 400
    data = res.get_json()
    assert data["success"] is False

def test_calculate_alternative_routes(client):
    payload = {
        "source": "LOC_MG",
        "destination": "LOC_LIB",
        "weight_metric": "distance"
    }
    res = client.post("/api/alternative-routes", json=payload)
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    assert data["data"]["has_primary"] is True
    assert data["data"]["has_alternative"] is True
    assert "comparison" in data["data"]

def test_block_unblock_reset_walkways(client):
    # Block W01
    res_block = client.post("/api/walkways/block", json={"walkway_id": "W01"})
    assert res_block.status_code == 200
    assert "W01" in res_block.get_json()["blocked_walkways"]

    # Graph shows W01 blocked
    res_graph = client.get("/api/graph")
    w01 = next(w for w in res_graph.get_json()["walkways"] if w["id"] == "W01")
    assert w01["is_blocked"] is True

    # Unblock W01
    res_unblock = client.post("/api/walkways/unblock", json={"walkway_id": "W01"})
    assert res_unblock.status_code == 200
    assert "W01" not in res_unblock.get_json()["blocked_walkways"]

    # Reset
    res_reset = client.post("/api/walkways/reset")
    assert res_reset.status_code == 200
    assert len(res_reset.get_json()["blocked_walkways"]) == 0

def test_accessibility_route_endpoint(client):
    payload = {
        "source": "LOC_MAIN",
        "destination": "LOC_LIB"
    }
    res = client.post("/api/accessibility-route", json=payload)
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    # W21 has stairs, so accessible route must avoid W21
    assert "W21" not in data["route"]["edge_ids"]

def test_graph_analysis_endpoint(client):
    res = client.get("/api/graph/analysis")
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    analysis = data["analysis"]
    assert analysis["vertex_count"] == 16
    assert analysis["handshaking_lemma"]["is_verified"] is True
    assert "adjacency_matrix" in analysis
    assert "adjacency_list" in analysis

def test_graph_paths_endpoint(client):
    payload = {
        "source": "LOC_MG",
        "destination": "LOC_MAIN",
        "max_depth": 4
    }
    res = client.post("/api/graph/paths", json=payload)
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    assert data["data"]["total_paths_found"] >= 1
    assert "combinatorial_explanation" in data["data"]

def test_graph_paths_invalid_depth_returns_400(client):
    res = client.post("/api/graph/paths", json={"source": "LOC_MG", "destination": "LOC_MAIN", "max_depth": "bad"})
    assert res.status_code == 400
    assert res.get_json()["success"] is False

def test_discrete_math_demos_endpoint(client):
    res = client.get("/api/discrete-math/demos")
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    modules = data["modules"]
    assert "unit1_logic_and_proofs" in modules
    assert "unit2_basic_counting" in modules
    assert "unit3_pigeonhole_principle" in modules
    assert "unit4_recurrence_relations" in modules
    assert "unit5_modular_arithmetic" in modules
