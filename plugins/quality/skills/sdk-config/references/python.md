# Python

The rules in `rules/` apply unchanged; these are the Python equivalents of their examples.

## SDKs that own their credentials

- **boto3 / botocore** — clients build without credentials and raise `botocore.exceptions.NoCredentialsError` on the first call, after walking environment variables, shared config, SSO and instance roles. No `os.environ.get("AWS_ACCESS_KEY_ID")` check
- **google-auth** — `google.auth.default()` searches `GOOGLE_APPLICATION_CREDENTIALS`, the gcloud user config and the metadata server, and raises `google.auth.exceptions.DefaultCredentialsError` when it finds none
- **Vendor clients that read their own variable** — many API clients (for example `anthropic.Anthropic()` and `openai.OpenAI()`) read their key from the environment and raise a clear error when it is missing — at construction or on the first call, depending on the client and version. Check the installed version's docs, then put that point inside the handler

## Incorrect

```python
if os.environ.get("AWS_ACCESS_KEY_ID"):
    s3.put_object(Bucket=bucket, Key=key, Body=body)
```

## Correct

```python
try:
    s3.put_object(Bucket=bucket, Key=key, Body=body)
except (NoCredentialsError, ClientError) as error:
    logger.warning("Upload skipped: %s", error)
```

## Keep the guard

A raw `httpx` or `requests` call that needs a key, and the app's own settings, still need a check. Read them once through `pydantic-settings` or a small config module rather than calling `os.environ.get` at each call site.
