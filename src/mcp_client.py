import os
import sys
from pathlib import Path
from dotenv import load_dotenv
from langchain_mcp_adapters.client import MultiServerMCPClient
from langchain_groq import ChatGroq

load_dotenv()

TAVILY_API_KEY = os.getenv("TAVILY_API_KEY")
AVIATIONSTACK_API_KEY = os.getenv("AVIATIONSTACK_API_KEY")
OPENWEATHER_API_KEY = os.getenv("OPENWEATHER_API_KEY")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
IGNAV_API_KEY = os.getenv("IGNAV_API_KEY")

llm = ChatGroq(
    model = "openai/gpt-oss-20b",
    api_key= GROQ_API_KEY
)

# Dynamically resolve python executable from the active environment
PYTHON_EXE = sys.executable
BASE_DIR = Path(__file__).resolve().parent
BIN_DIR = Path(sys.executable).resolve().parent
FLI_MCP_BIN = str(BIN_DIR / ("fli-mcp.exe" if sys.platform == "win32" else "fli-mcp"))
SCRIPTS_DIR = Path(sys.executable).resolve().parent
FLI_MCP_EXE = str(SCRIPTS_DIR / "fli-mcp.exe")

client = MultiServerMCPClient(
    {
        # Remote MCP server for Tavily API
        "tavily": {
            "transport": "streamable_http",
            "url": f"https://mcp.tavily.com/mcp/",
            "headers": {
                "Authorization": f"Bearer {TAVILY_API_KEY}"
            }
        },
        
        "ignav": {
            "transport": "streamable_http",
            "url": "https://ignav.com/mcp",
            "headers": {
                "Authorization": f"Bearer {IGNAV_API_KEY}"
            },
        },
        # Custom MCP server for OpenWeather API
        "Weather MCP": {
            "transport": "stdio",
            "command": PYTHON_EXE,
            "args": [
                "-u",
                str(BASE_DIR/"custom_weather_mcp_server.py")
            ],
            "env": {
                "OPENWEATHER_API_KEY": OPENWEATHER_API_KEY,
                "PYTHONBUFFERED": "1"
            },
        }
    }
)

async def get_all_tools():
    tools = await client.get_tools()
    print("\nAvailable MCP tools:")
    
    for tool in tools:
        print(tool.name)

# ######################################
# Tavily and Aviation Tool
# ######################################

search_tool = None
aviation_tools: dict = {}

async def initialize_mcp():
    global search_tool, aviation_tools

    if search_tool is not None and aviation_tools:
        return

    tools = await client.get_tools()

    print("\nAvailable MCP tools:")
    for tool in tools:
        print(tool.name)

    search_tool = next(
        (tool for tool in tools if "tavily" in tool.name and "search" in tool.name),
        None
    )

    ignav_tool_names = {"search_flights", "search_airports", "search_cheapest_dates"}
    aviation_tools = {
        tool.name: tool
        for tool in tools
        if tool.name in ignav_tool_names
    }

async def tavily_mcp_search(query: str):
    await initialize_mcp()

    result = await search_tool.ainvoke({"query": query})

    return result

async def aviation_mcp_search(tool_name: str, args: dict):
    # Ensure tools are initialized once, then reuse the cached dictionary
    if not aviation_tools:
        await initialize_mcp()

    if tool_name not in aviation_tools:
        raise ValueError(f"Tool '{tool_name}' not found. Available flight tools: {list(aviation_tools.keys())}")

    tool = aviation_tools[tool_name]

    result = await tool.ainvoke(args or {})

    print("FLIGHT RESULT", result)

    return result

# ######################################
# Weather Tool
# ######################################

weather_tool = None
forecast_tool = None

async def initialize_weather_tools():
    global weather_tool
    global forecast_tool

    if weather_tool is not None and forecast_tool is not None:
        return  

    tools = await client.get_tools()

    print("\nAvailable Weather MCP tools:")

    for tool in tools:
        print(tool.name)

    weather_tool = next(
        tool
        for tool in tools
        if tool.name == "get_current_weather"
    )

    forecast_tool = next(
        tool
        for tool in tools
        if tool.name == "get_forecast"
    )

async def weather_mcp_search(city: str):
    await initialize_weather_tools()

    result = await weather_tool.ainvoke(
        {
            "city": city
        }
    )
    return result

async def forecast_mcp_search(city: str):
    await initialize_weather_tools()

    result = await forecast_tool.ainvoke(
        {
            "city": city
        }
    )
    return result


####################################
# Destination Extractor
####################################

def extract_destination(query: str):
    prompt = """
    Extract only the destination city or country.

    Query: {query}

    Return only destination name.

    """

    response = llm.invoke(prompt)

    return response.content.strip()

