export type Category = { id: number; name: string; slug: string }

export type WorkerService = {
  starting_price: number | null
  category_id: number
  categories: { name: string; slug: string }
}

export type Worker = {
  id: string
  full_name: string
  municipality: string | null
  barangay: string | null
  worker_details: {
    bio: string | null
    years_experience: number | null
    is_verified: boolean
    avg_rating: number
    review_count: number
  }
  worker_services: WorkerService[]
}