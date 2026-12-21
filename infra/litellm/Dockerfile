# Build from this folder: podman build infra/litellm
FROM ghcr.io/berriai/litellm:v1.114.2
COPY config.yaml /app/config.yaml
EXPOSE 4000
CMD ["--config", "/app/config.yaml", "--port", "4000"]
