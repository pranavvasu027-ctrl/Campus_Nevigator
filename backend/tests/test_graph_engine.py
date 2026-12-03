import pytest
import os
import tempfile
import json
from backend.graph_engine import CampusGraphEngine

@pytest.fixture
def engine():
    """Fixture returning a fresh instance of the campus graph engine."""
    return CampusGraphEngine()

@pytest.fixture
def small_custom_graph(tmp_path):
    """
    Known small graph with manually verifiable expected answers:
    Nodes: A, B, C, D
    Edges:
      A -> B: dist=10, time=50 (slow path)
      A -> C: dist=20, time=15 (fast path)
      B -> D: dist=10, time=50
      C -> D: dist=20, time=15
    Route A -> D via B: dist=20, time=100
    Route A -> D via C: dist=40, time=30
    Therefore:
      Lowest distance: A -> B -> D (dist=20, time=100)
      Lowest time: A -> C -> D (dist=40, time=30)
    """
    data = {
        "campus_name": "Small Test Campus",
        "locations": [
            {"id": "A", "name": "Node A", "category": "academic", "x": 0, "y": 0},
            {"id": "B", "name": "Node B", "category": "academic", "x": 10, "y": 0},
            {"id": "C", "name": "Node C", "category": "academic", "x": 0, "y": 20},
            {"id": "D", "name": "Node D", "category": "academic", "x": 20, "y": 20},
            {"id": "E_ISOLATED", "name": "Isolated Node", "category": "academic", "x": 100, "y": 100}
        ],
        "walkways": [
            {"id": "E1", "source": "A", "destination": "B", "distance_meters": 10, "estimated_time_seconds": 50, "is_accessible": True, "is_blocked": False},
            {"id": "E2", "source": "A", "destination": "C", "distance_meters": 20, "estimated_time_seconds": 15, "is_accessible": False, "is_blocked": False}, # Stairs!
            {"id": "E3", "source": "B", "destination": "D", "distance_meters": 10, "estimated_time_seconds": 50, "is_accessible": True, "is_blocked": False},
            {"id": "E4", "source": "C", "destination": "D", "distance_meters": 20, "estimated_time_seconds": 15, "is_accessible": True, "is_blocked": False}
        ]
    }
    file_path = tmp_path / "small_graph.json"
    with open(file_path, "w") as f:
        json.dump(data, f)
    return CampusGraphEngine(str(file_path))

def test_direct_route_between_connected_locations(engine):
    """Test direct path between IIT Bombay Main Gate and Hostel 10."""
    result = engine.dijkstra("LOC_MG", "LOC_H10", weight_metric="distance")
    assert result is not None
    assert result["path_nodes"] == ["LOC_MG", "LOC_H10"]
    assert result["edge_count"] == 1
    assert result["total_distance_meters"] == 345
    assert result["total_time_seconds"] == 256
    # Verify displayed distance and time equal edge sums
    assert result["total_distance_meters"] == sum(e["distance_meters"] for e in result["path_edges"])
    assert result["total_time_seconds"] == sum(e["estimated_time_seconds"] for e in result["path_edges"])

def test_multi_hop_route(engine):
    """Test multi-hop route across IITB campus from Main Gate to Hostel 12."""
    result = engine.dijkstra("LOC_MG", "LOC_H12", weight_metric="distance")
    assert result is not None
    assert result["path_nodes"][0] == "LOC_MG"
    assert result["path_nodes"][-1] == "LOC_H12"
    assert result["edge_count"] >= 3
    # Verify sum equality
    assert result["total_distance_meters"] == sum(e["distance_meters"] for e in result["path_edges"])
    assert result["total_time_seconds"] == sum(e["estimated_time_seconds"] for e in result["path_edges"])

def test_selection_lowest_distance_vs_lowest_time(small_custom_graph):
    """
    On small_custom_graph:
    - Path A -> B -> D has distance 20 and time 100
    - Path A -> C -> D has distance 40 and time 30
    Verifies that distance mode selects A-B-D and time mode selects A-C-D.
    """
    dist_route = small_custom_graph.dijkstra("A", "D", weight_metric="distance")
    assert dist_route is not None
    assert dist_route["path_nodes"] == ["A", "B", "D"]
    assert dist_route["total_distance_meters"] == 20
    assert dist_route["total_time_seconds"] == 100

    time_route = small_custom_graph.dijkstra("A", "D", weight_metric="time")
    assert time_route is not None
    assert time_route["path_nodes"] == ["A", "C", "D"]
    assert time_route["total_distance_meters"] == 40
    assert time_route["total_time_seconds"] == 30

def test_source_equal_to_destination(engine):
    """Source equal to destination should raise ValueError."""
    with pytest.raises(ValueError, match="cannot be the same"):
        engine.dijkstra("LOC_MG", "LOC_MG")

