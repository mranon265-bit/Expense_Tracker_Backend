const express = require("express");
const db = require("../config/db");
const authenticateToken = require("../middleware/auth");
const router = express.Router();

router.get("/", authenticateToken, async (req, res,next) => {
  try {
    const result = await db.query(
      "SELECT id,name from categories ORDER BY id ASC",
    );
    return res.status(200).json(result.rows);
  } catch (err) {
    
    next(err)
  }
});

module.exports = router 