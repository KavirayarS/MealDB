
async function loadAllMeals() {
    searchMeals("Chicken"); 
}

async function searchMeals(query) {
    const grid = document.getElementById('mealGrid');
    if(query.length === 0) {
        loadAllMeals();
        return;
    }

    try {
        const res = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${query}`);
        const data = await res.json();
        grid.innerHTML = ""; 

        if (data.meals) {
            data.meals.sort((a, b) => a.strMeal.localeCompare(b.strMeal));

            data.meals.forEach(meal => {
                const card = document.createElement('div');
                card.className = 'meal-card';
                card.onclick = () => window.location.href = `/recipe?id=${meal.idMeal}`;
                card.innerHTML = `
                    <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
                    <h3>${meal.strMeal}</h3>
                `;
                grid.appendChild(card);
            });
        } else {
            grid.innerHTML = "<p>No meals found.</p>";
        }
    } catch (error) {
        console.error("Error fetching meals:", error);
    }
}


async function loadRecipeDetails(id) {
    try {
        const res = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`);
        const data = await res.json();
        const meal = data.meals[0];
        const container = document.getElementById('recipeContent');

        let ingredientsHtml = `<table class="ingredients-table"><tr><th>Ingredient</th><th>Measure</th></tr>`;
        for(let i=1; i<=20; i++) {
            const ing = meal[`strIngredient${i}`];
            const measure = meal[`strMeasure${i}`];
            if(ing && ing.trim()) {
                ingredientsHtml += `<tr><td>${ing}</td><td>${measure}</td></tr>`;
            }
        }
        ingredientsHtml += `</table>`;

        container.innerHTML = `
            <div class="recipe-header">
                <h2>${meal.strMeal}</h2>
                <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
            </div>
            <h3>Instructions</h3>
            <p style="text-align:justify; padding:0 20px;">${meal.strInstructions.replace(/\n/g, '<br>')}</p>
            <h3>Ingredients</h3>
            ${ingredientsHtml}
            <a href="${meal.strYoutube}" target="_blank" class="video-link">Watch on YouTube</a>
        `;
    } catch (error) {
        console.error("Error loading recipe:", error);
    }
}


async function loadCategories() {
    try {
        const res = await fetch('https://www.themealdb.com/api/json/v1/1/categories.php');
        const data = await res.json();
        const grid = document.getElementById('categoryGrid');
        
        data.categories.forEach(cat => {
            const card = document.createElement('div');
            card.className = 'category-card';
            card.onclick = () => findLeastIngredients(cat.strCategory);
            card.innerHTML = `
                <img src="${cat.strCategoryThumb}" alt="${cat.strCategory}">
                <h3>${cat.strCategory}</h3>
            `;
            grid.appendChild(card);
        });
    } catch (error) {
        console.error("Error loading categories:", error);
    }
}

async function findLeastIngredients(category) {
    const loading = document.getElementById('loading');
    const display = document.getElementById('winnerDisplay');
    const winnerCard = document.getElementById('winnerCard');
    
    display.style.display = 'none';
    loading.style.display = 'block';
    
    try {
        const res = await fetch(`/api/least-ingredients?category=${category}`);
        const meal = await res.json();
        
        loading.style.display = 'none';
        
        if (meal && !meal.error) {
            display.style.display = 'block';
            winnerCard.onclick = () => window.location.href = `/recipe?id=${meal.idMeal}`;
            winnerCard.innerHTML = `
                <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
                <h3>${meal.strMeal}</h3>
                <p>(Click for details)</p>
            `;
            display.scrollIntoView({behavior: "smooth"});
        } else {
            alert("Could not find a recipe.");
        }
    } catch (error) {
        loading.style.display = 'none';
        console.error("Error finding least ingredients:", error);
    }
}