-- meal_plan_entries: a recipe a user has scheduled to cook on a specific date
create table public.meal_plan_entries (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  recipe_id uuid references public.recipes(id) on delete cascade not null,
  plan_date date not null,
  created_at timestamptz default now(),
  unique (user_id, recipe_id, plan_date)
);

alter table public.meal_plan_entries enable row level security;

-- unlike recipes/reviews/favorites/follows, a meal plan is private —
-- only the owner can see their own planned meals
create policy "Users can view their own meal plan"
  on public.meal_plan_entries for select
  using (auth.uid() = user_id);

create policy "Users can add to their own meal plan"
  on public.meal_plan_entries for insert
  with check (auth.uid() = user_id);

create policy "Users can remove from their own meal plan"
  on public.meal_plan_entries for delete
  using (auth.uid() = user_id);
