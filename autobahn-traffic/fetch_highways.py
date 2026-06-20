import urllib.request
import urllib.parse
import json

overpass_url = "http://overpass-api.de/api/interpreter"

overpass_query = """[out:json];
(
  way["highway"="motorway"]["ref"="A 8"](47.7, 10.8, 48.5, 13.0);
  way["highway"="motorway"]["ref"="A 93"](47.6, 12.0, 49.1, 12.3);
);
out body;
>;
out skel qt;"""

# encode the query string
data = urllib.parse.urlencode({'data': overpass_query}).encode('utf-8')
req = urllib.request.Request(overpass_url, data=data)
req.add_header('User-Agent', 'AutobahnApp/1.0')

try:
    with urllib.request.urlopen(req) as response:
        data = json.loads(response.read().decode('utf-8'))

    nodes = {}
    for element in data['elements']:
        if element['type'] == 'node':
            nodes[element['id']] = [element['lon'], element['lat']]

    ways_a8 = []
    ways_a93 = []

    for element in data['elements']:
        if element['type'] == 'way':
            coords = [nodes[nid] for nid in element['nodes'] if nid in nodes]
            ref = element.get('tags', {}).get('ref', '')
            if 'A 8' in ref:
                ways_a8.append(coords)
            elif 'A 93' in ref:
                ways_a93.append(coords)

    a8_feature = {
        "type": "Feature",
        "properties": {"name": "A8"},
        "geometry": {
            "type": "MultiLineString",
            "coordinates": ways_a8
        }
    }

    a93_feature = {
        "type": "Feature",
        "properties": {"name": "A93"},
        "geometry": {
            "type": "MultiLineString",
            "coordinates": ways_a93
        }
    }

    geojson = {
        "type": "FeatureCollection",
        "features": [a8_feature, a93_feature]
    }

    with open("public/highways.geojson", "w") as f:
        json.dump(geojson, f)

    print("Saved to public/highways.geojson")
except Exception as e:
    print(f"Error: {e}")
