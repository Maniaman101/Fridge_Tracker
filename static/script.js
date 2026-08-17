/**
 * Creates a button element for use inside a table row's action cell.
 * @param {string} text - The label shown on the button.
 * @param {string} className - CSS class applied to the button.
 * @param {string} action - Stored in data-action; read by tableClick to route the click to the right handler.
 * @returns {HTMLButtonElement} The newly created (but not yet attached) button.
 */
function createButton(text, className, action) {
    let btn = document.createElement('button');
    btn.textContent = text;
    btn.className = className;
    btn.dataset.action = action;
    return btn;
}

/**
 * Increases an item's quantity by 1, updating both the table and the database.
 * @param {Event} event - Click event from the row's "+" button.
 */
async function increase(event){
    // Find the row the clicked button belongs to, and its database id.
    let row = event.target.closest("tr")
    const rowId = row.dataset.id

    // Read the current quantity from the page, then compute the new value.
    let quantityCell = row.cells[1]
    let num = Number(quantityCell.textContent);
    num +=1

    // Save the new quantity to the database. Only "quantity" is sent,
    // so the item's name is left untouched on the server.
    await fetch(`/api/items/${rowId}`,{
        method: "PUT",
        headers: {'Content-Type': 'application/json'},
        body : JSON.stringify({"quantity":num})
    })

    // Reflect the change on screen.
    row.cells[1].textContent = num
};

/**
 * Decreases an item's quantity by 1 (never below 0), updating both the table and the database.
 * @param {Event} event - Click event from the row's "-" button.
 */
async function decrease(event){
    let row = event.target.closest("tr");
    let quantityCell = row.cells[1];
    let num = Number(quantityCell.textContent);
    num -=1
    if (num<0) num= 0;   // Prevent quantity from going negative.

    const rowId = row.dataset.id
    await fetch(`/api/items/${rowId}`,{
        method: "PUT",
        headers: {'Content-Type': 'application/json'},
        body : JSON.stringify({"quantity":num})
    })

    row.cells[1].textContent = num
};

/**
 * Deletes an item permanently: removes it from the database, then removes its row from the table.
 * @param {Event} event - Click event from the row's "Delete Row" button.
 */
async function deleteRow(event){
    let row = event.target.closest("tr");
    let rowId = row.dataset.id

    // No body/headers needed — the route only needs the id from the URL.
    let data = await fetch(`/api/items/${rowId}`,{
        method: "DELETE"
    })

    let fridgeStockTableBody = document.getElementById("fridgeStockTableBody");
    fridgeStockTableBody.removeChild(row);
};

/**
 * Delegated click handler for the whole table body. Reads data-action off
 * whatever element was clicked and routes it to the matching function.
 * @param {Event} event - Click event bubbling up from a button inside a row.
 */
function tableClick(event){
    const action = event.target.dataset.action;
    if (!action) return;   // Click wasn't on a button we care about (e.g. a table cell).
    if (action === "increase") increase(event);
    else if(action ==="decrease") decrease(event);
    else if(action ==="delRow") deleteRow(event);
};

/**
 * Saves an edited item name to the database when the editable cell loses focus.
 * Ignores focusout events from anything else in the row (e.g. buttons),
 * since focusout bubbles up from the whole row, not just the editable cell.
 * @param {Event} event - focusout event bubbling up from inside a row.
 */
async function saveContentEditable(event){
    let tdContentEditable = event.target.closest("td")
    if (!tdContentEditable.isContentEditable) return;

    let row = event.target.closest("tr")
    let rowId = row.dataset.id
    let tdContentEditableText = event.target.closest("td").textContent

    // Only "item" is sent, so the quantity on the server is left untouched.
    fetch(`/api/items/${rowId}`,{
        method: "PUT",
        headers :{'Content-Type': 'application/json'},
        body : JSON.stringify({"item" :tdContentEditableText})
    });
};

/**
 * Builds a table row from an item object and appends it to the table.
 * Used both when adding a new item and when loading existing ones,
 * since both cases just need to turn {id, item, quantity} into a row.
 * @param {{id: number, item: string, quantity: number}} item
 */
function renderRow(item) {
    let fridgeStockTableBody = document.getElementById("fridgeStockTableBody");

    let increaseBtn = createButton("+","increase-Btn","increase");
    let decreaseBtn = createButton("-","decrease-Btn","decrease");
    let deleteBtn = createButton("Delete Row","delRow-Btn","delRow");

    let newRow = fridgeStockTableBody.appendChild(document.createElement('tr'));
    newRow.dataset.id = item.id;

    let newTd1 = newRow.appendChild(document.createElement('td'));
    newTd1.contentEditable = "true";
    newTd1.textContent = item.item;

    let newTd2 = newRow.appendChild(document.createElement('td'));
    newTd2.textContent = item.quantity;

    let newTd3 = newRow.appendChild(document.createElement('td'));
    increaseBtn = newTd3.appendChild(increaseBtn);
    decreaseBtn = newTd3.appendChild(decreaseBtn);
    deleteBtn = newTd3.appendChild(deleteBtn);
    increaseBtn.classList.add("tableBtns");

};

async function addRow(){
    const response = await fetch('/api/items',{
        method: "POST",
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({"item": "", "quantity": 0})
    });
    const data = await response.json();

    renderRow(data);
}

async function loadItems() {
    const response = await fetch('/api/items');
    const data = await response.json();

    for (let item of data) {
        renderRow(item);
    }
}

// Load existing items as soon as the page is ready.
document.addEventListener("DOMContentLoaded", loadItems);
// Delegated listeners on the table body handle all button clicks and cell edits.
document.querySelector("#fridgeStockTableBody").addEventListener("click",tableClick)
document.querySelector("#fridgeStockTableBody").addEventListener("focusout",saveContentEditable)
document.querySelector('#addRowBtn').addEventListener("click", addRow)






    



