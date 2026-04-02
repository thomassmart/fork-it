import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

// Only runs in development
export async function POST() {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Not available in production' }, { status: 403 })
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })

  // Use service client to bypass circular RLS on users table
  const service = createServiceClient()
  const { data: userData } = await service
    .from('users').select('household_id').eq('id', user.id).single()
  if (!userData?.household_id) {
    return NextResponse.json({ error: 'Complete onboarding first' }, { status: 400 })
  }

  const hid = userData.household_id

  const seedRecipes = [
    {
      title: 'Spaghetti Carbonara',
      description: 'A Roman classic. The secret is in the emulsion — no cream, ever.',
      source_type: 'manual',
      image_url: 'https://images.unsplash.com/photo-1612874742237-6526221588e3?w=600&q=80',
      servings: 2, prep_mins: 10, cook_mins: 20,
      tags: ['italian', 'pasta', 'quick'],
      ingredients: [
        { name: 'spaghetti', quantity: 200, unit: 'g', sort_order: 0 },
        { name: 'guanciale or pancetta', quantity: 100, unit: 'g', sort_order: 1 },
        { name: 'egg yolks', quantity: 3, unit: '', sort_order: 2 },
        { name: 'Pecorino Romano', quantity: 50, unit: 'g', sort_order: 3 },
        { name: 'black pepper', quantity: 0, unit: '', notes: 'freshly cracked, generous', sort_order: 4 },
      ],
      steps: [
        { sort_order: 0, description: 'Bring a large pot of well-salted water to a boil. Add spaghetti and cook until al dente.', duration_secs: null },
        { sort_order: 1, description: 'Meanwhile, cook guanciale in a cold pan over medium heat until the fat renders and it turns golden and crisp.', duration_secs: 480 },
        { sort_order: 2, description: 'Whisk egg yolks with finely grated Pecorino and a generous amount of black pepper in a bowl.', duration_secs: null },
        { sort_order: 3, description: 'Reserve a cup of pasta water, then drain. Remove pan from heat. Add pasta to pan, toss with guanciale and fat.', duration_secs: null },
        { sort_order: 4, description: 'Add egg mixture and toss vigorously, adding pasta water splash by splash until a silky sauce coats every strand.', duration_secs: null },
      ],
    },
    {
      title: 'Thai Green Curry',
      description: 'Fragrant, creamy, and fiery — best made with homemade paste, but store-bought works well.',
      source_type: 'instagram',
      image_url: 'https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=600&q=80',
      servings: 4, prep_mins: 15, cook_mins: 25,
      tags: ['thai', 'curry', 'spicy'],
      ingredients: [
        { name: 'green curry paste', quantity: 3, unit: 'tbsp', sort_order: 0 },
        { name: 'coconut milk', quantity: 400, unit: 'ml', sort_order: 1 },
        { name: 'chicken thighs', quantity: 600, unit: 'g', notes: 'cut into pieces', sort_order: 2 },
        { name: 'kaffir lime leaves', quantity: 4, unit: '', sort_order: 3 },
        { name: 'fish sauce', quantity: 2, unit: 'tbsp', sort_order: 4 },
        { name: 'palm sugar', quantity: 1, unit: 'tsp', sort_order: 5 },
        { name: 'Thai basil', quantity: 0, unit: '', notes: 'handful', sort_order: 6 },
      ],
      steps: [
        { sort_order: 0, description: 'Heat a wok or deep pan over high heat. Add curry paste and fry in a splash of the coconut milk cream (top of the can) for 2 minutes until fragrant.', duration_secs: 120 },
        { sort_order: 1, description: 'Add chicken and stir to coat in the paste. Cook for 3 minutes until sealed on the outside.', duration_secs: 180 },
        { sort_order: 2, description: 'Pour in remaining coconut milk. Add kaffir lime leaves, fish sauce, and palm sugar. Bring to a simmer.', duration_secs: null },
        { sort_order: 3, description: 'Simmer for 15 minutes until chicken is cooked through and sauce has thickened slightly.', duration_secs: 900 },
        { sort_order: 4, description: 'Remove from heat, stir through Thai basil. Serve with jasmine rice.', duration_secs: null },
      ],
    },
    {
      title: 'Sourdough Focaccia',
      description: 'Dimpled, olive-oiled, and impossibly fluffy. A two-day process that is entirely hands-off.',
      source_type: 'web',
      image_url: 'https://images.unsplash.com/photo-1586444248902-2f64eddc13df?w=600&q=80',
      servings: 8, prep_mins: 30, cook_mins: 25,
      tags: ['bread', 'baking', 'vegetarian'],
      ingredients: [
        { name: 'bread flour', quantity: 500, unit: 'g', sort_order: 0 },
        { name: 'water', quantity: 430, unit: 'g', notes: 'room temperature', sort_order: 1 },
        { name: 'sourdough starter', quantity: 100, unit: 'g', notes: 'active', sort_order: 2 },
        { name: 'fine sea salt', quantity: 10, unit: 'g', sort_order: 3 },
        { name: 'extra virgin olive oil', quantity: 0, unit: '', notes: 'very generous', sort_order: 4 },
        { name: 'flaky sea salt', quantity: 0, unit: '', notes: 'for finishing', sort_order: 5 },
      ],
      steps: [
        { sort_order: 0, description: 'Mix flour, water, and starter. Rest for 30 minutes (autolyse).', duration_secs: 1800 },
        { sort_order: 1, description: 'Add salt. Perform 4 sets of stretch-and-folds over 2 hours, every 30 minutes.', duration_secs: 7200 },
        { sort_order: 2, description: 'Oil a baking tray generously. Transfer dough. Refrigerate overnight, uncovered.', duration_secs: null },
        { sort_order: 3, description: 'Remove from fridge 2 hours before baking. Dimple aggressively with oiled fingers. Drizzle more oil into dimples.', duration_secs: null },
        { sort_order: 4, description: 'Bake at 230°C (fan) for 25 minutes until deep golden brown.', duration_secs: 1500 },
      ],
    },
    {
      title: 'Roast Chicken with Herbs',
      description: 'The perfect Sunday roast. A dry brine overnight makes all the difference.',
      source_type: 'manual',
      image_url: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c4?w=600&q=80',
      servings: 4, prep_mins: 20, cook_mins: 75,
      tags: ['chicken', 'roast', 'sunday'],
      ingredients: [
        { name: 'whole chicken', quantity: 1.8, unit: 'kg', sort_order: 0 },
        { name: 'kosher salt', quantity: 0, unit: '', notes: '1 tsp per kg', sort_order: 1 },
        { name: 'unsalted butter', quantity: 50, unit: 'g', notes: 'softened', sort_order: 2 },
        { name: 'thyme', quantity: 6, unit: 'sprigs', sort_order: 3 },
        { name: 'garlic', quantity: 4, unit: 'cloves', notes: 'unpeeled', sort_order: 4 },
        { name: 'lemon', quantity: 1, unit: '', sort_order: 5 },
      ],
      steps: [
        { sort_order: 0, description: 'Pat chicken dry. Salt generously all over including cavity. Refrigerate uncovered overnight.', duration_secs: null },
        { sort_order: 1, description: 'Remove from fridge 1 hour before cooking. Preheat oven to 220°C.', duration_secs: 3600 },
        { sort_order: 2, description: 'Rub softened butter under and over the skin. Stuff cavity with thyme, garlic, and halved lemon.', duration_secs: null },
        { sort_order: 3, description: 'Roast for 20 minutes at 220°C, then reduce to 180°C and roast a further 55 minutes until juices run clear.', duration_secs: 4500 },
        { sort_order: 4, description: 'Rest for at least 15 minutes before carving.', duration_secs: 900 },
      ],
    },
    {
      title: 'Miso Glazed Salmon',
      description: 'Restaurant-quality in 20 minutes flat. The miso caramelises into something extraordinary.',
      source_type: 'instagram',
      image_url: 'https://images.unsplash.com/photo-1485704686097-ed47f7263ca4?w=600&q=80',
      servings: 2, prep_mins: 5, cook_mins: 12,
      tags: ['fish', 'japanese', 'quick', 'weeknight'],
      ingredients: [
        { name: 'salmon fillets', quantity: 2, unit: '', notes: 'skin on, 180g each', sort_order: 0 },
        { name: 'white miso paste', quantity: 2, unit: 'tbsp', sort_order: 1 },
        { name: 'mirin', quantity: 2, unit: 'tbsp', sort_order: 2 },
        { name: 'soy sauce', quantity: 1, unit: 'tbsp', sort_order: 3 },
        { name: 'sesame oil', quantity: 1, unit: 'tsp', sort_order: 4 },
        { name: 'sesame seeds and spring onion', quantity: 0, unit: '', notes: 'to serve', sort_order: 5 },
      ],
      steps: [
        { sort_order: 0, description: 'Mix miso, mirin, soy sauce, and sesame oil into a smooth glaze.', duration_secs: null },
        { sort_order: 1, description: 'Pat salmon dry. Spoon glaze over the top of each fillet. Marinate for at least 15 minutes, or up to overnight.', duration_secs: 900 },
        { sort_order: 2, description: 'Heat oven grill/broiler to high. Line a tray with foil.', duration_secs: null },
        { sort_order: 3, description: 'Grill salmon for 10–12 minutes until glaze is deeply caramelised and fish flakes in the centre.', duration_secs: 720 },
        { sort_order: 4, description: 'Scatter with sesame seeds and sliced spring onion. Serve with steamed rice and pickled ginger.', duration_secs: null },
      ],
    },
  ]

  let seeded = 0
  for (const seed of seedRecipes) {
    const { ingredients, steps, ...fields } = seed
    const { data: recipe, error } = await service
      .from('recipes')
      .insert({ ...fields, household_id: hid })
      .select().single()
    if (error || !recipe) continue

    await service.from('ingredients').insert(
      ingredients.map(i => ({ ...i, recipe_id: recipe.id }))
    )
    await service.from('steps').insert(
      steps.map(s => ({ ...s, recipe_id: recipe.id }))
    )
    seeded++
  }

  return NextResponse.json({ seeded })
}
