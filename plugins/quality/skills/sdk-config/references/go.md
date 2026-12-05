# Go

The rules in `rules/` apply unchanged; these are the Go equivalents of their examples.

## SDKs that own their credentials

- **AWS SDK for Go v2** — `config.LoadDefaultConfig(ctx)` walks environment variables, shared config, SSO and instance roles. A missing credential surfaces as an error from the first call, so handle that `err`; no `os.Getenv("AWS_ACCESS_KEY_ID")` check
- **Google Cloud** — `google.FindDefaultCredentials` and the client constructors in `cloud.google.com/go` return an error when no credentials are found; check that error instead of `GOOGLE_APPLICATION_CREDENTIALS`

## Incorrect

```go
if os.Getenv("AWS_ACCESS_KEY_ID") == "" {
	return nil
}
_, err := client.PutObject(ctx, input)
```

## Correct

```go
if _, err := client.PutObject(ctx, input); err != nil {
	slog.Warn("upload skipped", "err", err)
	return nil
}
```

## Keep the guard

An `http.Client` request that needs a key, and the app's own settings, still need a check. Load them once into a config struct at startup and fail with a message naming the missing variable.
