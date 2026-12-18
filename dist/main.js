import { initAuth } from "./auth.js";
import { createRecipeOnServer, deleteRecipeOnServer, fetchRecipes, setFavorite, updateRecipeOnServer, } from "./api.js";
import { debounce } from "./debounce.js";
import { isCategory } from "./parse.js";
import { addRecentRecipe, getRecentRecipes } from "./recent.js";
import { withRetry } from "./retry.js";
import { assertNever, errorMessage } from "./state.js";
import { addReview, deleteRecipe, filterRecipes, isValidImageUrl, sortRecipes, toggleReviewLike, updateRecipe, paginate, } from "./recipes.js";
import { searchInput, categoryFilter, favoritesOnly, recipeForm, recipeList, formMessage, renderRecipes, renderMessage, recipeFormTitle, min30Only, cookingTimeSort, clearFiltersButton, recipeTitleInput, recipeCategoryInput, recipeServingsInput, recipeTimeInput, recipeIngredientsInput, recipeInstructionsInput, recipeImageInput, cancelEditButton, recipeSubmitButton, updateCategoryCounts, retryButton, sortKeySelect, sortDirectionSelect, editRecipeForm, editRecipeId, editRecipeTitle, editRecipeCategory, editRecipeServings, editRecipeTime, editRecipeIngredients, editRecipeInstructions, editMessage, cancelEditFormButton, pagination, prevPageButton, nextPageButton, pageInfo, recentRecipesContainer, renderRecentRecipes, } from "./ui.js";
let state = { status: "loading" };
let editingRecipeId = null;
let controller;
let currentPage = 1;
const PAGE_SIZE = 6;
let editFormDirty = false;
function setState(next) {
    state = next;
    render();
}
function getFilter() {
    const categoryValue = categoryFilter.value;
    const category = isCategory(categoryValue)
        ? categoryValue
        : "Все";
    return {
        query: "",
        category,
        favoritesOnly: favoritesOnly.checked,
        under30Only: min30Only.checked,
        sortByCookingTime: cookingTimeSort.value,
    };
}
function render() {
    retryButton.hidden = state.status !== "error";
    switch (state.status) {
        case "loading":
            pagination.hidden = true;
            renderMessage("Загружаем рецепты...");
            break;
        case "error":
            pagination.hidden = true;
            renderMessage(`Не удалось загрузить: ${state.message}`);
            break;
        case "success": {
            updateCategoryCounts(state.recipes);
            renderRecentRecipes(getRecentRecipes(state.recipes));
            let visibleRecipes = filterRecipes(state.recipes, getFilter());
            const sortKey = sortKeySelect.value;
            if (sortKey === "title" ||
                sortKey === "servings" ||
                sortKey === "cookingTime") {
                const direction = sortDirectionSelect.value === "desc" ? "desc" : "asc";
                visibleRecipes = sortRecipes(visibleRecipes, sortKey, direction);
            }
            const totalPages = Math.max(1, Math.ceil(visibleRecipes.length / PAGE_SIZE));
            currentPage = Math.min(currentPage, totalPages);
            renderRecipes(paginate(visibleRecipes, currentPage, PAGE_SIZE));
            pagination.hidden = visibleRecipes.length <= PAGE_SIZE;
            pageInfo.textContent = `Страница ${currentPage} из ${totalPages}`;
            prevPageButton.disabled = currentPage === 1;
            nextPageButton.disabled = currentPage === totalPages;
            break;
        }
        default:
            assertNever(state);
    }
}
function updateRecipes(change) {
    if (state.status !== "success")
        return;
    setState({ status: "success", recipes: change(state.recipes) });
}
async function search() {
    currentPage = 1;
    controller?.abort();
    controller = new AbortController();
    const { signal } = controller;
    try {
        const recipes = await fetchRecipes(searchInput.value, signal);
        setState({ status: "success", recipes });
    }
    catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
            return;
        }
        setState({ status: "error", message: errorMessage(error) });
    }
}
searchInput.addEventListener("input", debounce(() => void search(), 300));
categoryFilter.addEventListener("change", () => {
    currentPage = 1;
    render();
});
favoritesOnly.addEventListener("change", () => {
    currentPage = 1;
    render();
});
min30Only.addEventListener("change", () => {
    currentPage = 1;
    render();
});
cookingTimeSort.addEventListener("change", () => {
    currentPage = 1;
    render();
});
sortKeySelect.addEventListener("change", () => {
    currentPage = 1;
    render();
});
sortDirectionSelect.addEventListener("change", () => {
    currentPage = 1;
    render();
});
retryButton.addEventListener("click", () => void init());
clearFiltersButton.addEventListener("click", () => {
    searchInput.value = "";
    categoryFilter.value = "Все";
    favoritesOnly.checked = false;
    min30Only.checked = false;
    cookingTimeSort.value = "none";
    sortKeySelect.value = "";
    sortDirectionSelect.value = "asc";
    currentPage = 1;
    void search();
});
prevPageButton.addEventListener("click", () => {
    if (currentPage > 1) {
        currentPage -= 1;
        render();
    }
});
nextPageButton.addEventListener("click", () => {
    currentPage += 1;
    render();
});
function showRecipeDetails(id) {
    if (state.status !== "success")
        return;
    const recipe = state.recipes.find((item) => item.id === id);
    if (!recipe)
        return;
    addRecentRecipe(recipe.id);
    renderRecentRecipes(getRecentRecipes(state.recipes));
    window.alert(`${recipe.title}\n\n` +
        `Категория: ${recipe.category}\n` +
        `Время: ${recipe.cookingTime} мин.\n` +
        `Порций: ${recipe.servings}\n\n` +
        `Ингредиенты:\n${recipe.ingredients.join("\n")}\n\n` +
        `Приготовление:\n${recipe.instructions}`);
}
recentRecipesContainer.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement))
        return;
    const button = target.closest('button[data-action="details"]');
    const id = button?.dataset.id;
    if (id) {
        showRecipeDetails(id);
    }
});
function resetForm() {
    recipeForm.reset();
    editingRecipeId = null;
    recipeFormTitle.textContent = "Добавить рецепт";
    recipeSubmitButton.textContent = "Сохранить рецепт";
    cancelEditButton.hidden = true;
}
cancelEditButton.addEventListener("click", () => {
    resetForm();
    formMessage.textContent = "Редактирование отменено.";
});
editRecipeForm.addEventListener("input", () => {
    editFormDirty = true;
});
window.addEventListener("beforeunload", (event) => {
    if (!editFormDirty)
        return;
    event.preventDefault();
    event.returnValue = "";
});
cancelEditFormButton.addEventListener("click", () => {
    if (editFormDirty &&
        !window.confirm("Отменить редактирование? Несохранённые изменения пропадут.")) {
        return;
    }
    editFormDirty = false;
    editRecipeForm.reset();
    editRecipeForm.hidden = true;
});
recipeList.addEventListener("click", async (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement))
        return;
    const button = target.closest("button[data-action]");
    const id = button?.dataset.id;
    const action = button?.dataset.action;
    if (!id || !action || state.status !== "success")
        return;
    try {
        if (action === "edit") {
            const current = state.recipes.find((recipe) => recipe.id === id);
            if (!current)
                return;
            editFormDirty = false;
            editRecipeId.value = current.id;
            editRecipeTitle.value = current.title;
            editRecipeCategory.value = current.category;
            editRecipeServings.value = String(current.servings);
            editRecipeTime.value = String(current.cookingTime);
            editRecipeIngredients.value = current.ingredients.join(", ");
            editRecipeInstructions.value = current.instructions;
            editMessage.textContent = "";
            editRecipeForm.hidden = false;
            editRecipeForm.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }
        if (action === "details") {
            showRecipeDetails(id);
            return;
        }
        if (action === "favorite") {
            const current = state.recipes.find((recipe) => recipe.id === id);
            if (!current)
                return;
            const updated = await setFavorite(id, !current.favorite);
            updateRecipes((list) => list.map((recipe) => (recipe.id === updated.id ? updated : recipe)));
        }
        else if (action === "delete") {
            if (!window.confirm("Удалить этот рецепт?"))
                return;
            await deleteRecipeOnServer(id);
            updateRecipes((list) => deleteRecipe(list, id));
            if (editingRecipeId === id) {
                resetForm();
                formMessage.textContent = "Рецепт удален.";
            }
        }
        else if (action === "like-review") {
            const reviewId = button?.dataset.reviewId;
            if (!reviewId)
                return;
            updateRecipes((list) => toggleReviewLike(list, id, reviewId));
        }
    }
    catch (error) {
        formMessage.textContent = `Не удалось выполнить действие: ${errorMessage(error)}`;
    }
});
editRecipeForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (state.status !== "success")
        return;
    const category = editRecipeCategory.value;
    if (!isCategory(category))
        return;
    const id = editRecipeId.value;
    const changes = {
        title: editRecipeTitle.value.trim(),
        category,
        servings: Number(editRecipeServings.value),
        cookingTime: Number(editRecipeTime.value),
        ingredients: editRecipeIngredients.value
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean),
        instructions: editRecipeInstructions.value.trim(),
    };
    try {
        const updated = await updateRecipeOnServer(id, changes);
        updateRecipes((list) => list.map((recipe) => (recipe.id === id ? updated : recipe)));
        editFormDirty = false;
        editRecipeForm.reset();
        editRecipeForm.hidden = true;
        formMessage.textContent = "Изменения сохранены.";
    }
    catch (error) {
        editMessage.textContent = errorMessage(error);
    }
});
recipeList.addEventListener("submit", (event) => {
    if (state.status !== "success")
        return;
    const target = event.target;
    if (!(target instanceof HTMLFormElement) || !target.dataset.recipeId)
        return;
    event.preventDefault();
    const formData = new FormData(target);
    const author = formData.get("author");
    const text = formData.get("text");
    const message = target.querySelector(".review-message");
    if (!message)
        return;
    if (typeof author !== "string" ||
        typeof text !== "string" ||
        !author.trim() ||
        !text.trim()) {
        message.textContent = "Укажите имя и текст отзыва.";
        return;
    }
    const recipeId = target.dataset.recipeId;
    updateRecipes((list) => addReview(list, recipeId, author.trim(), text.trim()));
});
recipeForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (state.status !== "success")
        return;
    const title = recipeTitleInput.value.trim();
    const category = recipeCategoryInput.value;
    const servings = Number(recipeServingsInput.value);
    const cookingTime = Number(recipeTimeInput.value);
    const ingredients = recipeIngredientsInput.value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    const instructions = recipeInstructionsInput.value.trim();
    const imageUrl = recipeImageInput.value.trim();
    if (!title || !instructions || ingredients.length === 0) {
        formMessage.textContent = "Заполните все поля формы.";
        return;
    }
    if (!isCategory(category)) {
        formMessage.textContent = "Выберите категорию из списка.";
        return;
    }
    if (!Number.isFinite(servings) || servings < 1 || servings > 30) {
        formMessage.textContent = "Количество порций должно быть от 1 до 30.";
        return;
    }
    if (!Number.isFinite(cookingTime) || cookingTime < 1 || cookingTime > 600) {
        formMessage.textContent = "Время должно быть от 1 до 600 минут.";
        return;
    }
    if (imageUrl && !isValidImageUrl(imageUrl)) {
        formMessage.textContent =
            "Укажите корректную ссылку на изображение (HTTP или HTTPS).";
        return;
    }
    const draft = {
        title,
        category,
        servings,
        cookingTime,
        ingredients,
        instructions,
        imageUrl,
    };
    if (editingRecipeId) {
        const currentId = editingRecipeId;
        updateRecipes((list) => updateRecipe(list, currentId, draft));
        formMessage.textContent = "Изменения сохранены.";
        resetForm();
        return;
    }
    const newRecipe = {
        ...draft,
        favorite: false,
        reviews: [],
    };
    try {
        const created = await createRecipeOnServer(newRecipe);
        updateRecipes((list) => [created, ...list]);
        resetForm();
        formMessage.textContent = "Рецепт добавлен.";
    }
    catch (error) {
        formMessage.textContent = `Не удалось сохранить рецепт: ${errorMessage(error)}`;
    }
});
async function init() {
    setState({ status: "loading" });
    try {
        const recipes = await withRetry(() => fetchRecipes(), 3, 1000);
        setState({ status: "success", recipes });
    }
    catch (error) {
        setState({ status: "error", message: errorMessage(error) });
    }
}
initAuth(() => {
    void init();
});
//# sourceMappingURL=main.js.map