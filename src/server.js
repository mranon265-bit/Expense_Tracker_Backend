require("dotenv").config();

const authenticateToken = require('./middleware/auth')
const jwt = require("jsonwebtoken");
const express = require("express");
const bcrypt = require("bcrypt");
const morgan = require('morgan');
const db = require("./config/db");
const logger= require('./config/logger')
const app = express();

app.use(express.json());
app.use(morgan('dev'));

//BRING THE ROUTES
const authRoutes = require('./routes/auth')
const categoryRoutes = require('./routes/categories')
const expenseRoutes= require('./routes/expenses')
const incomeRoutes= require('./routes/incomes')
const summaryRoutes = require('./routes/summary')
// Server config
const PORT = process.env.PORT || 3001;
app.use('/api/auth',authRoutes)
app.use('/api/expenses',expenseRoutes)
app.use('/api/incomes',incomeRoutes)
app.use('/api/categories',categoryRoutes)
app.use('/api/summary',summaryRoutes)
// health check bs
app.get("/health", async (req, res) => {
  try {
    const result = await db.query("SELECT NOW()");
    res.status(200).json({ status: "ok", time: result.rows[0].now });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});
app.use((err, req, res, next) => {
  logger.error({
    err: {
      message: err.message,
      code: err.code,
      stack: err.stack,
    },
    method: req.method,
    url: req.originalUrl,
    userId: req.userId || null,
  }, 'Unhandled error');

  res.status(err.status || 500).json({
    error: err.status ? err.message : 'Internal server error',
  });
});
app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  console.log(`Server running on port ${PORT}`);
});
