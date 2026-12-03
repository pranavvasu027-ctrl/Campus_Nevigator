from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import sys

# Ensure backend directory is in path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from graph_engine import CampusGraphEngine

def create_app(data_path=None):
    app = Flask(__name__)
    # Enable CORS so React/Vite frontend (local or Netlify) can connect cleanly
    raw_origins = os.environ.get("ALLOWED_ORIGINS", "*").strip()
    cors_origins = [o.strip() for o in raw_origins.split(",") if o.strip()] if raw_origins != "*" else "*"
    CORS(app, resources={r"/api/*": {"origins": cors_origins}})

    engine = CampusGraphEngine(data_path=data_path)

    @app.route("/api/health", methods=["GET"])
    def health_check():
        return jsonify({
            "status": "healthy",
            "service": "Smart Campus Navigation API",
            "course": "MM0705: Discrete Mathematics",
            "unit": "Unit 6: Graph Theory"
        }), 200

    @app.route("/api/locations", methods=["GET"])
    def get_locations():
        """Retrieve campus locations and metadata."""
        category_filter = request.args.get("category")
        all_locs = engine.get_locations()
        if category_filter:
            all_locs = [loc for loc in all_locs if loc.get("category") == category_filter]
            
        return jsonify({
            "success": True,
            "campus_name": engine.campus_metadata.get("campus_name"),
            "disclaimer": engine.campus_metadata.get("disclaimer"),
            "categories": engine.campus_metadata.get("categories"),
            "count": len(all_locs),
            "locations": all_locs
        }), 200

    @app.route("/api/graph", methods=["GET"])
    def get_graph():
        """Retrieve full campus graph: nodes, walkways, and coordinate system."""
        return jsonify({
            "success": True,
            "campus_name": engine.campus_metadata.get("campus_name"),
            "center": engine.campus_metadata.get("center"),
            "coordinate_system": engine.campus_metadata.get("coordinate_system"),
            "categories": engine.campus_metadata.get("categories"),
            "locations": engine.get_locations(),
            "walkways": engine.get_walkways(),
            "blocked_walkways": list(engine.blocked_walkways)
        }), 200

    @app.route("/api/route", methods=["POST"])
    def calculate_route():
        """
        Calculate shortest path between source and destination using Dijkstra's algorithm.
        Supports 'distance' and 'time' metrics, and accessibility restriction.
        """
        data = request.get_json(silent=True) or {}
        source = data.get("source")
        destination = data.get("destination")
        weight_metric = data.get("weight_metric", "distance")
        accessible_only = bool(data.get("accessible_only", False))

        if not source or not destination:
            return jsonify({
                "success": False,
                "error": "Both 'source' and 'destination' fields are required."
            }), 400

        try:
            route = engine.dijkstra(
                source=source,
                destination=destination,
                weight_metric=weight_metric,
                accessible_only=accessible_only
            )
            
            if route is None:
                return jsonify({
                    "success": False,
                    "error": f"No path found between '{source}' and '{destination}'. The destination is currently unreachable due to blocked walkways or accessibility constraints.",
                    "is_unreachable": True,
                    "source": source,
                    "destination": destination
                }), 404

            return jsonify({
                "success": True,
                "route": route
            }), 200

        except ValueError as ve:
            return jsonify({
                "success": False,
                "error": str(ve)
            }), 400
        except Exception as e:
            return jsonify({
                "success": False,
                "error": f"Internal routing calculation error: {str(e)}"
            }), 500

    @app.route("/api/alternative-routes", methods=["POST"])
    def calculate_alternative_routes():
        """Calculate primary and alternative paths using Yen's K-Shortest Paths."""
        data = request.get_json(silent=True) or {}
        source = data.get("source")
        destination = data.get("destination")
        weight_metric = data.get("weight_metric", "distance")
        accessible_only = bool(data.get("accessible_only", False))

        if not source or not destination:
            return jsonify({
                "success": False,
                "error": "Both 'source' and 'destination' fields are required."
            }), 400

        try:
            result = engine.get_alternative_route(
                source=source,
                destination=destination,
                weight_metric=weight_metric,
                accessible_only=accessible_only
            )

            if not result["has_primary"]:
                return jsonify({
                    "success": False,
                    "error": result["reason"],
                    "is_unreachable": True
                }), 404

            return jsonify({
                "success": True,
                "data": result
            }), 200

        except ValueError as ve:
            return jsonify({
                "success": False,
                "error": str(ve)
            }), 400
        except Exception as e:
            return jsonify({
                "success": False,
                "error": f"Error calculating alternative routes: {str(e)}"
            }), 500

    @app.route("/api/accessibility-route", methods=["GET", "POST"])
    def calculate_accessibility_route():
        """Convenience endpoint dedicated to calculating strictly step-free wheelchair accessible routes."""
        if request.method == "POST":
            data = request.get_json(silent=True) or {}
            source = data.get("source")
            destination = data.get("destination")
            weight_metric = data.get("weight_metric", "distance")
        else:
            source = request.args.get("source")
            destination = request.args.get("destination")
            weight_metric = request.args.get("weight_metric", "distance")

        if not source or not destination:
            return jsonify({
                "success": False,
                "error": "Both 'source' and 'destination' fields are required."
            }), 400

        try:
            route = engine.dijkstra(
                source=source,
                destination=destination,
                weight_metric=weight_metric,
                accessible_only=True
            )

            if route is None:
                return jsonify({
                    "success": False,
                    "error": "No wheelchair accessible route exists between these locations. Walkways with steps or stairs are excluded.",
                    "is_unreachable": True
                }), 404

            return jsonify({
                "success": True,
                "route": route
            }), 200

        except ValueError as ve:
            return jsonify({
                "success": False,
                "error": str(ve)
            }), 400
        except Exception as e:
            return jsonify({
                "success": False,
                "error": f"Internal accessibility routing error: {str(e)}"
            }), 500

    @app.route("/api/walkways/block", methods=["POST"])
    def block_walkway():
        """Block a walkway and return updated blocked list."""
        data = request.get_json(silent=True) or {}
        walkway_id = data.get("walkway_id")
        if not walkway_id:
            return jsonify({"success": False, "error": "Field 'walkway_id' is required."}), 400
        
        try:
            engine.block_walkway(walkway_id)
            return jsonify({
                "success": True,
                "message": f"Walkway '{walkway_id}' is now blocked.",
                "blocked_walkways": list(engine.blocked_walkways),
                "blocked_count": len(engine.blocked_walkways)
            }), 200
        except KeyError as ke:
            return jsonify({"success": False, "error": str(ke)}), 404

    @app.route("/api/walkways/unblock", methods=["POST"])
    def unblock_walkway():
        """Unblock a walkway."""
        data = request.get_json(silent=True) or {}
        walkway_id = data.get("walkway_id")
        if not walkway_id:
            return jsonify({"success": False, "error": "Field 'walkway_id' is required."}), 400

        try:
            engine.unblock_walkway(walkway_id)
            return jsonify({
                "success": True,
                "message": f"Walkway '{walkway_id}' is now unblocked.",
                "blocked_walkways": list(engine.blocked_walkways),
                "blocked_count": len(engine.blocked_walkways)
            }), 200
        except KeyError as ke:
            return jsonify({"success": False, "error": str(ke)}), 404

    @app.route("/api/walkways/reset", methods=["POST"])
    def reset_walkways():
        """Reset all blocked walkways to open."""
        engine.reset_walkways()
        return jsonify({
            "success": True,
            "message": "Campus walkways reset to normal state. All paths are now open.",
            "blocked_walkways": [],
            "blocked_count": 0
        }), 200

    @app.route("/api/graph/analysis", methods=["GET"])
    def get_analysis():
        """Graph Theory analysis: vertex degree, adjacency matrix, list, components, handshaking lemma."""
        try:
            analysis = engine.get_graph_analysis()
            return jsonify({
                "success": True,
                "analysis": analysis
            }), 200
        except Exception as e:
            return jsonify({"success": False, "error": str(e)}), 500

    @app.route("/api/graph/paths", methods=["POST"])
    def get_paths():
        """Enumerate simple paths between two nodes for Unit 2 combinatorics demonstration."""
        data = request.get_json(silent=True) or {}
        source = data.get("source")
        destination = data.get("destination")

        if not source or not destination:
            return jsonify({"success": False, "error": "'source' and 'destination' are required."}), 400

        try:
            max_depth = int(data.get("max_depth", 7))
            if max_depth < 1 or max_depth > 16:
                raise ValueError("'max_depth' must be between 1 and 16.")
            paths_data = engine.count_simple_paths(source=source, destination=destination, max_depth=max_depth)
            return jsonify({
                "success": True,
                "data": paths_data
            }), 200
        except (ValueError, TypeError) as ve:
            return jsonify({"success": False, "error": str(ve)}), 400
        except Exception as e:
            return jsonify({"success": False, "error": str(e)}), 500

    @app.route("/api/discrete-math/demos", methods=["GET"])
    def get_discrete_math_demos():
        """Retrieve educational modules for Discrete Mathematics Units 1 to 5."""
        return jsonify({
            "success": True,
            "course": "MM0705: Discrete Mathematics",
            "modules": engine.get_discrete_math_demos()
        }), 200

    return app

app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5001))
    debug_mode = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    print(f"🚀 Starting Smart Campus Navigation System Backend on http://127.0.0.1:{port}")
    app.run(host="0.0.0.0", port=port, debug=debug_mode)
