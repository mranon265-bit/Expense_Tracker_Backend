const express = require("express");
const db = require("../config/db");
const authenticateToken = require("../middleware/auth");

const router = express.Router();

router.post("/", authenticateToken, async (req, res, next) => {
  if (!req.body) {
    return res.status(400).json({ error: "Empty request body" });
  }
  const userId = req.userId;
  const { amount, category_id, note, date } = req.body;
  const expenseDate = date || new Date();
  if (!Number.isInteger(amount) || amount <= 0) {
    return res.status(400).json({ error: "Amount must be a positive integer" });
  }
  if (!Number.isInteger(category_id) || category_id <= 0) {
    return res.status(400).json({ error: "Valid category_id is required" });
  }

  try {
    const query = `INSERT INTO expenses (user_id,category_id,amount,note,date)
                        values ($1,$2,$3,$4,$5)
                        RETURNING id,user_id,category_id,amount,note,date`;
    const values = [userId, category_id, amount, note || null, expenseDate];

    const result = await db.query(query, values);

    return res.status(201).json({ expense: result.rows[0] });
  } catch (err) {
    if (err.code == "22007" || err.code === "22008") {
      return res
        .status(400)
        .json({ error: "Invalid date format. Use YYYY-MM-DD" });
    }

    if (err.code === "22003") {
      return res.status(400).json({ error: "Number is out of range" });
    }
    if (err.code === "23503") {
      return res.status(400).json({ error: "Invalid category_id" });
    }

    next(err);
  }
});

router.get("/", authenticateToken, async (req, res, next) => {
  const userId = req.userId;
  const { category_id, start_date, end_date } = req.query;

  const conditions = ["e.user_id = $1"];
  const values = [userId];

  if (category_id) {
    values.push(Number(category_id));
    conditions.push(`e.category_id = $${values.length}`);
  }
  if (start_date) {
    values.push(start_date);
    conditions.push(`e.date >=$${values.length}`);
  }
  if (end_date) {
    values.push(end_date);
    conditions.push(`e.date <=$${values.length}`);
  }

  const query = `
  SELECT 
    e.id, 
    e.amount,
    e.note,
    e.date,
    e.category_id,
    c.name AS category_name
    FROM expenses e 
    JOIN categories c ON e.category_id= c.id
    WHERE ${conditions.join(" AND ")}
    ORDER BY e.date DESC , e.id DESC
  `;

  try {
    const result = await db.query(query, values);
    return res.status(200).json({ expenses: result.rows });
  } catch (err) {
    if (err.code === "22P02" || err.code === "22007" || err.code === "22008") {
      return res.status(400).json({ error: "Invalid query parameter format" });
    }
    console.error("Error fetching expenses, ", err);
    next(err);
  }
});

router.patch("/:id", authenticateToken, async (req, res, next) => {
  if (!req.body) {
    return res.status(400).json({ error: "Empty request body" });
  }
  if (req.body.date === null) {
    return res.status(400).json({ error: "Date cannot be null" });
  }
  const expenseId = Number(req.params.id);
  const userId = req.userId;

  if (!Number.isInteger(expenseId) || expenseId <= 0) {
    return res.status(400).json({ error: "Invalid expense id" });
  }

  try {
    const existingResult = await db.query(
      `SELECT * FROM expenses WHERE id=$1 and user_id=$2`,
      [expenseId, userId],
    );
    if (existingResult.rows.length === 0) {
      return res.status(404).json({ error: "Expense not found " });
    }

    const oldExpense = existingResult.rows[0];
    let newAmount = oldExpense.amount;
    let newCategoryId = oldExpense.category_id;
    let newNote = oldExpense.note;
    let newDate = oldExpense.date;

    if (req.body.amount != undefined) {
      if (!Number.isInteger(req.body.amount) || req.body.amount <= 0) {
        return res
          .status(400)
          .json({ error: "Amount must be a positive integer" });
      }
      newAmount = req.body.amount;
    }
    if (req.body.category_id !== undefined) {
      if (
        !Number.isInteger(req.body.category_id) ||
        req.body.category_id <= 0
      ) {
        return res.status(400).json({ error: "Valid category_id is required" });
      }
      newCategoryId = req.body.category_id;
    }
    if (req.body.note !== undefined) {
      newNote = req.body.note;
    }
    if (req.body.date !== undefined) {
      newDate = req.body.date;
    }

    // construct the update query

    const updateQuery = `UPDATE expenses SET 
    amount=$1, category_id=$2,note=$3,date=$4
    WHERE id=$5 and user_id=$6
    RETURNING id,user_id,category_id,amount,note,date
    `;

    const values = [
      newAmount,
      newCategoryId,
      newNote,
      newDate,
      expenseId,
      userId,
    ];
    const updatedResult = await db.query(updateQuery, values);
    return res.status(200).json({ expense: updatedResult.rows[0] });
  } catch (err) {
    if (err.code === "22003") {
      return res.status(400).json({ error: "Number is out of range" });
    }
    if (err.code === "23503") {
      return res.status(400).json({ error: "Invalid category_id" });
    }
    if (err.code === "22007" || err.code === "22008") {
      return res
        .status(400)
        .json({ error: "Invalid date format. Use YYYY-MM-DD" });
    }
    next(err);
  }
});

router.delete("/:id", authenticateToken, async (req, res, next) => {
  const expenseId = Number(req.params.id);
  const userId = req.userId;

  if (!Number.isInteger(expenseId) || expenseId <= 0) {
    return res.status(400).json({ error: "Invalid expense ID" });
  }

  try {
    const existingResult = await db.query(
      `delete from expenses where id=$1 and user_id=$2 returning id`,
      [expenseId, userId],
    );
    if (existingResult.rows.length === 0) {
      return res.status(404).json({ error: "Expense not found " });
    }

    return res.status(200).json({ message: "Expenses deleted" });
  } catch (error) {
    if (error.code === "22003") {
      return res.status(400).json({ error: "Number is out of range" });
    }
    next(error);
  }
});
module.exports = router;
