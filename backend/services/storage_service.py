from functools import lru_cache

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class StorageSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", hide_input_in_errors=True, str_strip_whitespace=True)
    s3_endpoint_url: str | None = None
    s3_bucket: str = Field(min_length=1)
    s3_access_key: str = Field(min_length=1, repr=False)
    s3_secret_key: str = Field(min_length=1, repr=False)
    s3_region: str = "auto"


@lru_cache
def _s3():
    c = StorageSettings()
    client = boto3.client("s3", endpoint_url=c.s3_endpoint_url, region_name=c.s3_region,
                          aws_access_key_id=c.s3_access_key, aws_secret_access_key=c.s3_secret_key,
                          config=Config(signature_version="s3v4"))
    return client, c.s3_bucket


def upload(key: str, data: bytes, content_type: str) -> None:
    client, bucket = _s3()
    client.put_object(Bucket=bucket, Key=key, Body=data, ContentType=content_type)


def signed_url(key: str, method: str = "get_object", expires: int = 3600) -> str:
    client, bucket = _s3()
    return client.generate_presigned_url(method, Params={"Bucket": bucket, "Key": key}, ExpiresIn=expires)


def exists(key: str) -> bool:
    client, bucket = _s3()
    try:
        return client.head_object(Bucket=bucket, Key=key)["ContentLength"] > 0
    except ClientError as exc:
        if exc.response.get("Error", {}).get("Code") in ("404", "NoSuchKey", "NotFound"):
            return False
        raise


def delete(key: str) -> None:
    client, bucket = _s3()
    client.delete_object(Bucket=bucket, Key=key)