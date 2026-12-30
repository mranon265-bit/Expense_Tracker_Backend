require("dotenv").config();

const authenticateToken = require('../middleware/auth')
const jwt = require("jsonwebtoken");
const express = require("express");
const bcrypt = require("bcrypt");
const db = require("../config/db");
const validate = require("../middleware/validate");
const { registerSchema, loginSchema } = require("../schemas");
const router=express.Router()

// register
router.post("/register", validate(registerSchema), async (req, res, next) => {
  const { name, email, password } = req.body;

  try {
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await db.query(
      "INSERT INTO users (name,email,password) values ($1,$2,$3) returning id,name,email",
      [name, email, passwordHash],
    );

    return res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code == "23505") {
      return res.status(400).json({ error: "Email already registered" });
    }
    next(err)
  }
 
});

// login shit
router.post("/login", validate(loginSchema), async (req, res, next) => {
  const { email, password } = req.body;

  try {
    const result = await db.query(
      "SELECT id,password FROM users WHERE email=$1",
      [email],
    );

    if (result.rows.length == 0) {
      return res.status(401).json({ error: "Invalid Credentials" });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ error: "Invalid Credentials" });
    }

    const token=jwt.sign(
      {userId: user.id},
      process.env.JWT_SECRET,
      {expiresIn:'7d'}
    )
    return res.status(200).json({token})
  } 
  
  catch (err) {
    next(err)
  }
});


router.get('/me', authenticateToken, (req, res) => {
  return res.status(200).json({ userId: req.userId });
});

module.exports= router