def test_invalid_source_or_destination(engine):
    """Invalid node IDs should raise ValueError."""
    with pytest.raises(ValueError, match="Source location"):
        engine.dijkstra("INVALID_SRC", "LOC_MG")
    with pytest.raises(ValueError, match="Destination location"):
        engine.dijkstra("LOC_MG", "INVALID_DST")

def test_disconnected_destinations(small_custom_graph):
    """Destination on an isolated component must return None."""
    result = small_custom_graph.dijkstra("A", "E_ISOLATED")
    assert result is None

def test_walkway_blocking_and_recalculation(engine):
    """
    Block direct walkway between LOC_MG and LOC_H10 (W01).
    Verify that route recalculates via LOC_LHC and LOC_KRE.
    """
    initial_route = engine.dijkstra("LOC_MG", "LOC_H10")
    assert initial_route["edge_ids"] == ["W01"]

    engine.block_walkway("W01")
    recalculated = engine.dijkstra("LOC_MG", "LOC_H10")
    assert recalculated is not None
    assert "W01" not in recalculated["edge_ids"]
    assert recalculated["path_nodes"] == ["LOC_MG", "LOC_LHC", "LOC_KRE", "LOC_H10"]
    assert recalculated["total_distance_meters"] == sum(e["distance_meters"] for e in recalculated["path_edges"])

    # Unblock and verify restoration
    engine.unblock_walkway("W01")
    restored = engine.dijkstra("LOC_MG", "LOC_H10")
    assert restored["edge_ids"] == ["W01"]

def test_accessibility_restrictions(small_custom_graph):
    """
    In small_custom_graph, E2 (A -> C) is marked not accessible (stairs).
    When accessible_only=True, path A -> C -> D is prohibited, so A -> B -> D must be chosen
    even when weight_metric="time".
    """
    result = small_custom_graph.dijkstra("A", "D", weight_metric="time", accessible_only=True)
    assert result is not None
    assert result["path_nodes"] == ["A", "B", "D"]
    for e in result["path_edges"]:
        # All edges must be accessible
        edge_obj = small_custom_graph.walkways_dict[e["walkway_id"]]
        assert edge_obj["is_accessible"] is True

def test_alternative_route_generation(engine):
    """Test Yen's K-shortest paths returns primary and distinct alternative route."""
    alt_res = engine.get_alternative_route("LOC_MG", "LOC_LIB", weight_metric="distance")
    assert alt_res["has_primary"] is True
    assert alt_res["has_alternative"] is True
    assert alt_res["primary_route"]["path_nodes"] != alt_res["alternative_route"]["path_nodes"]
    assert "comparison" in alt_res
    assert alt_res["comparison"]["distance_difference_meters"] >= 0

def test_graph_statistics_and_adjacency_representation(engine):
    """Verify graph statistics, handshaking lemma, and adjacency representations."""
    analysis = engine.get_graph_analysis()
    assert analysis["vertex_count"] == 16
    assert analysis["total_edge_count"] >= 30
    assert analysis["is_connected"] is True
    assert analysis["component_count"] == 1
    # Verify Handshaking Lemma: sum(deg(v)) = 2 * |E|
    assert analysis["handshaking_lemma"]["is_verified"] is True
    assert analysis["handshaking_lemma"]["sum_of_degrees"] == 2 * analysis["active_edge_count"]
    # Verify Adjacency Matrix
    matrix = analysis["adjacency_matrix"]["matrix"]
    assert len(matrix) == 16
    assert len(matrix[0]) == 16
    # Symmetric for undirected graph
    for i in range(16):
        for j in range(16):
            assert matrix[i][j] == matrix[j][i]

def test_invalid_negative_edge_weights(tmp_path):
    """Invalid negative weights must be rejected during load to safeguard Dijkstra invariant."""
    bad_data = {
        "locations": [
            {"id": "N1", "name": "Node 1"},
            {"id": "N2", "name": "Node 2"}
        ],
        "walkways": [
            {"id": "W_BAD", "source": "N1", "destination": "N2", "distance_meters": -50, "estimated_time_seconds": 10}
        ]
    }
    file_path = tmp_path / "bad_graph.json"
    with open(file_path, "w") as f:
        json.dump(bad_data, f)
    
    with pytest.raises(ValueError, match="negative edge weight"):
        CampusGraphEngine(str(file_path))

def test_step_by_step_instructions_generated(engine):
    """Verify instructions are dynamically generated from graph data and not hardcoded."""
    route = engine.dijkstra("LOC_MG", "LOC_KRE")
    assert "instructions" in route
    instructions = route["instructions"]
    assert len(instructions) == route["edge_count"] + 1
    assert instructions[0]["type"] == "start"
    assert instructions[-1]["type"] == "arrive"
    assert "KReSIT" in instructions[-1]["location_name"]
