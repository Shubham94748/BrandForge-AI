import logging

import httpx
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

log = logging.getLogger(__name__)


class RunPodSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", hide_input_in_errors=True, str_strip_whitespace=True)
    runpod_api_key: str = Field(default="", repr=False)
    runpod_image_endpoint_id: str = ""
    runpod_video_endpoint_id: str = ""


class RunPodError(Exception):
    pass


def _call(method: str, kind: str, path: str, **kwargs) -> dict:
    c = RunPodSettings()
    endpoint = c.runpod_image_endpoint_id if kind == "image" else c.runpod_video_endpoint_id
    if not c.runpod_api_key or not endpoint:
        raise RunPodError("The GPU service is not configured.")
    try:
        res = httpx.request(method, f"https://api.runpod.ai/v2/{endpoint}/{path}", timeout=30,
                            headers={"Authorization": f"Bearer {c.runpod_api_key}"}, **kwargs)
        res.raise_for_status()
        result = res.json()
        if not isinstance(result, dict):
            raise ValueError("Invalid GPU response")
        return result
    except (httpx.HTTPError, ValueError) as exc:
        log.warning("RunPod %s failed: %s", path.split("/")[0], type(exc).__name__)
        raise RunPodError("The GPU service is unavailable.") from exc


def submit(kind: str, payload: dict) -> str:
    # No automatic resend: a timed-out submit may already have started a paid job.
    job_id = _call("POST", kind, "run", json={"input": payload}).get("id")
    if not job_id:
        raise RunPodError("The GPU service returned an invalid response.")
    return job_id


def status(kind: str, job_id: str) -> dict:
    return _call("GET", kind, f"status/{job_id}")