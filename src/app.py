import os
from pathlib import Path
import traceback
import uvicorn

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel

from backend import run_travel_agent
import sniffio
# This is to allow nested event loops for async calls in FastAPI
import nest_asyncio
nest_asyncio.apply()

sniffio.current_async_library_cvar.set("asyncio")

app = FastAPI(
    title="PathWeaver AI",
    description="LangGraph Multi-Agent Travel Planner with FastAPI and Frontend",
    version="1.0.0"
)

# BASE_DIR = Path(__file__).resolve().parent.parent

# app.mount(
#     "/static",
#     StaticFiles(directory=os.path.join(BASE_DIR, "static")),
#     name="static"
# )

# templates = Jinja2Templates(
#     directory=os.path.join(BASE_DIR, "templates")
# )


class TravelRequest(BaseModel):
    message: str
    thread_id: str | None = None

class TravelResponse(BaseModel):
    success: bool
    thread_id: str
    answer: str
    assumptions: list[str] = []
    warnings: list[str] = []
    trip: dict = {}


@app.get("/", response_class=HTMLResponse)
async def home(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={}
    )


@app.post("/api/travel", response_model=TravelResponse)
async def travel_planner(request_data: TravelRequest):
    try:
        user_message = request_data.message.strip()

        if not user_message:
            return JSONResponse(
                status_code=400,
                content={
                    "success": False,
                    "error": "Message cannot be empty."
                }
            )

        result = run_travel_agent(
            user_input=user_message,
            thread_id=request_data.thread_id
        )

        return JSONResponse(
            content={
                "success": True,
                "thread_id": result["thread_id"],
                "answer": result["answer"],
                "flight_results": result["flight_results"],
                "hotel_results": result["hotel_results"],
                "itinerary": result["itinerary"],
                "llm_calls": result["llm_calls"],
            }
        )

    except Exception as e:
        print("ERROR:", e)
        traceback.print_exc()

        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "error": str(e)
            }
        )



@app.get("/health")
async def health_check():
    return {
        "status": "ok",
        "message": "AI Travel Planner API is running"
    }


@app.get("/favicon.ico")
async def favicon():
    return JSONResponse(content={})


# Production: serve the built frontend. This must be the LAST line, after all /api routes.
DIST = Path(__file__).parent.parent / "frontend" / "dist"
if DIST.exists():
    app.mount("/", StaticFiles(directory=DIST, html=True), name="frontend")


if __name__ == "__main__":
    uvicorn.run(
        "app:app",
        host="127.0.0.1",
        port=8000,
        reload=True
    )