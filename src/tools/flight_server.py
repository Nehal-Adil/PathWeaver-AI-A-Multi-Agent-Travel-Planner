import os
import httpx
from dotenv import load_dotenv
from mcp.server.fastmcp import FastMCP

load_dotenv()

API_KEY = os.getenv("IGNAV_API_KEY")
BASE = "https://ignav.com/api"
HEADERS = {"X-Api-Key": API_KEY}

mcp = FastMCP("flights", host="127.0.0.1", port=8002)

@mcp.tool()
async def search_airports(query: str):
    """Find airport IATA codes by city, airport name or country. Example: 'bangalore'."""
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.get(f"{BASE}/airports", params={"q": query, "limit": 5}, headers=HEADERS)
            r.raise_for_status()
            return r.json()
    except httpx.HTTPError as e:
        return {"error": str(e)}

@mcp.tool()
async def search_flights(origin: str, destination: str, departure_date: str) -> list | dict:
    """Search one-way flights. origin and destination are IATA airport codes (e.g. BLR, GOI).
    departure_date must be a future date in YYYY-MM-DD format."""
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            r = await client.post(
                f"{BASE}/fares/one-way",
                headers=HEADERS,
                json={"origin": origin, "destination": destination, "departure_date": departure_date},
            )
            r.raise_for_status()
            return r.json()["itineraries"][:5]   # top 5 only, to keep the LLM's input small
    except httpx.HTTPError as e:
        return {"error": str(e)}

if __name__ == "__main__":
    mcp.run(transport="streamable-http")