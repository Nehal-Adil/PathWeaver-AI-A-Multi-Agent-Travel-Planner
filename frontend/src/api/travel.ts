import type { TravelResponse } from "../types";

export async function sendTravelMessage(
    message: string,
    threadId: string | null,
    signal?: AbortSignal
): Promise<TravelResponse> {
    const res = await fetch("/api/travel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, thread_id: threadId }),
        signal,
    });

    let data: TravelResponse;
    try {
        data = await res.json();
    } catch {
        throw new Error(`Server error (${res.status}). Please try again.`);
    }
    if (!res.ok || !data.success) throw new Error(data.error ?? "Something went wrong.");
    return data;
}