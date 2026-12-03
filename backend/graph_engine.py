import json
import heapq
import os
import math
from typing import Dict, List, Optional, Tuple, Any

class CampusGraphEngine:
    """
    Graph Theory Engine for Smart Campus Navigation System.
    Course: MM0705 Discrete Mathematics (Unit 6: Graph Theory).
    
    Supports:
    - Custom Dijkstra algorithm with min-heap priority queue
    - Dual routing metrics: 'distance' and 'time'
    - Yen's K-Shortest Paths for alternative route calculation
    - Dynamic walkway blocking and accessibility filtering
    - Graph metrics: vertex degrees, adjacency list/matrix, connected components
    - Discrete Mathematics modules (Logic, Counting, Pigeonhole, Recurrence, Modular)
    """

    def __init__(self, data_path: Optional[str] = None):
        if data_path is None:
            base_dir = os.path.dirname(os.path.abspath(__file__))
            data_path = os.path.join(base_dir, "data", "campus_graph.json")
        
        self.data_path = data_path
        self.locations: Dict[str, Dict[str, Any]] = {}
        self.raw_walkways: List[Dict[str, Any]] = []
        self.walkways_dict: Dict[str, Dict[str, Any]] = {}
        self.blocked_walkways: set = set()
        self.campus_metadata: Dict[str, Any] = {}
        
        self.load_dataset(self.data_path)

    def load_dataset(self, file_path: str) -> None:
        """Load and validate campus graph data from JSON file."""
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"Campus dataset file not found at: {file_path}")
        
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)
            
        self.campus_metadata = {
            "campus_name": data.get("campus_name", "Smart Campus"),
            "disclaimer": data.get("disclaimer", ""),
            "center": data.get("center", {"lat": 19.1325, "lng": 72.9135, "zoom": 16}),
            "coordinate_system": data.get("coordinate_system", {"view_box": "0 0 1000 700", "width": 1000, "height": 700}),
            "categories": data.get("categories", [])
        }
        
        self.locations = {loc["id"]: loc for loc in data.get("locations", [])}
        self.raw_walkways = data.get("walkways", [])
        self.walkways_dict = {}
        
        # Validate walkways and edge weights (must be non-negative for Dijkstra)
        for w in self.raw_walkways:
            wid = w["id"]
            src = w["source"]
            dst = w["destination"]
            dist = w.get("distance_meters", 0)
            etime = w.get("estimated_time_seconds", 0)
            
            if dist < 0 or etime < 0:
                raise ValueError(f"Invalid negative edge weight on walkway {wid}: dist={dist}, time={etime}. Dijkstra requires non-negative edge weights.")
            if src not in self.locations or dst not in self.locations:
                raise ValueError(f"Walkway {wid} references unknown location: {src} -> {dst}")
                
            self.walkways_dict[wid] = dict(w)
            if w.get("is_blocked", False):
                self.blocked_walkways.add(wid)

    def get_locations(self) -> List[Dict[str, Any]]:
        """Return all campus locations."""
        return list(self.locations.values())

    def get_walkways(self) -> List[Dict[str, Any]]:
        """Return all walkways with dynamic blocked status."""
        result = []
        for wid, w in self.walkways_dict.items():
            item = dict(w)
            item["is_blocked"] = wid in self.blocked_walkways
            result.append(item)
        return result

    def block_walkway(self, walkway_id: str) -> bool:
        """Temporarily block a walkway for construction, maintenance, or hazard."""
        if not isinstance(walkway_id, str):
            raise KeyError(f"Walkway '{walkway_id}' does not exist.")
        wid = walkway_id.strip().upper()
        if wid not in self.walkways_dict:
            raise KeyError(f"Walkway '{walkway_id}' does not exist.")
        self.blocked_walkways.add(wid)
        return True

    def unblock_walkway(self, walkway_id: str) -> bool:
        """Unblock a previously blocked walkway."""
        if not isinstance(walkway_id, str):
            raise KeyError(f"Walkway '{walkway_id}' does not exist.")
        wid = walkway_id.strip().upper()
        if wid not in self.walkways_dict:
            raise KeyError(f"Walkway '{walkway_id}' does not exist.")
        self.blocked_walkways.discard(wid)
        return True

    def reset_walkways(self) -> None:
        """Reset all walkways to default open state."""
        self.blocked_walkways.clear()

    def build_adjacency(self, accessible_only: bool = False, excluded_walkways: Optional[set] = None) -> Dict[str, List[Dict[str, Any]]]:
        """
        Build an undirected adjacency list from the active walkways.
        Campus walkways are bidirectional unless explicitly designated otherwise.
        """
        adj: Dict[str, List[Dict[str, Any]]] = {loc_id: [] for loc_id in self.locations}
        excluded = self.blocked_walkways.copy()
        if excluded_walkways:
            excluded.update(excluded_walkways)

        for wid, w in self.walkways_dict.items():
            if wid in excluded:
                continue
            if accessible_only and not w.get("is_accessible", True):
                continue
                
            u = w["source"]
            v = w["destination"]
            dist = w["distance_meters"]
            etime = w["estimated_time_seconds"]
            acc = w.get("is_accessible", True)
            desc = w.get("description", "")
            
            # Undirected walkway (both directions)
            adj[u].append({
                "neighbor": v,
                "walkway_id": wid,
                "distance": dist,
                "time": etime,
                "is_accessible": acc,
                "description": desc
            })
            adj[v].append({
                "neighbor": u,
                "walkway_id": wid,
                "distance": dist,
                "time": etime,
                "is_accessible": acc,
                "description": desc
            })
            
        return adj

    def dijkstra(self, source: str, destination: str, weight_metric: str = "distance", 
                 accessible_only: bool = False, excluded_walkways: Optional[set] = None) -> Optional[Dict[str, Any]]:
        """
        Custom Dijkstra Shortest Path Algorithm with Min-Heap Priority Queue.
        
        Mathematical Foundation:
        Given G = (V, E) with non-negative edge weights w: E -> R+0.
        Finds a path P from source s to destination t minimizing sum_{e in P} w(e).
        
        Time Complexity: O((|V| + |E|) log |V|) using binary min-heap.
        Space Complexity: O(|V| + |E|).
        """
        # 1. Validation Logic
        if not source or not destination or not isinstance(source, str) or not isinstance(destination, str):
            raise ValueError("Both 'source' and 'destination' must be provided as location ID strings.")
        source = source.strip().upper()
        destination = destination.strip().upper()
        if source not in self.locations:
            raise ValueError(f"Source location '{source}' not found in campus database.")
        if destination not in self.locations:
            raise ValueError(f"Destination location '{destination}' not found in campus database.")
        if source == destination:
            raise ValueError("Source and destination cannot be the same location.")
        if weight_metric not in ("distance", "time"):
            raise ValueError(f"Invalid weight_metric '{weight_metric}'. Must be 'distance' or 'time'.")

        adj = self.build_adjacency(accessible_only=accessible_only, excluded_walkways=excluded_walkways)
        
        # Priority Queue stores: (cost, current_node)
        pq: List[Tuple[float, str]] = []
        distances: Dict[str, float] = {node: float("inf") for node in self.locations}
        times: Dict[str, float] = {node: float("inf") for node in self.locations}
        actual_distance: Dict[str, float] = {node: 0.0 for node in self.locations}
        actual_time: Dict[str, float] = {node: 0.0 for node in self.locations}
        
        # Predecessor mapping: child -> (parent, walkway_id, edge_dist, edge_time, desc)
        predecessor: Dict[str, Optional[Tuple[str, str, float, float, str]]] = {node: None for node in self.locations}
        
        distances[source] = 0.0
        times[source] = 0.0
        actual_distance[source] = 0.0
        actual_time[source] = 0.0
        
        heapq.heappush(pq, (0.0, source))
        visited = set()

        while pq:
            current_cost, u = heapq.heappop(pq)

            if u in visited:
                continue
            visited.add(u)

            if u == destination:
                break

            for edge in adj[u]:
                v = edge["neighbor"]
                if v in visited:
                    continue

                edge_cost = edge["distance"] if weight_metric == "distance" else edge["time"]
                new_cost = current_cost + edge_cost

                key_cost = distances[v] if weight_metric == "distance" else times[v]
                if new_cost < key_cost:
                    if weight_metric == "distance":
                        distances[v] = new_cost
                        actual_distance[v] = actual_distance[u] + edge["distance"]
                        actual_time[v] = actual_time[u] + edge["time"]
                    else:
                        times[v] = new_cost
                        actual_distance[v] = actual_distance[u] + edge["distance"]
                        actual_time[v] = actual_time[u] + edge["time"]

                    predecessor[v] = (u, edge["walkway_id"], edge["distance"], edge["time"], edge["description"])
                    heapq.heappush(pq, (new_cost, v))

        # Destination unreachable check
        dest_cost = distances[destination] if weight_metric == "distance" else times[destination]
        if math.isinf(dest_cost) or predecessor[destination] is None:
            return None

        # Reconstruct path backwards from destination to source
        path_nodes: List[str] = []
        path_edges: List[Dict[str, Any]] = []
        curr = destination

        while curr != source:
            path_nodes.append(curr)
            prev_data = predecessor[curr]
            if prev_data is None:
                break
            p_node, w_id, w_dist, w_time, w_desc = prev_data
            path_edges.append({
                "walkway_id": w_id,
                "from": p_node,
                "to": curr,
                "distance_meters": w_dist,
                "estimated_time_seconds": w_time,
                "description": w_desc
            })
            curr = p_node

        path_nodes.append(source)
        path_nodes.reverse()
        path_edges.reverse()

        total_distance = sum(e["distance_meters"] for e in path_edges)
        total_time = sum(e["estimated_time_seconds"] for e in path_edges)

        # Generate step-by-step navigation instructions
        instructions = self._generate_route_instructions(path_nodes, path_edges)

        return {
            "source": source,
            "destination": destination,
            "weight_metric": weight_metric,
            "accessible_only": accessible_only,
            "total_distance_meters": round(total_distance, 1),
            "total_time_seconds": round(total_time, 1),
            "total_time_formatted": self._format_duration(total_time),
            "edge_count": len(path_edges),
            "node_count": len(path_nodes),
            "path_nodes": path_nodes,
            "path_locations": [self.locations[nid] for nid in path_nodes],
            "path_edges": path_edges,
            "edge_ids": [e["walkway_id"] for e in path_edges],
            "instructions": instructions,
            "mathematical_note": (
                f"Optimized using Dijkstra's algorithm for {weight_metric}. "
                f"Guarantees minimum {weight_metric} because all edge weights are non-negative."
            )
        }

    def get_alternative_route(self, source: str, destination: str, weight_metric: str = "distance",
                              accessible_only: bool = False) -> Dict[str, Any]:
        """
        Calculate an Alternative Route using Yen's K-Shortest Path principle.
        Compares primary optimal path with the best secondary path.
        """
        primary = self.dijkstra(source, destination, weight_metric=weight_metric, accessible_only=accessible_only)
        if not primary:
            return {
                "has_primary": False,
                "primary_route": None,
                "has_alternative": False,
                "alternative_route": None,
                "comparison": None,
                "reason": "Destination is completely unreachable under current graph state."
            }

        primary_edges = primary["edge_ids"]
        candidates: List[Dict[str, Any]] = []
        seen_paths = set()

        # For each edge in the primary route, remove it and run Dijkstra to find a candidate alternative
        for edge_to_exclude in primary_edges:
            alt = self.dijkstra(
                source, 
                destination, 
                weight_metric=weight_metric, 
                accessible_only=accessible_only, 
                excluded_walkways={edge_to_exclude}
            )
            if alt and alt["path_nodes"] != primary["path_nodes"]:
                path_key = tuple(alt["path_nodes"])
                if path_key not in seen_paths:
                    seen_paths.add(path_key)
                    candidates.append(alt)

        if not candidates:
            return {
                "has_primary": True,
                "primary_route": primary,
                "has_alternative": False,
                "alternative_route": None,
                "comparison": None,
                "reason": "No alternative loopless path exists between these locations. All viable pathways share critical bridge edges."
            }

        # Select the candidate with the smallest cost
        sort_key = "total_distance_meters" if weight_metric == "distance" else "total_time_seconds"
        candidates.sort(key=lambda r: r[sort_key])
        best_alt = candidates[0]

        # Calculate comparative metrics
        dist_diff = round(best_alt["total_distance_meters"] - primary["total_distance_meters"], 1)
        time_diff = round(best_alt["total_time_seconds"] - primary["total_time_seconds"], 1)
        dist_percent = round((dist_diff / max(primary["total_distance_meters"], 1)) * 100, 1)
        time_percent = round((time_diff / max(primary["total_time_seconds"], 1)) * 100, 1)

        shared_edges = list(set(primary["edge_ids"]).intersection(set(best_alt["edge_ids"])))
        unique_alt_edges = [eid for eid in best_alt["edge_ids"] if eid not in primary["edge_ids"]]

        dist_desc = f"{abs(dist_diff)}m longer" if dist_diff > 0 else (f"{abs(dist_diff)}m shorter" if dist_diff < 0 else "equal distance")
        time_desc = f"{abs(time_diff)}s longer" if time_diff > 0 else (f"{abs(time_diff)}s faster" if time_diff < 0 else "equal time")

        comparison = {
            "distance_difference_meters": dist_diff,
            "distance_difference_percent": dist_percent,
            "time_difference_seconds": time_diff,
            "time_difference_percent": time_percent,
            "shared_edge_count": len(shared_edges),
            "unique_alternative_edges": unique_alt_edges,
            "summary": (
                f"Alternative route is {dist_desc} ({dist_percent:+}% distance) and takes {time_desc}."
            )
        }

        return {
            "has_primary": True,
            "primary_route": primary,
            "has_alternative": True,
            "alternative_route": best_alt,
            "comparison": comparison,
            "reason": None
        }

    def _generate_route_instructions(self, nodes: List[str], edges: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Generate human-readable step-by-step navigation instructions from graph edges."""
        instructions = []
        start_loc = self.locations[nodes[0]]
        instructions.append({
            "step": 1,
            "type": "start",
            "location_id": start_loc["id"],
            "location_name": start_loc["name"],
            "text": f"Begin your route at {start_loc['name']} ({start_loc.get('short_name', '')}).",
            "distance_meters": 0,
            "time_seconds": 0
        })

        for i, edge in enumerate(edges):
            dest_loc = self.locations[edge["to"]]
            raw_desc = edge.get("description", "Paved walkway")
            desc = raw_desc.rstrip(".").strip()
            dist = edge["distance_meters"]
            duration = self._format_duration(edge["estimated_time_seconds"])
            
            is_last = (i == len(edges) - 1)
            step_type = "arrive" if is_last else "walk"
            step_text = (
                f"Walk along {desc} for {dist}m (~{duration}) to reach your destination, {dest_loc['name']}."
                if is_last else
                f"Follow {desc} for {dist}m (~{duration}) toward {dest_loc['name']}."
            )

            instructions.append({
                "step": i + 2,
                "type": step_type,
                "walkway_id": edge["walkway_id"],
                "location_id": dest_loc["id"],
                "location_name": dest_loc["name"],
                "text": step_text,
                "distance_meters": dist,
                "time_seconds": edge["estimated_time_seconds"]
            })

        return instructions

    def _format_duration(self, seconds: float) -> str:
        """Format seconds into human-readable minutes and seconds."""
        secs = int(round(seconds))
        if secs < 60:
            return f"{secs} sec"
        mins = secs // 60
        rem_secs = secs % 60
        if rem_secs == 0:
            return f"{mins} min"
        return f"{mins} min {rem_secs} s"

    def get_graph_analysis(self) -> Dict[str, Any]:
        """
        Comprehensive Graph Analysis for Unit 6 (Graph Theory).
        Computes vertices, edges, degrees, adjacency matrix, adjacency list,
        connected components, and verifies Handshaking Lemma.
        """
        active_adj = self.build_adjacency(accessible_only=False)
        node_ids = sorted(list(self.locations.keys()))
        n = len(node_ids)
        node_index = {nid: idx for idx, nid in enumerate(node_ids)}

        # Active edges (undirected)
        active_edge_count = len(self.walkways_dict) - len(self.blocked_walkways)
        degrees: Dict[str, int] = {}
        neighbors_map: Dict[str, List[Dict[str, Any]]] = {}

        for nid in node_ids:
            edges = active_adj[nid]
            degrees[nid] = len(edges)
            neighbors_map[nid] = [{
                "id": e["neighbor"],
                "name": self.locations[e["neighbor"]]["name"],
                "walkway_id": e["walkway_id"],
                "distance": e["distance"],
                "time": e["time"],
                "is_accessible": e["is_accessible"]
            } for e in edges]

        # Adjacency Matrix (n x n)
        matrix = [[0] * n for _ in range(n)]
        for wid, w in self.walkways_dict.items():
            if wid in self.blocked_walkways:
                continue
            u_idx = node_index[w["source"]]
            v_idx = node_index[w["destination"]]
            matrix[u_idx][v_idx] = w["distance_meters"]
            matrix[v_idx][u_idx] = w["distance_meters"]

        # Connected Components using BFS
        visited = set()
        components: List[List[str]] = []
        for nid in node_ids:
            if nid not in visited:
                comp: List[str] = []
                queue = [nid]
                visited.add(nid)
                while queue:
                    curr = queue.pop(0)
                    comp.append(curr)
                    for edge in active_adj[curr]:
                        nbr = edge["neighbor"]
                        if nbr not in visited:
                            visited.add(nbr)
                            queue.append(nbr)
                components.append(sorted(comp))

        # Handshaking Lemma: sum(deg(v)) = 2 * |E|
        sum_degrees = sum(degrees.values())
        handshaking_verified = (sum_degrees == 2 * active_edge_count)

        # Graph Density: 2 * |E| / (|V| * (|V| - 1))
        max_possible_edges = (n * (n - 1)) // 2 if n > 1 else 1
        density = round(active_edge_count / max_possible_edges, 4) if max_possible_edges > 0 else 0

        return {
            "vertex_count": n,
            "total_edge_count": len(self.walkways_dict),
            "active_edge_count": active_edge_count,
            "blocked_edge_count": len(self.blocked_walkways),
            "is_connected": len(components) == 1,
            "component_count": len(components),
            "components": [
                [{"id": cid, "name": self.locations[cid]["name"]} for cid in comp]
                for comp in components
            ],
            "average_degree": round(sum_degrees / n, 2) if n > 0 else 0,
            "graph_density": density,
            "handshaking_lemma": {
                "sum_of_degrees": sum_degrees,
                "two_times_edges": 2 * active_edge_count,
                "is_verified": handshaking_verified,
                "formula": "sum_{v in V} deg(v) = 2|E|"
            },
            "degrees": degrees,
            "neighbors": neighbors_map,
            "adjacency_list": {
                nid: [e["neighbor"] for e in active_adj[nid]]
                for nid in node_ids
            },
            "adjacency_matrix": {
                "node_ids": node_ids,
                "node_names": [self.locations[nid]["name"] for nid in node_ids],
                "matrix": matrix
            }
        }

    def count_simple_paths(self, source: str, destination: str, max_depth: int = 7, max_paths: int = 100) -> Dict[str, Any]:
        """
        Count and enumerate simple (cycle-free) paths between source and destination.
        Demonstrates Unit 2: Basic Counting & Combinatorics.
        
        Uses depth-limited DFS to prevent combinatorial explosion on larger graphs.
        """
        if not isinstance(source, str) or not isinstance(destination, str):
            raise ValueError("Source and destination must be valid location ID strings.")
        source = source.strip().upper()
        destination = destination.strip().upper()
        if source not in self.locations or destination not in self.locations:
            raise ValueError("Source or destination does not exist.")
        if source == destination:
            raise ValueError("Source and destination must be distinct.")

        adj = self.build_adjacency(accessible_only=False)
        paths_found: List[List[str]] = []
        total_paths_count = 0
        truncated = False

        def dfs(curr: str, target: str, visited: set, path: List[str]):
            nonlocal total_paths_count, truncated
            if total_paths_count >= max_paths:
                truncated = True
                return
            if len(path) > max_depth:
                return
            if curr == target:
                total_paths_count += 1
                paths_found.append(list(path))
                return

            for edge in adj[curr]:
                nxt = edge["neighbor"]
                if nxt not in visited:
                    visited.add(nxt)
                    path.append(nxt)
                    dfs(nxt, target, visited, path)
                    path.pop()
                    visited.remove(nxt)

        dfs(source, destination, {source}, [source])

        formatted_paths = []
        for p in paths_found:
            dist = 0
            time_val = 0
            for i in range(len(p) - 1):
                u, v = p[i], p[i+1]
                # Find edge metrics
                for edge in adj[u]:
                    if edge["neighbor"] == v:
                        dist += edge["distance"]
                        time_val += edge["time"]
                        break
            formatted_paths.append({
                "nodes": p,
                "names": [self.locations[nid]["name"] for nid in p],
                "hop_count": len(p) - 1,
                "total_distance": dist,
                "total_time": time_val
            })

        return {
            "source": source,
            "destination": destination,
            "source_name": self.locations[source]["name"],
            "destination_name": self.locations[destination]["name"],
            "max_depth_checked": max_depth,
            "total_paths_found": total_paths_count,
            "is_truncated": truncated,
            "paths": formatted_paths,
            "combinatorial_explanation": (
                "In a general graph G = (V, E), the number of simple paths between two vertices "
                "can grow up to O((|V|-2)!) in a complete graph K_n. For sparse campus graphs, "
                "the search tree branch factor is bounded by the maximum degree Delta(G), "
                "yet depth bounding is necessary to prevent combinatorial explosion."
            )
        }

    def get_discrete_math_demos(self) -> Dict[str, Any]:
        """
        Pre-packaged interactive educational modules for MM0705 Discrete Mathematics Units 1 to 5.
        """
        return {
            "unit1_logic_and_proofs": {
                "title": "Unit 1: Logic and Proofs in Routing Systems",
                "predicate_logic": {
                    "formula": "ValidRoute(s, t) <=> Exists(s in V) and Exists(t in V) and (s != t) and Connected(s, t)",
                    "explanation": "Before executing Dijkstra's algorithm, the system evaluates the conjunction of four predicates. If any predicate fails, route computation aborts with a precise logical negation."
                },
                "dijkstra_correctness_proof": {
                    "theorem": "Dijkstra's Algorithm finds the shortest path from s to all reachable v in G = (V, E, w) where w(e) >= 0.",
                    "invariant": "For every vertex u added to the settled set S, dist[u] = delta(s, u) (the true shortest distance).",
                    "proof_by_contradiction": (
                        "Suppose v is the first vertex added to S for which dist[v] > delta(s, v). "
                        "Let P be a true shortest path from s to v. Since s in S and v not in S, there must be an edge (x, y) on P "
                        "such that x in S and y not in S. Because edge weights are non-negative, delta(s, y) <= delta(s, v) < dist[v]. "
                        "When x was settled, dist[y] was relaxed to delta(s, y). But our priority queue chose v before y, "
                        "implying dist[v] <= dist[y], a direct contradiction. Hence dist[v] = delta(s, v)."
                    ),
                    "why_negative_weights_fail": (
                        "If negative edge weights were permitted, a future edge could decrease the total distance of a path "
                        "after a vertex is marked settled, violating the greedy subproblem optimality property."
                    )
                }
            },
            "unit2_basic_counting": {
                "title": "Unit 2: Basic Counting & Combinatorial Path Growth",
                "concepts": [
                    {
                        "name": "Rule of Product & Simple Paths",
                        "description": "If a traveler has d_1 choices at vertex 1, d_2 choices at vertex 2, the number of traversal paths multiplies along independent branch choices."
                    },
                    {
                        "name": "Combinatorial Explosion in Complete Graphs K_n",
                        "formula": "Number of simple paths between two vertices in K_n = sum_{k=0}^{n-2} P(n-2, k) = sum_{k=0}^{n-2} (n-2)! / (n-2-k)!",
                        "example": "For n=10 vertices, K_10 has 109,601 simple paths between any two vertices! For our campus graph, cycle-free constraints keep path counts manageable."
                    }
                ]
            },
            "unit3_pigeonhole_principle": {
                "title": "Unit 3: Advanced Counting - The Pigeonhole Principle",
                "statement": "If k + 1 or more objects are placed into k boxes, then at least one box must contain two or more objects.",
                "generalized_form": "If N objects are placed into k boxes, then at least one box must contain at least ceil(N / k) objects.",
                "campus_application": {
                    "scenario": "Study Room Allocation at Central Library",
                    "example_inputs": {"study_groups": 14, "available_rooms": 4},
                    "result_formula": "ceil(14 / 4) = 4 groups in at least one room",
                    "explanation": "If 14 student project teams book study spaces simultaneously across 4 quiet rooms in the Central Library, by the Generalized Pigeonhole Principle, at least one room must host at least ceil(14/4) = 4 teams."
                }
            },
            "unit4_recurrence_relations": {
                "title": "Unit 4: Recurrence Relations & Algorithm Analysis",
                "fibonacci_demo": {
                    "recurrence": "F(n) = F(n-1) + F(n-2) for n >= 2, with F(0) = 0, F(1) = 1",
                    "values": [0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89],
                    "closed_form_binet": "F(n) = (phi^n - psi^n) / sqrt(5), where phi = (1 + sqrt(5))/2",
                    "distinction_note": (
                        "Important distinction: Dijkstra's algorithm uses a greedy priority queue approach O((V+E) log V). "
                        "Fibonacci recurrence illustrates divide-and-conquer recurrences T(n) = T(n-1) + T(n-2) which have exponential "
                        "naive recursion tree O(2^n), motivating dynamic programming or greedy algorithms."
                    )
                }
            },
            "unit5_modular_arithmetic": {
                "title": "Unit 5: Modular Arithmetic & Campus Cyclic Scheduling",
                "definition": "a === b (mod m) if and only if m divides (a - b).",
                "campus_application": {
                    "scenario": "Campus Security & Inspection Patrol Schedule",
                    "cycle_period_hours": 8,
                    "explanation": "Patrol shifts rotate across 3 zones (North Academic, South Housing, East Labs). A patrol checkpoint visited at hour t is in zone Z = t mod 3. If an inspection repeats every 24 hours, 24 mod 8 = 0 confirms synchronized shift handovers."
                }
            }
        }
