# IIT Bombay Smart Campus Navigation System Using Graph Theory
> **Course Project:** MM0705: Discrete Mathematics  
> **Primary Academic Focus:** Unit 6: Graph Theory & Combinatorial Algorithms  
> **Campus Dataset:** Indian Institute of Technology Bombay (IITB), Powai, Mumbai (`19.1322° N, 72.9125° E`)  
> **Technology Stack:** Python 3 (Flask), React 18 (Vite, Tailwind CSS, Leaflet + OpenStreetMap, Lucide Icons), Pytest  

---

## 🏛️ 1. Project Overview

The **Smart Campus Navigation System** is a full-stack web application engineered to model, analyze, and navigate a college campus layout using the mathematical principles of **Graph Theory** (MM0705: Discrete Mathematics). 

The system treats campus buildings, laboratories, gates, and student hostels as **graph vertices** $V$, and walkways, avenues, and corridors as weighted **graph edges** $E$. Users can interactively find optimal routes between facilities, simulate real-time walkway closures (e.g., campus construction or maintenance), discover loopless alternative paths via **Yen’s K-Shortest Paths**, filter for step-free wheelchair accessibility, and inspect the underlying discrete mathematical properties of the campus graph (degrees, adjacency lists, adjacency matrices, connected components, and the Handshaking Lemma).

---

## 📐 2. Discrete Mathematics Integration (MM0705 Syllabus Mapping)

The application explicitly demonstrates and implements concepts across all units of the Discrete Mathematics curriculum:

| Syllabus Unit | Mathematical Concept | Application in Campus Navigation System |
|---|---|---|
| **Unit 1: Logic & Proofs** | Predicates, Propositional Logic, Loop Invariants & Proof by Contradiction | Route validation predicate $ValidRoute(s, t) \iff (s \in V) \land (t \in V) \land (s \neq t) \land Reachable(s, t)$; formal proof of Dijkstra's greedy choice property requiring non-negative weights $w(e) \ge 0$. |
| **Unit 2: Basic Counting** | Rule of Product, Permutations, Simple Paths | Simple cycle-free path enumeration tool in the Graph Analytics dashboard; explanation of why simple paths in complete graphs $K_n$ escalate as $O((n-2)!)$ while planar campus graphs branch bounded by $\Delta(G)$. |
| **Unit 3: Advanced Combinatorial Techniques** | The Generalized Pigeonhole Principle | Interactive simulation allocating $N$ student study groups across $k$ quiet rooms in the Central Library ($\lceil N / k \rceil$ groups guaranteed in at least one room). |
| **Unit 4: Recurrence Relations** | Linear Homogeneous Recurrences & Algorithm Analysis | Interactive Fibonacci recurrence calculator $F(n) = F(n-1) + F(n-2)$, recursion tree visualization, and distinction with Dijkstra’s greedy priority queue $O((V+E)\log V)$ runtime. |
| **Unit 5: Modular Arithmetic** | Congruence modulo $m$ ($a \equiv b \pmod m$), Cyclic Shifts | Campus security patrol shift rotation simulator $c(t) \equiv (c_0 + t) \pmod m$ and circular buffer handover validation. |
| **Unit 6: Graph Theory (Core)** | Vertices, Edges, Degrees, Paths, Cycles, Trees, Adjacency Representations, Handshaking Lemma | Custom Dijkstra shortest path algorithm (min-heap), Yen's K-Shortest Paths, dynamic edge exclusion, adjacency list and matrix viewers, and verification of $\sum_{v \in V} \deg(v) = 2|E|$. |

---

## 🏗️ 3. System Architecture & Flowchart

