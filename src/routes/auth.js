require("dotenv").config();

const authenticateToken = require('../middleware/auth')
const jwt = require("jsonwebtoken");
const express = require("express");
const bcrypt = require("bcrypt");
const db = require("../config/db");
const router=express.Router()

// register
router.post("/register", async (req, res,next) => {
  if(!req.body){
    return res.status(400).json({error:"Empty request body"});
  }
  const name = req.body.name;
  const email = req.body.email;
  const password = req.body.password;
  

  if (!name || typeof name !== "string" || name.trim() === "") {
    return res.status(400).json({ error: "Name is required" });
  }

  if (!email || typeof email !== "string" || !email.includes("@")) {
    return res.status(400).json({ error: "Valid email is required" });
  }
  if (!password || typeof password !== "string" || password.length < 8) {
    return res
      .status(400)
      .json({ error: "Password should be a string of at least 8 characters" });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await db.query(
      "INSERT INTO users (name,email,password) values ($1,$2,$3) returning id,name,email",
      [name.trim(), email.trim().toLowerCase(), passwordHash],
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
router.post("/login", async (req, res,next) => {
  if(!req.body){
    return res.status(400).json({error:"Empty request body"});
  }
  const email = req.body.email;
  const password = req.body.password;
  if (
    !email ||
    typeof email !== "string" ||
    !password ||
    typeof password !== "string"
  ) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    const result = await db.query(
      "SELECT id,password FROM users WHERE email=$1",
      [email.trim().toLowerCase()],
    );

    if (result.rows.length == 0) {
      return res.status(401).json({ error: "Invalid Credentials" });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ error: "Invalid credentials" });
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