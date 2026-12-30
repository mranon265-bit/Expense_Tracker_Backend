const express = require("express");
const router = express.Router();
const db = require("../config/db");
const authenticateToken = require("../middleware/auth");

// adds an income entry to the db
router.post("/", authenticateToken, async (req, res, next) => {
  if(!req.body){
    return res.status(400).json({error:"Empty request body"});
  }
  const { amount, date, note } = req.body;
  const userId = req.userId;
  const incomeDate = date || new Date();

  if (!Number.isInteger(amount) || amount <= 0) {
    return res
      .status(400)
      .json({ error: "Amount has to be a positive integer" });
  }

  try {
    const query = `
        INSERT INTO incomes (user_id,amount,date,note)
        VALUES ($1,$2,$3,$4) 
        returning id,user_id,amount,date,note
        `;
    const values = [userId, amount, incomeDate, note];
    const result = await db.query(query, values);

    return res.status(201).json({
      income: result.rows[0],
    });
  } catch (err) {
    if (err.code == "22003") {
      return res.status(400).json({ error: "Amount out of range" });
    }
    if (err.code === "22007" || err.code === "22008") {
      return res
        .status(400)
        .json({ error: "Invalid date format, Use YYYY-MM-DD" });
    }
    next(err);
  }
});

// fetch an income entry from teh db based on query

router.get("/", authenticateToken, async (req, res, next) => {
  const userId = req.userId;
  const { start_date, end_date } = req.query;
  const conditions = [`user_id=$1`];
  const values = [userId];

  if (start_date) {
    values.push(start_date);
    conditions.push(`date >=$${values.length}`);
  }
  if (end_date) {
    values.push(end_date);
    conditions.push(`date <=$${values.length}`);
  }

  const query = `
    SELECT id,amount,date,note,created_at
    from incomes 
    where ${conditions.join(" and ")}
    order by date desc, id desc`;

  try {
    const result = await db.query(query, values);
    return res.status(200).json({ incomes: result.rows });
  } catch (err) {
    if (err.code === "22P02" || err.code == "22007" || err.code === "22008") {
      return res.status(400).json({ error: "Invalid query parameter format" });
    }

    next(err);
  }
});
//updates a income entry
router.patch("/:id", authenticateToken, async (req, res, next) => {
  if(!req.body){
    return res.status(400).json({error:"Empty request body"});
  }
  if (req.body.date === null) {
    return res.status(400).json({ error: "Date cannot be null" });
  }
  const incomeId = Number(req.params.id);
  const userId = req.userId;

  if (!Number.isInteger(incomeId) || incomeId <= 0) {
    return res.status(400).json({ error: "Invalid income id" });
  }

  try {
    const existingResult = await db.query(
      ` select * from incomes where id = $1 and user_id=$2`,
      [incomeId, userId],
    );
    if (existingResult.rows.length === 0) {
      return res.status(404).json({ error: "Income not found " });
    }

    const oldIncome = existingResult.rows[0];

    // overwrite with what the user sent
    let newAmount = oldIncome.amount;
    let newDate = oldIncome.date;
    let newNote = oldIncome.note;

    if (req.body.amount != undefined) {
      if (!Number.isInteger(req.body.amount) || req.body.amount <= 0) {
        return res
          .status(400)
          .json({ error: " Amount must be a positive integer" });
      }
      newAmount = req.body.amount;
    }
    if (req.body.date !== undefined) {
      newDate = req.body.date;
    }

    if (req.body.note !== undefined) {
      newNote = req.body.note;
    }

    const updateQuery = `UPDATE incomes set amount=$1,date=$2,note=$3
    where id=$4 and user_id=$5 returning
    id,user_id,amount,note,date,created_at`;
    const values = [newAmount, newDate, newNote, incomeId, userId];
    const updatedResult = await db.query(updateQuery, values);
    return res.status(200).json({ income: updatedResult.rows[0] });
  } catch (err) {
    if (err.code === "22007" || err.code === "22008") {
      return res
        .status(400)
        .json({ error: "Invalid date format. Use YYYY-MM-DD" });
    }
    if (err.code === "22003") {
      return res.status(400).json({ error: "Number is out of range" });
    }

    next(err);
  }
});

// DELETE /api/incomes/:id
router.delete("/:id", authenticateToken, async (req, res, next) => {
  const incomeId = Number(req.params.id);
  const userId = req.userId;

  if (!Number.isInteger(incomeId) || incomeId <= 0) {
    return res.status(400).json({ error: "Invalid income ID" });
  }

  try {
    const query = `
      DELETE FROM incomes
      WHERE id = $1 AND user_id = $2
      RETURNING id
    `;

    const result = await db.query(query, [incomeId, userId]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Income not found" });
    }

    return res.status(200).json({ message: "Income deleted" });
  } catch (err) {
    if (err.code === "22003") {
      return res.status(400).json({ error: "Number is out of range" });
    }
    next(err);
  }
});
module.exports = router;