### High-Level Architecture
```
┌────────────────────────────────────────────────────────────────────────┐
│                   React 18 SPA Frontend (Vite + Tailwind)              │
│  ┌─────────────────────────┐  ┌─────────────────────────────────────┐  │
│  │   Interactive SVG Map   │  │        Route Planning Panel         │  │
│  │ (Pan, Zoom, Node Pins,  │  │ (Search, Category Filters, Mode     │  │
│  │ Dynamic Edge Glow/Dash) │  │  Selector, Accessibility Toggle)    │  │
│  └────────────┬────────────┘  └──────────────────┬──────────────────┘  │
│               │                                  │                     │
│  ┌────────────┴────────────┐  ┌──────────────────┴──────────────────┐  │
│  │  Turn-by-Turn Directions│  │  Graph Analytics & Discrete Math Lab│  │
│  │   & Alternative Cards   │  │  (Adjacency Matrix, Deg, Lemma Proof│  │
│  └─────────────────────────┘  └─────────────────────────────────────┘  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP JSON Requests (REST API)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                      Flask Backend Server (Python 3)                   │
│   • Request Validation & Propositional Predicate Evaluation            │
│   • Dynamic Walkway Obstruction State (/api/walkways/block, unblock)   │
│   • REST Endpoints (/api/route, /api/alternative-routes, /api/graph)   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   CampusGraphEngine (Graph Theory Core)                │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ Dijkstra Algorithm with Min-Heap Priority Queue                  │  │
│  │   - Metric 1: Shortest Distance (meters)                         │  │
│  │   - Metric 2: Estimated Travel Time (seconds / walking pace)     │  │
│  │   - Invariant: Non-negative edge weights w(e) >= 0               │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ Yen's K-Shortest Paths Algorithm (Loopless Alternative Routes)   │  │
│  │ Handshaking Lemma Engine (sum(deg(v)) = 2|E|)                    │  │
│  │ DFS Simple Paths Enumerator (Unit 2 Combinatorics)               │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│              Data Storage: backend/data/campus_graph.json              │
│   16 Vertices (Categories, X/Y Coordinates, Elevator/Ramp Flags)       │
│   31 Bidirectional Edges (Distances, Times, Accessible Flags, Desc)    │
└────────────────────────────────────────────────────────────────────────┘
```

### Route Calculation & Obstruction Flowchart
```
                [User Selects Origin (s) & Destination (t)]
                                    │
                                    ▼
                   [Validate Inputs: s != t and s, t in V]
                                    │
                       (Is Condition Satisfied?)
                         /                     \
                      No                        Yes
                      /                           \
         [Return 400 Bad Request]      [Load Active Adjacency List]
                                                   │
                                      [Filter Blocked Walkways &
                                       Exclude Inaccessible Steps]
                                                   │
                                      [Run Dijkstra with Min-Heap]
                                                   │
                                       (Is Target Reachable?)
                                         /                \
                                       No                  Yes
                                       /                     \
                 [Return 404 Unreachable]      [Trace Predecessors & Edge Sums]
                                                             │
                                               [Execute Yen's Algorithm for Alt Path]
                                                             │
                                               [Generate Turn-by-Turn Instructions]
                                                             │
                                               [Highlight Map & Display Metrics]
```

---

## 🧮 4. Graph Theory Foundations & Algorithms

### A. Graph Representation
- The campus is represented as an undirected weighted multigraph $G = (V, E, w)$ with $|V| = 16$ vertices and $|E| = 31$ walkways.
- **Adjacency List:** An array/dictionary mapping each vertex $u$ to incident neighbors:
  $$\text{adj}[u] = \{ (v, \text{walkway\_id}, \text{dist}, \text{time}, \text{accessible}) \}$$
- **Adjacency Matrix:** A symmetric $16 \times 16$ matrix $A$ where $A[i, j] = w(v_i, v_j)$ if an edge exists, and $0$ otherwise.

### B. Dijkstra's Shortest Path Algorithm
- **Priority Queue:** Implemented using Python's `heapq` binary min-heap.
- **Time Complexity:** $O((|V| + |E|) \log |V|)$ operations.
- **Optimality Proof:** Guaranteed by the greedy choice property. Because all edge weights $w(e) \ge 0$, subpaths of shortest paths are shortest paths, and a settled vertex's distance can never decrease upon future expansions.

### C. Dual Routing Modes
1. **Shortest Distance:** Minimizes physical walking meters:
   $$\min \sum_{e \in P} \text{distance\_meters}(e)$$
2. **Estimated Walking Time:** Minimizes transit seconds based on walkway terrain:
   $$\min \sum_{e \in P} \text{estimated\_time\_seconds}(e)$$
   *Demonstration Case (IIT Bombay):* Walkway `W21` (Main Building to Central Library) consists of steep outdoor stone stairs (225m, 312s). The paved route via Mechanical Engineering (`W23` + `W22`) is longer (540m from LHC) but faster (400s). When routing from **Lecture Hall Complex (`LOC_LHC`)** to **Central Library (`LOC_LIB`)**:
   - **Distance Mode:** Selects route via Main Building stairs (`LOC_LHC → LOC_MAIN → LOC_LIB`: 470m, 493s).
   - **Time Mode:** Selects paved Academic Road route via Mechanical Dept (`LOC_LHC → LOC_MECH → LOC_LIB`: 540m, 400s).

