
require("dotenv").config();

const express = require("express");
const pool = require("./db");
const helmet = require("helmet");
const cors = require("cors");
const { rateLimit } = require("express-rate-limit");

const {
    body,
    param,
    query,
    validationResult
} = require("express-validator");

const app = express();

// 1. Security Headers
app.use(helmet());

// 2. JSON Body Limit
app.use(express.json({ limit: "10kb" }));

// 3. CORS Configuration
app.use(cors({
    origin: process.env.FRONTEND_URL || "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type"]
}));

// 4. Rate Limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many requests. Please try again later."
    }
});

app.use(limiter);

// 5. Validation Middleware
const validateRequest = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array()
        });
    }

    next();
};

// 6. Home Route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to Student Management System"
    });
});

// 7. Health Check
app.get("/health", async (req, res, next) => {
    try {
        await pool.query("SELECT 1");

        res.status(200).json({
            success: true,
            message: "Server and database are healthy"
        });
    } catch (error) {
        next(error);
    }
});

// 8. GET All Students + Search + Pagination
app.get(
    "/students",
    [
        query("page").optional().isInt({ min: 1 }),
        query("limit").optional().isInt({ min: 1, max: 100 }),
        query("search").optional().isString().trim()
    ],
    validateRequest,
    async (req, res, next) => {
        try {
            const page = Number(req.query.page || 1);
            const limit = Number(req.query.limit || 10);
            const search = req.query.search || "";

            const offset = (page - 1) * limit;
            const searchValue = `%${search}%`;

            const studentsQuery = await pool.query(
                `SELECT * FROM students
                 WHERE name ILIKE $1 OR course ILIKE $1
                 ORDER BY id ASC
                 LIMIT $2 OFFSET $3`,
                [searchValue, limit, offset]
            );

            const countQuery = await pool.query(
                `SELECT COUNT(*) FROM students
                 WHERE name ILIKE $1 OR course ILIKE $1`,
                [searchValue]
            );

            const totalStudents = Number(countQuery.rows[0].count);

            res.status(200).json({
                success: true,
                totalStudents,
                currentPage: page,
                totalPages: Math.ceil(totalStudents / limit),
                students: studentsQuery.rows
            });
        } catch (error) {
            next(error);
        }
    }
);

// 9. GET Student By ID
app.get(
    "/students/:id",
    [param("id").isInt({ min: 1 })],
    validateRequest,
    async (req, res, next) => {
        try {
            const { id } = req.params;

            const result = await pool.query(
                "SELECT * FROM students WHERE id = $1",
                [id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Student not found"
                });
            }

            res.status(200).json({
                success: true,
                student: result.rows[0]
            });
        } catch (error) {
            next(error);
        }
    }
);

// 10. POST Add Student
app.post(
    "/students",
    [
        body("id")
            .isInt({ min: 1 })
            .withMessage("Valid student ID is required")
            .toInt(),

        body("name")
            .isString()
            .trim()
            .notEmpty()
            .withMessage("Name is required"),

        body("course")
            .isString()
            .trim()
            .notEmpty()
            .withMessage("Course is required")
    ],
    validateRequest,
    async (req, res, next) => {
        try {
            const { id, name, course } = req.body;

            const result = await pool.query(
                `INSERT INTO students (id, name, course)
                 VALUES ($1, $2, $3)
                 RETURNING *`,
                [id, name, course]
            );

            res.status(201).json({
                success: true,
                message: "Student added successfully",
                student: result.rows[0]
            });
        } catch (error) {
            if (error.code === "23505") {
                return res.status(409).json({
                    success: false,
                    message: "Student ID already exists"
                });
            }

            next(error);
        }
    }
);

// 11. PUT Update Student
app.put(
    "/students/:id",
    [
        param("id").isInt({ min: 1 }),
        body("name").isString().trim().notEmpty(),
        body("course").isString().trim().notEmpty()
    ],
    validateRequest,
    async (req, res, next) => {
        try {
            const { id } = req.params;
            const { name, course } = req.body;

            const result = await pool.query(
                `UPDATE students
                 SET name = $1, course = $2
                 WHERE id = $3
                 RETURNING *`,
                [name, course, id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Student not found"
                });
            }

            res.status(200).json({
                success: true,
                message: "Student updated successfully",
                student: result.rows[0]
            });
        } catch (error) {
            next(error);
        }
    }
);

// 12. DELETE Student
app.delete(
    "/students/:id",
    [param("id").isInt({ min: 1 })],
    validateRequest,
    async (req, res, next) => {
        try {
            const { id } = req.params;

            const result = await pool.query(
                "DELETE FROM students WHERE id = $1 RETURNING *",
                [id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Student not found"
                });
            }

            res.status(200).json({
                success: true,
                message: "Student deleted successfully",
                student: result.rows[0]
            });
        } catch (error) {
            next(error);
        }
    }
);

// 13. 404 Handler
app.use((req, res, next) => {
    const error = new Error("Route not found");
    error.status = 404;
    next(error);
});

// 14. Centralized Error Handler
app.use((err, req, res, next) => {
    console.error("API Error:", err);

    if (res.headersSent) {
        return next(err);
    }

    // Invalid JSON
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON request body"
        });
    }

    res.status(err.status || 500).json({
        success: false,
        message: err.status
            ? err.message
            : "Internal Server Error"
    });
});

// 15. Start Server
const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

// Database pool error logging
pool.on("error", (error) => {
    console.error("Unexpected database pool error:", error);
});

// Server error logging
server.on("error", (error) => {
    console.error("Server startup error:", error);
});

// 16. Graceful Shutdown
const shutdown = async () => {
    console.log("Shutting down server...");

    server.close(async () => {
        try {
            await pool.end();
            console.log("Server and database connections closed.");
        } catch (error) {
            console.error("Shutdown error:", error);
        }
    });
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
