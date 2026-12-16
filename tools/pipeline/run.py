from pathlib import Path
import sys, subprocess, os

root = Path(__file__).resolve().parents[2]
os.chdir(root)
os.environ["CITY"] = sys.argv[1] if len(sys.argv) > 1 else "linz"
for script in ["sources", "streets", "build"]:
    subprocess.run([sys.executable, "tools/pipeline/" + script + ".py"], check=True)
subprocess.run(["node", "tools/pipeline/pack.mjs", os.environ["CITY"]], check=True)
subprocess.run([sys.executable, "tools/pipeline/facade.py"], check=True)
subprocess.run([sys.executable, "tools/pipeline/photos.py"], check=True)
