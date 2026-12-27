# ORYNAX — disposable compatibility image

This image is **for isolated CPU/architecture and dependency checks only**. It does not render or publish any video.

From repository root on a Docker-capable Linux server:

```bash
docker build -f infra/Dockerfile.preflight -t orynax-host-preflight .
docker run --rm --network none --cpus 2 --memory 4g orynax-host-preflight
```

**Interpretation:** A successful result confirms only baseline dependencies and available architecture. The next step is to run isolated TypeScript/Python tests and an approved render separately; the preflight does not validate Chromium rendering, full video quality, uploading or publication.

For an ARM server, build **on that ARM server**. Do not silently cross-compile and assume identical Remotion behavior. The `docker build` step requires network access for dependencies and may use significant disk space. The `docker run` preflight intentionally has **no network**, secrets, credentials, ports, host Docker socket, or writable mounts. No API keys should be supplied.

The image is not a production runner, has no self-hosted GitHub registration, and cannot replace the current workflow until benchmark/QA and publication-gate checks pass. Never embed credentials in build args or commit them in the repository.
