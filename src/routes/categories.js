const express = require("express");
const db = require("../config/db");
const authenticateToken = require("../middleware/auth");

const router = express.Router();

router.get("/", authenticateToken, async (req, res) => {
  try {
    const result = await db.query(
      "SELECT id,name from categories ORDER BY id ASC",
    );
    return res.status(200).json(result.rows);
  } catch (err) {
    console.log(err);
    return res.status(500).json({ err: "Internal server error" });
  }
});

module.exports = router 