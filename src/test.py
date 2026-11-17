# from tools.tavily_tool import tavily_search
# from tools.flight_search_tool import search_flights
# from mcp_client import get_all_tools
# from backend import run_travel_agent

# res = tavily_search("Best Japanese hotels in Bangalore")
# print(res)

# res = search_flights("Plan a 7 days Japan trip from India.")
# print(res)

# user_input = input("Enter travel request: ")

# response = run_travel_agent(
#     user_input=user_input,
#     thread_id="test_user"
# )
# print("\nFINAL RESPONSE: \n")
# print(response["answer"])


import asyncio
from mcp_client import initialize_mcp, tavily_mcp_search, aviation_mcp_search, client

async def test_flight_search():
    print("1. Initializing MCP client...")
    await initialize_mcp()

    print("\n2. Testing search_flights...")
    test_args = {
        "origin": "BLR",
        "destination": "DEL",
        "departure_date": "2026-12-15",
        "cabin_class": "ECONOMY"
    }
    
    results = await aviation_mcp_search("search_flights", test_args)
    print("\n3. Flight Results:")
    print(results)

async def main():
    tools = await client.get_tools(server_name="ignav")
    search = next(t for t in tools if t.name == "search_flights")
    print(await search.ainvoke({"origin": "BLR", "destination": "GOI", "departure_date": "2026-12-10"}))

asyncio.run(main())

# if __name__ == "__main__":
#     query = "Summarize the last test match between Australia and Proteas."
#     # asyncio.run(tavily_mcp_search(query))

#     # asyncio.run(get_all_tools())

#     asyncio.run(test_flight_search())