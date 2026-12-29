const pool = require("./db");

async function insertStudent() {
    try {
        const result = await pool.query(
    `INSERT INTO students (id, name, course)
     SELECT COALESCE(MAX(id), 100) + 1, $1, $2
     FROM students
     RETURNING *`,
    ["Sameer", "BCA"]
);

        console.log("Student inserted successfully!");
        console.log(result.rows[0]);

    } catch (error) {
        console.log("Insert failed!");
        console.log("Error code:", error.code);
        console.log("Error message:", error.message);
    } finally {
        await pool.end();
    }
}

insertStudent();