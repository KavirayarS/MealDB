from flask import Flask, redirect, url_for, render_template, request, jsonify
import requests
import concurrent.futures 

app = Flask(__name__)

CACHE_LEAST_INGREDIENTS = {}


@app.route("/")
def index():
    return redirect(url_for("home"))

@app.route("/home")
def home():
    return render_template("index.html")

@app.route("/less_ingredient")
def less_ingredient():
    return render_template("less_ingredient.html")

@app.route("/recipe")
def recipe():
    return render_template("recipe.html")

def get_meal_ingredient_count(meal_id):

    try:
        url = f"https://www.themealdb.com/api/json/v1/1/lookup.php?i={meal_id}"
        resp = requests.get(url, timeout=5) 
        data = resp.json()
        
        if data and data.get('meals'):
            full_meal = data['meals'][0]
            
            count = 0
            for i in range(1, 21):
                ing = full_meal.get(f"strIngredient{i}")
                if ing and ing.strip():
                    count += 1
            return (count, full_meal)
    except Exception as e:
        print(f"Error fetching {meal_id}: {e}")
    
    return (999, None) 


@app.route("/api/least-ingredients", methods=["GET"])
def get_least_ingredients():
    category = request.args.get('category')
    if not category:
        return jsonify({"error": "Category is required"}), 400

    if category in CACHE_LEAST_INGREDIENTS:
        print(f"Fetching {category} from Cache...")
        return jsonify(CACHE_LEAST_INGREDIENTS[category])

    print(f"Fetching list for category: {category}")
    filter_url = f"https://www.themealdb.com/api/json/v1/1/filter.php?c={category}"
    response = requests.get(filter_url)
    data = response.json()
    
    if not data or 'meals' not in data:
        return jsonify({"error": "No meals found"}), 404

    meals_list = data['meals']
    
    meal_ids = [m['idMeal'] for m in meals_list]
    
    winner_meal = None
    min_ingredients = 100

    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
        results = executor.map(get_meal_ingredient_count, meal_ids)
        
        for count, meal in results:
            if meal and count < min_ingredients:
                min_ingredients = count
                winner_meal = meal
                
                if min_ingredients <= 2:
                    break

    if winner_meal:
        CACHE_LEAST_INGREDIENTS[category] = winner_meal
        return jsonify(winner_meal)
    else:
        return jsonify({"error": "Could not determine the recipe"}), 500

if __name__ == "__main__":
    app.run(debug=True)