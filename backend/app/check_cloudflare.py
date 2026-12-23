"""Run python -m app.check_cloudflare from backend. No inference or secret output."""
import httpx
from app.config import settings
from app.services.providers import CF_API, CF_MODEL, FLUX, cloudflare_response, ProviderRejected, ProviderUnknown


def check():
    if settings.cloudflare_error:
        raise SystemExit(settings.cloudflare_error)
    headers = {"Authorization": "Bearer " + settings.CLOUDFLARE_API_TOKEN}
    with httpx.Client(headers=headers, timeout=15) as client:
        verification = client.get(CF_API + "/user/tokens/verify")
        if verification.is_success and verification.json()["result"]["status"] == "active":
            print("User token active.")
        else:
            print("User token verification inconclusive. Checking account access directly.")
        url = CF_API + "/accounts/" + settings.CLOUDFLARE_ACCOUNT_ID + "/ai/models/search"
        response = cloudflare_response(client.get(url, params={"search": FLUX}))
        if not any(model["name"] == CF_MODEL for model in response["result"]):
            raise SystemExit("FLUX Klein 9B missing from account model search.")
        print("Account model catalog accessible:", CF_MODEL)


if __name__ == "__main__":
    try:
        check()
    except (ProviderRejected, ProviderUnknown) as exc:
        raise SystemExit(str(exc)) from None
    except httpx.TimeoutException:
        raise SystemExit("Cloudflare verification timed out.") from None
    except (httpx.HTTPError, KeyError, ValueError, TypeError):
        raise SystemExit("Cloudflare connection or verification response failed.") from None
