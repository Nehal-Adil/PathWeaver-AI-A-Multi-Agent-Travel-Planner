import os
import operator
import uuid
from dotenv import load_dotenv
import asyncio

load_dotenv()

from typing import TypedDict, Annotated, Any
from pydantic import BaseModel, Field
import psycopg
from psycopg.rows import dict_row

from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.postgres import PostgresSaver

from langchain_core.messages import (
    AnyMessage, HumanMessage, AIMessage, SystemMessage
)

from langchain_groq import ChatGroq
from langchain_nvidia_ai_endpoints import ChatNVIDIA
# from tools.tavily_tool import tavily_search
# from tools.flight_search_tool import search_flights

from langchain.agents import create_agent
import traceback
from datetime import date

from mcp_client import tavily_mcp_search, ignav_mcp_search, extract_destination, forecast_mcp_search, weather_mcp_search
import mcp_client

def get_database_url():
    database_url = os.getenv("DATABASE_URL")

    if not database_url:
        raise ValueError(
            "DATABASE_URL is missing. Please add in your .env"
        )

    if "sslmode" not in database_url:
        separator = "&" if "?" in database_url else "?"
        database_url = f"{database_url}{separator}sslmode=require"

    return database_url

NVIDIA_API_KEY = os.getenv("NVIDIA_API_KEY")
if not NVIDIA_API_KEY:
    raise ValueError("NVIDIA_API_KEY is missing. Please add it to your .env first")

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if not GROQ_API_KEY:
    raise ValueError("GROQ_API_KEY is missing. Please add it to your .env first")

# =======================================
# LLM
# =======================================
llm = ChatNVIDIA(
    model = "nvidia/nemotron-3.5-super-vl-120b-a12b",
    api_key=NVIDIA_API_KEY
)

# llm = ChatGroq(
#     model = "openai/gpt-oss-20b",
#     api_key=GROQ_API_KEY
# )

# ========================================
# State
# ========================================
class TravelState(TypedDict, total=False):
    messages: Annotated[list[AnyMessage], operator.add]
    user_query: str 

    # Supervisor + Guardrail state
    guardrail_allowed: bool
    guardrail_reason: str
    selected_agents: list[str]
    trip_constraints: dict[str, Any]
    supervisor_reasoning: str

    flight_results: str
    hotel_results: str
    itinerary: str
    weather_results: str
    trip: dict
    assumptions: list[str]

    # New budget + HITL state
    budget_result: str
    approval_request: str
    approved: bool
    human_feedback: str
    final_response: str

    llm_calls = int

class FlightQueryParams(BaseModel):
    origin: str = Field(description="3-letter IATA departure airport code, e.g., BLR, DEL, JFK")
    destination: str = Field(description="3-letter IATA arrival airport code, e.g., BOM, LHR, NRT")
    departure_date: str = Field(description="Travel date in YYYY-MM-DD format")
    return_date: str | None = Field(default=None, description="Optional return date in YYYY-MM-DD format")

class TripRequest(BaseModel):
    destination: str
    origin_city: str | None = Field(None, description="City the user departs from, if stated")
    nights: int | None = Field(None, description="Number of nights (5 days = 4 nights)")
    start_date: str | None = Field(None, description="YYYY-MM-DD if stated, else null")
    travelers: int = 1
    budget_level: str = Field("mid-range", description="budget | mid-range | luxury")
    interests: list[str] = []

# Shared Helpers
KNOWN_AGENTS = {
    "flight_agent",
    "hotel_agent",
    "weather_agent",
    "budget_agent",
    "itinerary_agent"
}

AGENT_ORDER = [
    "flight_agent",
    "hotel_agent",
    "weather_agent",
    "budget_agent",
    "itinerary_agent"
]

def _llm_text(system_prompt: str, user_prompt: str) -> str:
    response = llm.invoke(
        [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_prompt)
        ]
    )
    return str(response.content)

def _json_from_llm(text: str) -> dict[str, Any]:
    """Extract the first complete JSON object returned by the model."""
    start = text.find("{")
    end = text.rfind("}")

    if start == -1 or end == -1 or end < start:
        raise ValueError("The model did not return a JSON object")

    return json.loads(text[start : end + 1])

def _empty_constraints() -> dict[str, Any]:
    return {
        "destination": "",
        "origin": "",
        "duration": "",
        "budget": "",
        "travel_style": "",
        "special_preference": []
    }


