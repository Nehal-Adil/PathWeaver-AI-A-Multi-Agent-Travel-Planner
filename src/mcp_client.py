import os
import sys
from pathlib import Path
from typing import Any
from dotenv import load_dotenv
from langchain_mcp_adapters.client import MultiServerMCPClient
from langchain_groq import ChatGroq

load_dotenv()

TAVILY_API_KEY = os.getenv("TAVILY_API_KEY")
IGNAV_API_KEY = os.getenv("IGNAV_API_KEY")
OPENWEATHER_API_KEY = os.getenv("OPENWEATHER_API_KEY")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

# Dynamically resolve python executable from the active environment
PYTHON_EXE = sys.executable
BASE_DIR = Path(__file__).resolve().parent

WEATHER_SERVER_PATH = BASE_DIR / "custom_weather_mcp_server.py"
# UVX_COMMAND = shutil.which("uvx") or "uvx"

def _require_env(name: str, value: str | None) -> str:
    """Return an environment value or raise a readable setup error."""

    if not value:
        raise RuntimeError(
            f"{name} is missing. "
            f"Add {name}=your_key to the project .env file."
        )

    return value

def _subprocess_env(**updates: str | None) -> dict[str, str]:
    """
    Preserve the current Windows/Conda environment and add MCP API keys.
    """

    env = os.environ.copy()

    for key, value in updates.items():
        if value:
            env[key] = value

    return env

llm = ChatGroq(
    model = "openai/gpt-oss-20b",
    api_key= GROQ_API_KEY
)

# =========================================================
# MCP Client
# =========================================================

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
        "weather": {
            "transport": "stdio",
            "command": PYTHON_EXE,
            "args": [
                "-u",
                str(WEATHER_SERVER_PATH)
            ],
            "env": _subprocess_env(
                OPENWEATHER_API_KEY=OPENWEATHER_API_KEY,
                PYTHONBUFFERED="1"
            )
        }
    }
)

_SERVER_TOOLS_CACHE: dict[str, list[Any]] = {}

async def get_server_tools(server_name: str) -> list[Any]:
    """
    Load and cache all LangChain tools from a single MCP server.
    """
    if server_name in _SERVER_TOOLS_CACHE:
        return _SERVER_TOOLS_CACHE[server_name]

    if server_name == "tavily":
        _require_env("TAVILY_API_KEY", TAVILY_API_KEY)

    elif server_name == "ignav":
        _require_env("IGNAV_API_KEY", IGNAV_API_KEY)

    elif server_name == "weather":
        _require_env("OPENWEATHER_API_KEY", OPENWEATHER_API_KEY)

        if not WEATHER_SERVER_PATH.is_file():
            raise FileNotFoundError(f"Weather MCP server not found: {WEATHER_SERVER_PATH}")

    # Only spawns/connects to the requested server
    tools = await client.get_tools(server_name=server_name)
    _SERVER_TOOLS_CACHE[server_name] = tools
    return tools


async def _get_server_tool(server_name: str, tool_name: str):
    """
    Retrieve a single named tool from a cached MCP server.
    """
    tools = await get_server_tools(server_name)
    tool = next((item for item in tools if item.name == tool_name), None)

    if tool is None:
        available = ", ".join(sorted(item.name for item in tools)) or "none"
        raise RuntimeError(
            f"MCP tool '{tool_name}' not found on '{server_name}'. Available: {available}"
        )
    return tool

# =========================================================
# MCP connection test
# =========================================================
async def get_all_tools() -> None:
    """
    Test every MCP server independently.

    One failed server will not stop the remaining tests.
    """

    for server_name in (
        "tavily",
        "ignav",
        "weather",
    ):
        try:
            tools = await client.get_tools(
                server_name=server_name,
            )

            tool_names = (", ".join(tool.name for tool in tools)
                or "no tools"
            )

            print(f"{server_name}: OK -> {tool_names}")

        except Exception as exc:
            print(
                f"{server_name}: FAILED -> "
                f"{type(exc).__name__}: {exc}"
            )

# =========================================================
# Tavily MCP
# =========================================================
async def tavily_mcp_search(query: str):
    search_tool = await _get_server_tool(
        "tavily",
        "tavily_search",
    )

    return await search_tool.ainvoke(
        {
            "query": query,
        }
    )

# =========================================================
# Ignav MCP
# =========================================================
async def ignav_mcp_search(
    tool_name: str,
    tool_args: dict[str, Any] | None = None,
):
    """
    Directly invoke a specific Ignav MCP tool by name.
    """
    ignav_tool = await _get_server_tool("ignav", tool_name)
    
    return await ignav_tool.ainvoke(tool_args or {})

# =========================================================
# Weather MCP
# =========================================================
async def weather_mcp_search(city: str):
    weather_tool = await _get_server_tool(
        "weather",
        "get_current_weather",
    )

    return await weather_tool.ainvoke(
        {
            "city": city,
        }
    )

async def forecast_mcp_search(city: str):
    forecast_tool = await _get_server_tool(
        "weather",
        "get_forecast",
    )

    return await forecast_tool.ainvoke(
        {
            "city": city,
        }
    )


# =========================================================
# Destination Extractor
# =========================================================
def extract_destination(query: str) -> str:
    prompt = f"""
Extract only the destination city or country from the travel request.

Travel request:
{query}

Return only the destination name.
Do not add any explanation.
"""

    response = llm.invoke(prompt)

    destination = str(
        response.content
    ).strip()

    if not destination:
        raise ValueError(
            "The destination could not be extracted."
        )

    return destination

