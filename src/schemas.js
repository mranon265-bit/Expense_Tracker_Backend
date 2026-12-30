const { z } = require("zod");

// Biggest number a Postgres INTEGER column can hold
const MAX_INT = 2147483647;

// Small pieces, reused below
const amount = z
  .int("Amount must be a positive integer")
  .positive("Amount must be a positive integer")
  .max(MAX_INT, "Amount is out of range");

const categoryId = z
  .int("Valid category_id is required")
  .positive("Valid category_id is required")
  .max(MAX_INT, "Valid category_id is required");

const date = z.iso.date("Invalid date format. Use YYYY-MM-DD");
const note = z.string("Note must be text");

// Auth
const registerSchema = z.object({
  name: z
    .string("Name is required")
    .trim()
    .min(1, "Name is required")
    .max(255, "Name is too long"),
  // clean the email first, then check it
  email: z
    .string("Valid email is required")
    .trim()
    .toLowerCase()
    .max(255, "Email is too long")
    .pipe(z.email("Valid email is required")),
  password: z
    .string("Password should be a string of at least 8 characters")
    .min(8, "Password should be a string of at least 8 characters"),
});

const loginSchema = z.object({
  email: z
    .string("Email and password are required")
    .trim()
    .toLowerCase()
    .min(1, "Email and password are required"),
  password: z
    .string("Email and password are required")
    .min(1, "Email and password are required"),
});

// optional = may be left out
// nullable = may be null
// nullish  = both
const createExpenseSchema = z.object({
  amount,
  category_id: categoryId,
  note: note.nullish(),
  date: date.nullish(),
});

const updateExpenseSchema = z.object({
  amount: amount.optional(),
  category_id: categoryId.optional(),
  note: note.nullish(),
  date: date.optional(),
});

// Incomes are like expenses, but without a category
const createIncomeSchema = createExpenseSchema.omit({ category_id: true });
const updateIncomeSchema = updateExpenseSchema.omit({ category_id: true });

module.exports = {
  registerSchema,
  loginSchema,
  createExpenseSchema,
  updateExpenseSchema,
  createIncomeSchema,
  updateIncomeSchema,
};
