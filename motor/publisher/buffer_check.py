#!/usr/bin/env python3
"""Diagnóstico de conexiones Buffer: SOLO LECTURA, nunca crea publicaciones.

Requiere BUFFER_API_KEY como variable de entorno; no imprime la clave.
API oficial: https://developers.buffer.com/guides/getting-started.html
"""
import json
import os
import sys
import urllib.error
import urllib.request

ENDPOINT = "https://api.buffer.com"
GET_ORGS = "query GetOrganizations { account { organizations { id } } }"
GET_CHANNELS = (
    'query GetChannels { channels(input: { organizationId: "ORG_ID" }) '
    '{ id name displayName service isQueuePaused } }'
)
REQUIRED = {"youtube", "instagram", "tiktok"}


def graphql(query, api_key):
    request = urllib.request.Request(
        ENDPOINT,
        data=json.dumps({"query": query}).encode("utf-8"),
        headers={
            "Authorization": "Bearer " + api_key,
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            result = json.load(response)
    except urllib.error.HTTPError as error:
        raise RuntimeError("Buffer API devolvió HTTP %s" % error.code) from None
    except urllib.error.URLError:
        raise RuntimeError("No se pudo conectar a Buffer") from None
    if result.get("errors"):
        messages = [
            str(item.get("message", "error GraphQL"))
            for item in result["errors"]
        ]
        raise RuntimeError("GraphQL: " + "; ".join(messages))
    return result.get("data") or {}


def get_channels(api_key):
    organizations = (
        graphql(GET_ORGS, api_key)
        .get("account", {})
        .get("organizations", [])
    )
    if not organizations:
        raise RuntimeError("No aparecen organizaciones en Buffer")
    channels = []
    for organization in organizations:
        organization_id = str(organization["id"])
        query = GET_CHANNELS.replace(
            "ORG_ID", organization_id.replace("\\", "\\\\").replace('"', '\\"')
        )
        data = graphql(query, api_key)
        channels.extend(data.get("channels", []))
    return channels


def main():
    api_key = os.getenv("BUFFER_API_KEY", "").strip()
    if not api_key:
        print("Falta el secreto BUFFER_API_KEY. No se publicó nada.")
        return 2
    try:
        channels = get_channels(api_key)
    except Exception as exc:
        safe_error = str(exc).replace(api_key, "[OCULTO]")
        print("Error de diagnóstico:", safe_error)
        return 1

    seen = set()
    for channel in channels:
        service = str(channel.get("service", "")).lower()
        if service in REQUIRED:
            seen.add(service)
        print(
            "%s | %s | id=%s | cola_pausada=%s"
            % (channel.get("service"), channel.get("name")
               or channel.get("displayName"), channel.get("id"),
               channel.get("isQueuePaused"))
        )
    missing = REQUIRED - seen
    if missing:
        print("Pendientes:", ", ".join(sorted(missing)))
        return 1
    print("Conexión verificada para las tres plataformas. No se ha publicado nada.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
