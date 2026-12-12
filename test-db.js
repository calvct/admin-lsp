require("dotenv").config({ path: ".env.local" });

const mysql = require("mysql2/promise");

async function testConnection() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      connectTimeout: 10000,
    });

    const [rows] = await connection.query(
      "SELECT NOW() AS server_time, DATABASE() AS database_name",
    );

    console.log("Connection successful!");
    console.log(rows);

    await connection.end();
  } catch (error) {
    console.error("Connection failed:");
    console.error(error.code);
    console.error(error.message);
  }
}

testConnection();
