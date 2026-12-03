import pytest
from backend.app import create_app
from backend.graph_engine import CampusGraphEngine

@pytest.fixture
def engine():
    return CampusGraphEngine()

@pytest.fixture
def client():
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client

def test_case_insensitive_ids(engine):
    """Verify lowercase IDs are normalized and handled gracefully."""
    res = engine.dijkstra("loc_mg", "loc_lib", weight_metric="distance")
    assert res is not None
    assert res["path_nodes"][0] == "LOC_MG"
    assert res["path_nodes"][-1] == "LOC_LIB"

def test_walkway_blocking_case_insensitive(engine):
    """Verify walkway block/unblock handles lowercase strings."""
    engine.block_walkway("w01")
    assert "W01" in engine.blocked_walkways
    engine.unblock_walkway("w01")
    assert "W01" not in engine.blocked_walkways

def test_exact_edge_sum_equality_primary_and_alternative(engine):
    """
    Verify that displayed total distance and time equal the exact sum of edges
    for both primary and alternative routes.
    """
    alt_res = engine.get_alternative_route("LOC_MG", "LOC_LIB", weight_metric="distance")
    assert alt_res["has_primary"] is True
    assert alt_res["has_alternative"] is True

    # Primary check
    p = alt_res["primary_route"]
    p_edge_dist_sum = sum(e["distance_meters"] for e in p["path_edges"])
    p_edge_time_sum = sum(e["estimated_time_seconds"] for e in p["path_edges"])
    assert p["total_distance_meters"] == p_edge_dist_sum
    assert p["total_time_seconds"] == p_edge_time_sum

    # Alternative check
    a = alt_res["alternative_route"]
    a_edge_dist_sum = sum(e["distance_meters"] for e in a["path_edges"])
    a_edge_time_sum = sum(e["estimated_time_seconds"] for e in a["path_edges"])
    assert a["total_distance_meters"] == a_edge_dist_sum
    assert a["total_time_seconds"] == a_edge_time_sum

def test_complete_disconnection_cut_set(engine):
    """
    Test blocking all connections into Hostel 15 (LOC_H15).
    Walkways entering LOC_H15: W27 (from SAC) and W28 (from Gymkhana).
    Blocking both must return None (unreachable).
    """
    engine.block_walkway("W27")
    engine.block_walkway("W28")
    
    route = engine.dijkstra("LOC_MG", "LOC_H15")
    assert route is None

    # Unblocking one restores reachability
    engine.unblock_walkway("W27")
    restored = engine.dijkstra("LOC_MG", "LOC_H15")
    assert restored is not None
    assert restored["path_nodes"][-1] == "LOC_H15"

def test_accessibility_partitioning(engine):
    """
    If the only open path between two nodes has stairs, accessible_only=True must report None
    while accessible_only=False finds the route.
    """
    # Block all paved routes into Central Library except W21 stairs from Main Building
    engine.block_walkway("W17")
    engine.block_walkway("W23")
    engine.block_walkway("W24")

    # Non-accessible route still works via W21 stairs
    normal_route = engine.dijkstra("LOC_MAIN", "LOC_LIB", accessible_only=False)
    assert normal_route is not None
    assert "W21" in normal_route["edge_ids"]

    # Accessible route must fail (None)
    accessible_route = engine.dijkstra("LOC_MAIN", "LOC_LIB", accessible_only=True)
    assert accessible_route is None

    # Reset
    engine.reset_walkways()

def test_accessibility_get_and_post_endpoints(client):
    """Verify /api/accessibility-route accepts both GET query params and POST JSON."""
    # POST
    res_post = client.post("/api/accessibility-route", json={"source": "LOC_MAIN", "destination": "LOC_LIB"})
    assert res_post.status_code == 200
    assert res_post.get_json()["success"] is True

    # GET
    res_get = client.get("/api/accessibility-route?source=LOC_MAIN&destination=LOC_LIB")
    assert res_get.status_code == 200
    assert res_get.get_json()["success"] is True

def test_clean_route_instructions_no_double_period(engine):
    """Verify route instructions sentences do not have awkward middle punctuation."""
    route = engine.dijkstra("LOC_MG", "LOC_MAIN")
    for step in route["instructions"]:
        assert ". for " not in step["text"]
