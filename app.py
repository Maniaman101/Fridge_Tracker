from flask import Flask, render_template, request, abort
from flask_sqlalchemy import SQLAlchemy

app = Flask(__name__)

app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///database.db"
db = SQLAlchemy(app)

# Defines what a row of data looks like in our database:
# each fridge item has an id, a name ("item"), and a quantity.
class myItem(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    item = db.Column(db.String(100), nullable=False)
    quantity = db.Column(db.Integer, default=0)


# Handles both listing all items (GET) and creating a new item (POST)
# at the same URL, distinguished by request.method.
@app.route("/api/items", methods=["POST", "GET"])
def itemsCollection():
    """
    GET /api/items
    Returns a list of all items in the database, each represented as a dict.
    
    POST /api/items
    Creates a new item in the database, using the JSON body sent by the client.
    Returns the created item, including its database-assigned id."""


    if request.method == "POST":
        # Read the JSON body sent by the client (e.g. {"item": "", "quantity": 0}).
        data = request.get_json()

        # Build a new row from the submitted data, using safe defaults
        # if a field wasn't included in the request.
        new_item = myItem(
            item=data.get("item", ""),
            quantity=data.get("quantity", 0)
        )

        # Stage the new row, then write it to the database.
        db.session.add(new_item)
        db.session.commit()

        # Send back the created item, including its database-assigned id,
        # so the frontend knows which row this corresponds to.
        return {
            "id": new_item.id,
            "item": new_item.item,
            "quantity": new_item.quantity
        }

    else:
        # GET request: fetch every row from the database, ordered by id.
        items = myItem.query.order_by(myItem.id).all()

        # Convert each database row (a myItem object) into a plain dict,
        # since Flask can't automatically turn model objects into JSON.
        result = []
        for item in items:
            result.append({
                "id": item.id,
                "item": item.item,
                "quantity": item.quantity
            })
        return result


# Handles updating an existing item's name and/or quantity.
@app.route("/api/items/<int:item_id>", methods=["PUT"])
def update_item(item_id):
    item = myItem.query.get(item_id)
    if item is None:
        # No item exists with this id respond with 404 instead of crashing.
        abort(404)

    data = request.get_json()

    # Update only the fields present in the request. If a field is missing
    # fall back to the item's current value so it doesn't get accidentally overwritten.
    item.item = data.get("item", item.item)
    item.quantity = data.get("quantity", item.quantity)
    db.session.commit()

    # Return the item's updated state so the frontend can confirm the save.
    return {
        "id": item.id,
        "item": item.item,
        "quantity": item.quantity
    }


# Handles deleting an item permanently from the database.
@app.route("/api/items/<int:item_id>", methods=["DELETE"])
def delete_item(item_id):
    item = myItem.query.get(item_id)
    if item is None:
        abort(404)

    db.session.delete(item)
    db.session.commit()

    # 204 = success, no content to return.
    return "", 204


# Serves the single-page frontend. All data after this loads via /api/items.
@app.route("/")
def index():
    return render_template("index.html")


if __name__ == "__main__":
    # Create the database tables if they don't already exist.
    # Safe to call every time — won't wipe existing data.
    with app.app_context():
        db.create_all()

    app.run(debug=True)