-- reviews: one star rating (+ optional comment) per user per recipe
create table public.reviews (
  id uuid default gen_random_uuid() primary key,
  recipe_id uuid references public.recipes(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (recipe_id, user_id)
);

alter table public.reviews enable row level security;

create policy "Reviews are viewable by everyone"
  on public.reviews for select using (true);
create policy "Users can insert their own reviews"
  on public.reviews for insert with check (auth.uid() = user_id);
create policy "Users can update their own reviews"
  on public.reviews for update using (auth.uid() = user_id);
create policy "Users can delete their own reviews"
  on public.reviews for delete using (auth.uid() = user_id);

-- favorites: a user saving/liking a recipe
create table public.favorites (
  user_id uuid references public.profiles(id) on delete cascade not null,
  recipe_id uuid references public.recipes(id) on delete cascade not null,
  created_at timestamptz default now(),
  primary key (user_id, recipe_id)
);

alter table public.favorites enable row level security;

create policy "Favorites are viewable by everyone"
  on public.favorites for select using (true);
create policy "Users can favorite as themselves"
  on public.favorites for insert with check (auth.uid() = user_id);
create policy "Users can remove their own favorites"
  on public.favorites for delete using (auth.uid() = user_id);

-- follows: a user following another user
create table public.follows (
  follower_id uuid references public.profiles(id) on delete cascade not null,
  following_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamptz default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

alter table public.follows enable row level security;

create policy "Follows are viewable by everyone"
  on public.follows for select using (true);
create policy "Users can follow as themselves"
  on public.follows for insert with check (auth.uid() = follower_id);
create policy "Users can unfollow as themselves"
  on public.follows for delete using (auth.uid() = follower_id);
