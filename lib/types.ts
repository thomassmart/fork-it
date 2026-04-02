// lib/types.ts
export type Household = {
  id: string
  name: string
  invite_code: string
}

export type Ingredient = {
  id: string
  recipe_id: string
  name: string
  quantity: number
  unit: string
  notes: string | null
  sort_order: number
}

export type Step = {
  id: string
  recipe_id: string
  sort_order: number
  description: string
  duration_secs: number | null
}

export type Recipe = {
  id: string
  household_id: string
  title: string
  description: string
  source_url: string | null
  source_type: 'instagram' | 'youtube' | 'tiktok' | 'web' | 'manual'
  image_url: string | null
  servings: number
  prep_mins: number
  cook_mins: number
  tags: string[]
  created_at: string
  ingredients?: Ingredient[]
  steps?: Step[]
}

export type MealPlanEntry = {
  id: string
  household_id: string
  date: string
  slot: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  recipe_id: string | null
  note: string | null
  recipe?: Recipe
}

export type ExtractedRecipe = {
  title: string
  description: string
  source_url: string | null
  source_type: Recipe['source_type']
  image_url: string | null
  servings: number
  prep_mins: number
  cook_mins: number
  tags: string[]
  ingredients: Array<Omit<Ingredient, 'id' | 'recipe_id'>>
  steps: Array<Omit<Step, 'id' | 'recipe_id'>>
}

export type AggregatedIngredient = {
  name: string
  totalQuantity: number
  unit: string
  recipeNames: string[]
}