### D. Yen's K-Shortest Paths Algorithm
- Computes loopless alternative routes. Given the primary shortest path $P_1$, the algorithm iteratively excludes each edge $e \in P_1$, recalculates the shortest path in the sub-graph, and selects the lowest-cost distinct path $P_2$.

### E. Handshaking Lemma Verification
- **Theorem:** In any undirected graph $G = (V, E)$:
  $$\sum_{v \in V} \deg(v) = 2|E|$$
- In the active campus graph, the system calculates degrees across all 16 vertices ($\sum \deg(v) = 62$) and confirms equality with $2 \times 31 = 62$.

---

## 👥 5. Four-to-Five-Member Team Workload Breakdown

For academic submission and viva presentations, project responsibilities are distributed among 5 student team members:

| Team Member | Academic Project Role | Key Contributions |
|---|---|---|
| **Student 1** | Graph Modeling & Discrete Mathematics Analysis | Formalized graph representation $G = (V, E)$, non-negative metric spaces, Handshaking Lemma verification, Unit 1 logic invariant proofs, and Unit 2 simple path counting analysis. |
| **Student 2** | Routing Algorithms & Optimization Engineer | Implemented custom Dijkstra algorithm with min-heap priority queue ($O((V+E)\log V)$), Yen’s K-shortest paths algorithm, dual distance vs. time optimization, and dynamic edge exclusion. |
| **Student 3** | Backend REST APIs & Dataset Architecture | Designed Flask REST API endpoints with JSON validation, built the 16-node / 31-edge realistic campus dataset, created walkway state mutation handlers, and configured CORS. |
| **Student 4** | Frontend UI/UX & Interactive Map Visualization | Engineered the responsive SVG campus canvas with pan/zoom, visual edge indicators (normal, highlighted, blocked, stairs), searchable dropdowns, and turn-by-turn navigation panels. |
| **Student 5** | Software Testing, QA & Documentation Lead | Authored the 25-case Pytest automated test suite, verified edge sum equality, developed the live HTTP verification script, wrote the system documentation and viva voce guide. |

---

## 🚀 6. Installation & Execution Instructions

### Prerequisites
- Python 3.10+ (tested on Python 3.14)
- Node.js 18+ and npm

### Step-by-Step Launch

#### 1. Backend Server Setup (Port 5001)
```bash
# Install required Python packages
pip install -r backend/requirements.txt

# Start the Flask backend server
python backend/app.py
```
*Backend runs at:* `http://127.0.0.1:5001`  
*Health Check:* `http://127.0.0.1:5001/api/health`

#### 2. Frontend Client Setup (Port 3000)
Open a new terminal window:
```bash
cd client

# Install frontend packages
npm install

# Start Vite development server
npm run dev
```
*Access Application in Browser:* **`http://localhost:3000`**

---

## 🧪 7. Automated Testing & Verification

The project includes an automated test suite verifying graph algorithms, API endpoints, and live routing behavior:

### Running the Test Suite
```bash
python -m pytest backend/tests/ -v
```

With the backend running on port `5001`, you can also run the live HTTP verification script:
```bash
python backend/tests/verify_live_system.py
```

### Verified Test Cases (33 Tests Passing):
1. `test_direct_route_between_connected_locations`: Direct 1-hop path validation.
2. `test_multi_hop_route`: Multi-hop path traversing campus.
3. `test_selection_lowest_distance_vs_lowest_time`: Independent selection of lowest distance vs lowest time.
4. `test_source_equal_to_destination`: Rejection of identical start and destination.
5. `test_invalid_source_or_destination`: Validation of non-existent vertices.
6. `test_disconnected_destinations`: Unreachable reporting on disconnected components.
7. `test_walkway_blocking_and_recalculation`: Dynamic closure and alternative rerouting.
8. `test_accessibility_restrictions`: Automatic avoidance of stairs walkways.
9. `test_alternative_route_generation`: Yen's K-Shortest Paths returning distinct secondary path.
10. `test_graph_statistics_and_adjacency_representation`: Verification of Handshaking Lemma and symmetric matrix.
11. `test_invalid_negative_edge_weights`: Validation error preventing negative weights.
12. `test_step_by_step_instructions_generated`: Dynamic generation of turn-by-turn text with clean punctuation.
13. `test_case_insensitive_ids`: Case-insensitive normalization for node and walkway IDs.
14. `test_exact_edge_sum_equality_primary_and_alternative`: Exact mathematical equality between displayed totals and edge attribute sums.
15. `test_complete_disconnection_cut_set`: Blocking all edges of a cut-set triggers unreachable 404 response.
16. `test_accessibility_partitioning`: Tests scenario where path exists only with stairs, verifying accessibility restriction enforcement.
17. `test_accessibility_get_and_post_endpoints`: Dual GET and POST support on accessibility endpoints.
18. `test_health_endpoint` through `test_discrete_math_demos_endpoint`: Comprehensive API endpoints verification.

