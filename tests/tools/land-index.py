"""Sample Natural Earth's public-domain 1:110m land GeoJSON as longitude spans."""

import json
import sys
from pathlib import Path


def scanlines(source):
    edges = []
    for feature in source["features"]:
        polygon = feature["geometry"]
        if polygon["type"] != "Polygon":
            raise ValueError("Expected ne_110m_land.geojson Polygon data")
        for ring in polygon["coordinates"]:
            edges.extend(zip(ring, ring[1:]))
    for latitude in range(-89, 90):
        parallel = latitude + 0.5
        points = sorted(
            round(10 * (x0 + (x1 - x0) * (parallel - y0) / (y1 - y0)))
            for (x0, y0), (x1, y1) in edges
            if (y0 <= parallel < y1 or y1 <= parallel < y0)
        )
        if len(points) % 2:
            raise ValueError(f"Unpaired coastline crossing at {parallel}")
        if points:
            yield [latitude, *points]


if __name__ == "__main__":
    features = json.loads(Path(sys.argv[1]).read_text())
    dest = Path(__file__).resolve().parents[2] / "static/desk/land.json"
    dest.write_text(json.dumps(list(scanlines(features)), separators=(",", ":")) + "\n")