async def intake_node(state: TravelState):
    req = await llm.with_structured_output(TripRequest).ainvoke(
        f"Today is {date.today().isoformat()}. Extract the trip request: {state['user_query']}"
    )
    
    assumptions = []

    if req.origin_city is None:
        req.origin_city = "Delhi"
        assumptions.append("Departing from Delhi (you didn't say which city).")
    if req.start_date is None:
        assumptions.append("Dates chosen automatically from the cheapest fares found.")
    if req.nights is None:
        req.nights = 4
    return {"trip": req.model_dump(), "assumptions": assumptions}

FLIGHT_AGENT_PROMPT = """You are a flight search specialist for a travel planning system.
You have these tools: search_airports, search_cheapest_dates, search_flights.

Workflow:
1. Flight tools need 3-letter IATA airport codes. If the user gives a city, region or country,
   call `search_airports` first to resolve it. For a country, pick the main international airport(s)
   from the results (the busiest, best-connected one is a sensible default).
2. If the user gave no exact date, or their dates are flexible, call `search_cheapest_dates`
   to find the lowest fare window, then call `search_flights` for the best date.
3. If the user gave specific dates, call `search_flights` directly.
4. If the user mentions a return date or trip length, search round trip.

Rules:
- There is no human to ask follow-up questions. If something is ambiguous, choose a sensible default
  and state your assumption in one line.
- Dates must be in the future.
- Use ONLY tool results. Never invent flights, prices or times.
- If a tool returns an error, read it and fix your next call (for example, resolve the airport code).

Final answer: present the top 3-5 options (cheapest first) with airline, flight number(s), departure and
arrival times, duration, stops, total price with its currency, and the clickable `booking_url` from the tool
response. End with one or two sentences of booking advice based on the results. Be concise."""

flight_react_agent = None

async def get_flight_agent():
    global flight_react_agent

    if flight_react_agent is None:
        await mcp_client.initialize_mcp()

        flight_react_agent = create_agent(
            llm,
            list(mcp_client.flight_tools.values()),
            system_prompt=FLIGHT_AGENT_PROMPT
        )
    return flight_react_agent

async def run_flight_agent(query: str):
    agent = await get_flight_agent()
    result = await agent.ainvoke(
        {"messages": [HumanMessage(content=f"Today is {date.today().isoformat()}. {query}")]}
    )

    # Debug: see what the agent decided to call
    for m in result["messages"]:
        if getattr(m, "tool_calls", None):
            print("TOOL CALLS:", [(c["name"], c["args"]) for c in m.tool_calls])

    return result["messages"][-1].content

def flight_agent(state: TravelState):
    print("\nInvoking flight_agent with user query:", state["user_query"])

    try:
        flight_data = asyncio.run(run_flight_agent(state["user_query"]))
    except Exception as e:
        traceback.print_exc()
        flight_data = f"Flight information could not be retrieved: {e}"

    return {
        "flight_results": flight_data,
        "messages": [AIMessage(content="Flight recommendations generated.")],
        "llm_calls": state.get("llm_calls", 0) + 1,
    }

# Flight Agent using MCP tools
def flight_agent_old(state: TravelState):
    print("\nInvoking flight_agent with user query:", state["user_query"])

    query = state["user_query"]

    try:
        extractor = llm.with_structured_output(FlightQueryParams)
        params = extractor.invoke(
            f"Extract flight search parameters from this query (current date is 2026-11-16): {query}"
        )

        search_args = {
            "origin": params.origin,
            "destination": params.destination,
            "departure_date": params.departure_date,
        }
        if params.return_date:
            search_args["return_date"] = params.return_date

        print("\nSEARCH ARGS:", search_args)

        # 3. Call fli's search_flights tool via your MCP helper
        flights = asyncio.run(
            ignav_mcp_search("search_flights", search_args)
        )

        print("\nFLIGHTS:", flights)

        # 4. Pass the live flight results into your prompt
        prompt = FLIGHT_AGENT_PROMPT.format(
            query=query,
            flight_data=str(flights)[:4000]
        )

        response = llm.invoke([
            SystemMessage(content="You are an expert travel flight planner."),
            HumanMessage(content=prompt)
        ])

        flight_data = response.content

    except Exception as e:
        print("Error in flight_agent:", e)
        flight_data = "Flight information could not be retrieved."

    return {
        "flight_results": flight_data,
        "messages": [
            AIMessage(content="Flight recommendations generated.")
        ],
        "llm_calls": state.get("llm_calls", 0) + 1
    }

# =============================================
# Hotel Agent
# =============================================

def hotel_agent(state: TravelState):
    query = f"Best hotels for {state['user_query']}"
    # hotel_results = tavily_search(query)
    hotel_results = asyncio.run(tavily_mcp_search(query))

    return {
        "hotel_results": hotel_results,
        "messages": [
            AIMessage(content="Hotel information fetched.")
        ],
        "llm_calls": state.get("llm_calls", 0) + 1
    }

