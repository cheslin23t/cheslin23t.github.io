"""Rebuild the local BadAvo example from the public Mendeley Data v1 file index.

Supply a JSON array of the original filenames as argv[1]. The optional
--fetch flag uses the dataset's public metadata API. No images are requested.
DOI 10.17632/3xd9n945v8.1, Xavier, Rodrigues and Silva (2024), CC BY 4.0.
"""
import json
import re
import sys
from collections import defaultdict
from pathlib import Path
from urllib.request import Request, urlopen

def filenames():
    endpoint = "https://data.mendeley.com/public-api/datasets/3xd9n945v8/files"
    folder = "9685434a-9bdd-4088-8e71-f025b4c91bff"
    for offset in range(0, 15000, 1000):
        query = f"?folder_id={folder}&version=1&$start={offset}&$limit=1000"
        request = Request(endpoint + query, headers={"Accept":"application/vnd.mendeley-public-dataset.1+json"})
        with urlopen(request, timeout=45) as response:
            for row in json.load(response):
                yield row["filename"]

def fold(names):
    days = defaultdict(dict)
    for name in names:
        match = re.fullmatch(r"(T10|T20|Tam)_d(\d+)_(\d+)_([ab])_([1-5])\.jpg",name)
        if not match:
            raise ValueError(name)
        group,day,fruit,side,stage=match.groups()
        entry=days[int(fruit),group].setdefault(int(day),{})
        if side in entry:
            raise ValueError("duplicate photo "+name)
        entry[side]=stage
    result=[]
    total=0
    for (fruit,group),stages in sorted(days.items()):
        timeline=["-"]*max(stages)
        for day,views in stages.items():
            if "a" not in views or views["a"]!=views.get("b"):
                raise ValueError(f"Unpaired photo for sample {fruit} on day {day}")
            timeline[day-1]=views["a"]
            total+=2
        result.append([fruit,group,"".join(timeline)])
    if total!=14710 or [sample[0] for sample in result]!=list(range(1,479)):
        raise ValueError("Unexpected version 1 data")
    return result

if __name__=="__main__":
    source=filenames() if sys.argv[1]=="--fetch" else json.loads(Path(sys.argv[1]).read_text())
    out=Path(__file__).resolve().parents[2]/"static/desk/hass.json"
    out.write_text(json.dumps(fold(source),separators=(",",":"))+"\n")
