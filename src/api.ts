import type { NewRecipe, Recipe, RecipeUpdate } from "./types.js";
import { parseRecipe, parseRecipes } from "./parse.js";

const API_URL = "http://localhost:3001/api/recipes";

async function request(url: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(url, {
    ...init,
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(`Сервер вернул ошибку: ${response.status}`);
  }

  if (response.status === 204) {
    return undefined;
  }

  const data: unknown = await response.json();
  return data;
}

export async function fetchRecipes(
  query = "",
  signal?: AbortSignal,
): Promise<Recipe[]> {
  const params = new URLSearchParams();

  if (query.trim()) {
    params.set("search", query.trim());
  }

  const queryString = params.toString();
  const suffix = queryString ? `?${queryString}` : "";

  const init = signal ? { signal } : undefined;
  const data = await request(`${API_URL}${suffix}`, init);
  return parseRecipes(data);
}

export type FetchRecipesResult =
  Awaited<ReturnType<typeof fetchRecipes>>;

export type FetchRecipesArguments =
  Parameters<typeof fetchRecipes>;

export async function createRecipeOnServer(
  recipe: NewRecipe,
): Promise<Recipe> {
  const data = await request(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(recipe),
  });
  return parseRecipe(data);
}

export async function setFavorite(
  id: string,
  favorite: boolean,
): Promise<Recipe> {
  const data = await request(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ favorite }),
  });
  return parseRecipe(data);
}

export async function deleteRecipeOnServer(id: string): Promise<void> {
  await request(`${API_URL}/${id}`, { method: "DELETE" });
}

export async function updateRecipeOnServer(
  id: Recipe["id"],
  changes: RecipeUpdate,
): Promise<Recipe> {
  const data = await request(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(changes),
  });

  return parseRecipe(data);
}
