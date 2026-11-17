import os
import httpx
from langchain_core.tools import tool

BASE = "https://ignav.com/api"


def _headers():
    return {"X-Api-Key": os.getenv("IGNAV_API_KEY")}


def _slim(it: dict) -> dict:
    """Keep only what the agent needs from one itinerary."""
    seg = it["outbound"]["segments"]
    return {
        "price": f'{it["price"]["amount"]} {it["price"]["currency"]}',
        "airline": it["outbound"]["carrier"],
        "flights": [f'{s["marketing_carrier_code"]}{s["flight_number"]}' for s in seg],
        "departs": seg[0]["departure_time_local"],
        "arrives": seg[-1]["arrival_time_local"],
        "stops": len(seg) - 1,
        "duration_minutes": it["outbound"]["duration_minutes"],
        "ignav_id": it["ignav_id"],
    }


@tool
async def search_airports(query: str) -> list | dict:
    """Find airport IATA codes by city, airport name or country. Example: 'bangalore'."""
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.get(f"{BASE}/airports", params={"q": query, "limit": 5}, headers=_headers())
            r.raise_for_status()
            return r.json()
    except httpx.HTTPError as e:
        return {"error": str(e)}


@tool
async def search_flights(origin: str, destination: str, departure_date: str) -> list | dict:
    """Search one-way flights. origin and destination are IATA airport codes (e.g. BLR, GOI).
    departure_date must be a future date in YYYY-MM-DD format. Prices are in USD."""
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            r = await client.post(
                f"{BASE}/fares/one-way",
                headers=_headers(),
                json={"origin": origin, "destination": destination, "departure_date": departure_date},
            )
            r.raise_for_status()
            return [_slim(it) for it in r.json()["itineraries"][:5]]
    except httpx.HTTPError as e:
        return {"error": str(e)}


flight_tools = [search_airports, search_flights]