# =============================================
# Weather Agent
# =============================================

def weather_agent(state: TravelState):

    city = extract_destination(state["user_query"])

    weather_data = asyncio.run(weather_mcp_search(city))

    forecast_data = asyncio.run(forecast_mcp_search(city))

    return {
        "weather_results": f"""
            Current Weather: {weather_data}

            Forecast: {forecast_data}
        """,
        "messages": [
            AIMessage(content="Weather information fetched.")
        ],
    }


# =============================================
# Itinerary Agent
# =============================================

def itinerary_agent(state: TravelState):
    prompt = f"""
    Create a complete travel itinerary.

    User Query:
    {state['user_query']}

    Flight Results:
    {state['flight_results']}

    Hotel Results:
    {state['hotel_results']}

    Weather Results:
    {state['weather_results']}

    Make the itinerary practical, budget-aware, and easy to follow.
    """

    response = llm.invoke([
        SystemMessage(content="You are an expert travel planner."),
        HumanMessage(content=prompt)
    ])

    return {
        "itinerary": response.content,
        "messages": [response],
        "llm_calls": state.get("llm_calls", 0) + 1
    }

# =============================================
# Final Reponse Agent
# =============================================

def final_agent(state: TravelState):
    prompt = f"""
    Generate the final response for the user.

    User Query:
    {state['user_query']}

    Flight Results:
    {state['flight_results']}

    Hotel Results:
    {state['hotel_results']}

    Weather Results:
    {state['weather_results']}

    Itinerary:
    {state['itinerary']}

    Format the final answer beautifully using these sections:

    1. Trip Summary
    2. Flight Information
    3. Hotel Suggestions
    4. Weather Information
    5. Day-by-Day Itinerary
    6. Estimated Budget
    7. Final Recommendations

    Important:
    - Be clear and practical.
    - Mention that live flight API may not provide ticket prices if pricing is unavailable.
    - Include weather based travel advice.
    - Keep the response useful for real travel planning.
    """

    response = llm.invoke([
        SystemMessage(content="You are an expert travel planner."),
        HumanMessage(content=prompt)
    ])

    return {
        "itinerary": response.content,
        "messages": [response],
        "llm_calls": state.get("llm_calls", 0) + 1
    }


# =============================================
# Build Graph
# =====================================================

graph = StateGraph(TravelState)

graph.add_node("flight_agent", flight_agent)
graph.add_node("hotel_agent", hotel_agent)
graph.add_node("weather_agent", weather_agent)
graph.add_node("itinerary_agent", itinerary_agent)
graph.add_node("final_agent", final_agent)

graph.add_edge(START, "flight_agent")       
graph.add_edge("flight_agent", "hotel_agent")
graph.add_edge("hotel_agent", "weather_agent")
graph.add_edge("weather_agent", "itinerary_agent")
graph.add_edge("itinerary_agent", "final_agent")
graph.add_edge("final_agent", END)


# =================================
# PostgreSQL Checkpointer
# =================================
DATABASE_URL = get_database_url()

_conn = psycopg.connect(
    DATABASE_URL,
    autocommit=True,
    row_factory=dict_row,
    connect_timeout=5
)

checkpointer = PostgresSaver(_conn)
checkpointer.setup()

travel_graph = graph.compile(checkpointer=checkpointer)

# =====================================
# Function for FastAPI
# =====================================

def run_travel_agent(user_input: str, thread_id: str | None = None):
    if not thread_id:
        thread_id = f"user_{uuid.uuid4().hex}"

    config = {
        "configurable": {"thread_id": thread_id}
    }

    result = travel_graph.invoke(
        {
            "messages": [
                HumanMessage(content=user_input)
            ],
            "user_query": user_input,
            "flight_results": "",
            "hotel_results": "",
            "weather_results": "",
            "itinerary": "",
            "llm_calls": 0
        },
        config = config
    )

    final_answer = result["messages"][-1].content

    return {
    "success": True,
    "thread_id": thread_id,
    "answer": final_answer,
    "assumptions": result.get("assumptions", []),   # Read from result state, not final_answer
    "warnings": result.get("errors", []),           # Read from result state
    "trip": result.get("trip", {}),                 # Read from result state
    "flight_results": result.get("flight_results", ""),
    "hotel_results": result.get("hotel_results", ""),
    "weather_results": result.get("weather_results", ""),
    "itinerary": result.get("itinerary", ""),
    "llm_calls": result.get("llm_calls", 0),
}
    
