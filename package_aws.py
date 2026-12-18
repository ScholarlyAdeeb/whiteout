"""Create an uploadable SAM source archive using only tracked runtime inputs."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from hashlib import sha256
import subprocess
from inference import TRUSTED

ROOT = Path(__file__).resolve().parent


def package():
    files = ["Dockerfile", ".dockerignore", "template.yaml", "requirements-aws.txt", "requirements-ml.txt",
             "frontend/index.html", "frontend/package.json", "frontend/package-lock.json",
             "frontend/vite.config.ts", "frontend/tsconfig.json"]
    for line in (ROOT / "Dockerfile").read_text().splitlines():
        if line.startswith("COPY ") and ".py " in line:
            files.extend(line.split()[1:-1])
    files.extend(subprocess.check_output(["git","ls-files","frontend/src"],cwd=ROOT,text=True).splitlines())
    for name in ("forest-1000.joblib","prior.joblib","morning.joblib"):
        path = "experiments/stitched/" + name
        if sha256((ROOT/path).read_bytes()).hexdigest() != TRUSTED[name]:
            raise ValueError("Untrusted model: " + name)
        files.append(path)
    output=ROOT/".aws-sam"/"whiteout-source.zip"
    output.parent.mkdir(exist_ok=True)
    with ZipFile(output,"w",compression=ZIP_DEFLATED) as archive:
        for path in sorted(set(files)):
            archive.writestr(path,(ROOT/path).read_bytes())
    with ZipFile(output) as archive:
        if archive.testzip() or set(archive.namelist())!=set(files):
            raise RuntimeError("Incomplete deployment archive")
    print(output,output.stat().st_size,len(files),"files")


if __name__=="__main__":
    package()
