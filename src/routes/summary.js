const express = require("express");
const db = require("../config/db");
const authenticateToken = require("../middleware/auth");

const router = express.Router();

router.get("/", authenticateToken, async (req, res) => {
  const userId = req.userId;
  const { start_date, end_date } = req.query;

  const conditions = ["user_id = $1"];
  const values = [userId];
  if (start_date) {
    values.push(start_date);
    conditions.push(`date >= $${values.length}`);
  }

  if (end_date) {
    values.push(end_date);
    conditions.push(`date <= $${values.length}`);
  }

  const whereClause = conditions.join(" AND ");

  try {
    const incomeQuery = `select coalesce(sum(amount),0)  as total from incomes where ${whereClause}`;
    const incomeResult = await db.query(incomeQuery, values);
    const totalIncome = Number(incomeResult.rows[0].total);

    const expenseQuery = `SELECT COALESCE(SUM(amount),0) as total from expenses where ${whereClause}`;
    const expenseResult = await db.query(expenseQuery, values);
    const totalExpense = Number(expenseResult.rows[0].total);

    const expenseConditions = ["e.user_id = $1"];
    const expenseValues = [userId];

    if (start_date) {
      expenseValues.push(start_date);
      expenseConditions.push("e.date >= $" + expenseValues.length);
    }

    if (end_date) {
      expenseValues.push(end_date);
      expenseConditions.push("e.date <= $" + expenseValues.length);
    }

    const category_query =`
    select 
    c.id as category_id,
    c.name as category_name, 
    COALESCE(SUM(e.amount),0) as total
    from expenses e 
    join categories c on e.category_id =c.id 
    where ${expenseConditions.join(' AND ')}
    group by c.id, c.name
    order by total desc`

    const categoryResult= await db.query(category_query,values)

    const expenseByCategory = categoryResult.rows.map((row) => ({
      category_id: row.category_id,
      category_name: row.category_name,
      total: Number(row.total),
    }))
    
    return res.status(200).json({
      total_income: totalIncome,
      total_expense: totalExpense,
      balance:totalIncome - totalExpense,
      expenses_by_category: expenseByCategory
    })

  } catch (err) {
    if(err.code ==='22007' || err.code ==='22008'){
      return res.status(400).json({error : 'Invalid date format. Use YYYY-MM-DD'})
    }

    console.error('Error fetching summary : ',err)
    return res.status(500).json({error : 'Internal server error '})
  }
});

module.exports = router