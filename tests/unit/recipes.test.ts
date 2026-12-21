import { describe, it, expect } from "vitest";
import { filterRecipes, paginate } from "../../src/recipes.js";
import type { Recipe, RecipeFilter } from "../../src/types.js";

describe("paginate", () => {
  it("возвращает элементы второй страницы", () => {
    const items = ["A", "B", "C", "D", "E"];
    const result = paginate(items, 2, 2);
    expect(result).toEqual(["C", "D"]);
  });

  it("возвращает пустой массив за пределами списка", () => {
    expect(paginate(["A"], 3, 2)).toEqual([]);
  });

  it("возвращает первую страницу", () => {
    expect(paginate([1, 2, 3], 1, 2)).toEqual([1, 2]);
  });

  it("возвращает последнюю неполную страницу", () => {
    expect(paginate([1, 2, 3], 2, 2)).toEqual([3]);
  });

  it("работает с пустым массивом", () => {
    expect(paginate([], 1, 2)).toEqual([]);
  });
});

describe("filterRecipes", () => {
    const recipes: Recipe[] = [
    {
      id: "1",
      title: "Сырники",
      category: "Десерт",
      servings: 4,
      cookingTime: 25,
      ingredients: ["Творог", "Яйцо"],
      instructions: "Обжарить",
      favorite: true,
      reviews: [],
    },
    {
      id: "2",
      title: "Борщ",
      category: "Обед",
      servings: 6,
      cookingTime: 90,
      ingredients: ["Свёкла", "Капуста"],
      instructions: "Сварить",
      favorite: false,
      reviews: [],
    },
    {
      id: "3",
      title: "Печенье с шоколадом",
      category: "Десерт",
      servings: 8,
      cookingTime: 40,
      ingredients: ["Мука", "Шоколад"],
      instructions: "Запечь",
      favorite: false,
      reviews: [],
    },
  ];


  const baseFilter: RecipeFilter = {
    query: "",
    category: "Все",
    favoritesOnly: false,
    under30Only: false,
    sortByCookingTime: "none",
  };

  it("ищет без учёта регистра", () => {
    const result = filterRecipes(recipes, {
      ...baseFilter,
      query: "СЫРНИКИ",
    });

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe("Сырники");
  });

  it("ищет по части названия и фильтрует по категории", () => {
    const result = filterRecipes(recipes, {
      ...baseFilter,
      query: "шок",
      category: "Десерт",
    });

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe("Печенье с шоколадом");
  });

  it("фильтрует только избранные рецепты", () => {
    const result = filterRecipes(recipes, {
      ...baseFilter,
      favoritesOnly: true,
    });

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe("Сырники");
  });

  it("возвращает пустой массив при отсутствии совпадений", () => {
    const result = filterRecipes(recipes, {
      ...baseFilter,
      query: "пицца",
    });

    expect(result).toEqual([]);
  });
});
