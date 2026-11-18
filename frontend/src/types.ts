export interface TravelResponse {
    success: boolean;
    thread_id: string;
    answer: string;
    assumptions: string[];
    warnings: string[];
    trip: { destination?: string; origin_city?: string; start_date?: string; nights?: number };
    error?: string;
}