---

## 📡 8. REST API Documentation

| Method | Endpoint | Description | Request Body Example |
|---|---|---|---|
| `GET` | `/api/health` | Service health status and course info | None |
| `GET` | `/api/locations` | List campus facilities (supports `?category=...`) | None |
| `GET` | `/api/graph` | Complete graph (vertices, walkways, blocked state) | None |
| `POST` | `/api/route` | Calculate optimal route via Dijkstra | `{"source": "LOC_MG", "destination": "LOC_LIB", "weight_metric": "distance"}` |
| `POST` | `/api/alternative-routes` | Primary and alternative routes via Yen's algorithm | `{"source": "LOC_MG", "destination": "LOC_LIB", "weight_metric": "distance"}` |
| `POST` | `/api/accessibility-route` | Step-free wheelchair accessible routing | `{"source": "LOC_SCI", "destination": "LOC_CAN"}` |
| `POST` | `/api/walkways/block` | Temporarily close a walkway | `{"walkway_id": "W01"}` |
| `POST` | `/api/walkways/unblock` | Re-open a walkway | `{"walkway_id": "W01"}` |
| `POST` | `/api/walkways/reset` | Re-open all campus walkways | `{}` |
| `GET` | `/api/graph/analysis` | Topological metrics, matrix, list, Handshaking Lemma | None |
| `POST` | `/api/graph/paths` | Simple paths enumeration (Unit 2 Combinatorics) | `{"source": "LOC_MG", "destination": "LOC_ADM", "max_depth": 5}` |
| `GET` | `/api/discrete-math/demos` | Educational modules for Units 1 through 5 | None |

---

## 🎓 9. Viva Voce Questions and Model Answers

**Q1: Why does Dijkstra's algorithm require non-negative edge weights?**  
*Answer:* Dijkstra relies on the greedy choice property. Once a vertex $u$ is settled, its tentative distance is declared optimal ($dist[u] = \delta(s, u)$). If negative weights were permitted, a subsequent edge could reduce the path distance to an already-settled vertex, violating the loop invariant.

**Q2: What is the time complexity of your Dijkstra implementation?**  
*Answer:* Using a binary min-heap (`heapq`) with an adjacency list, the complexity is $O((|V| + |E|) \log |V|)$. Vertex extractions take $O(|V| \log |V|)$, and edge relaxation updates take $O(|E| \log |V|)$.

**Q3: How does Yen's algorithm find an alternative route?**  
*Answer:* It takes the primary shortest path $P_1$, iterates through each edge on $P_1$, temporarily excludes that edge, and runs Dijkstra on the modified graph. The valid path with the lowest cost distinct from $P_1$ is selected.

**Q4: How does the system handle an unreachable destination?**  
*Answer:* If all connecting walkways are blocked or non-accessible, the target vertex remains at infinite cost in Dijkstra's priority queue. The backend detects this and returns an HTTP 404 response with `is_unreachable: true`, prompting the frontend to render an informative topology alert.

**Q5: What is the Handshaking Lemma?**  
*Answer:* In any undirected graph, $\sum_{v \in V} \deg(v) = 2|E|$. Each walkway connects two vertices, adding 1 to each vertex's degree. Our system computes $\sum \deg(v) = 62 = 2 \times 31$ to formally verify this theorem.

---

## 🔮 10. Known Limitations and Future Scope

### Limitations
1. Uses a schematic coordinate canvas layout rather than live satellite GIS tiles.
2. Walking times are modeled using standard walking velocities (1.25 m/s flat, 0.8 m/s stairs) rather than live crowd density sensor feeds.
3. Multi-floor vertical transitions (indoor stairs and elevators) are simplified into node-level attributes rather than full 3D multi-level graphs.

### Future Scope
1. **OpenStreetMap / Leaflet Integration:** Overlay the graph on real-world satellite coordinates.
2. **IoT Sensor Feeds:** Integrate campus Wi-Fi or gate sensors to dynamically adjust edge travel times based on real-time pedestrian congestion.
3. **Turn-by-Turn Mobile Geolocation:** Utilize HTML5 Geolocation API with compass orientation for outdoor walking guidance.
