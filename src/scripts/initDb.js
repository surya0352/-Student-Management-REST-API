require('dotenv').config();
const mysql = require('mysql2/promise');
const { getDbConfig } = require('../config/db');

const DB_NAME = process.env.DB_NAME || 'student_management_db';

function assertSafeIdentifier(name) {
  if (!/^[a-zA-Z0-9_]+$/.test(name)) {
    throw new Error(`Unsafe database identifier: "${name}". Use only letters, numbers, and underscores.`);
  }
}

async function initDatabase() {
  assertSafeIdentifier(DB_NAME);
  const shouldSeed = process.argv.includes('--seed');

  const connection = await mysql.createConnection(getDbConfig(false));
  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await connection.query(`USE \`${DB_NAME}\``);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS students (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        student_code VARCHAR(30) NOT NULL,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        email VARCHAR(150) NOT NULL,
        phone VARCHAR(20) DEFAULT NULL,
        date_of_birth DATE DEFAULT NULL,
        gender ENUM('male', 'female', 'other') DEFAULT NULL,
        course VARCHAR(120) NOT NULL,
        department VARCHAR(120) DEFAULT NULL,
        enrollment_year SMALLINT UNSIGNED DEFAULT NULL,
        gpa DECIMAL(4, 2) DEFAULT NULL,
        status ENUM('active', 'inactive', 'graduated', 'suspended') NOT NULL DEFAULT 'active',
        address TEXT DEFAULT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_students_student_code (student_code),
        UNIQUE KEY uq_students_email (email),
        KEY idx_students_course (course),
        KEY idx_students_status (status),
        KEY idx_students_name (last_name, first_name)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log(`Database "${DB_NAME}" and table "students" are ready.`);

    if (shouldSeed) {
      await connection.query(`
        INSERT INTO students (
          student_code, first_name, last_name, email, phone, date_of_birth,
          gender, course, department, enrollment_year, gpa, status, address
        ) VALUES
          (
            'STU-2026-001', 'Aarav', 'Sharma', 'aarav.sharma@example.edu', '+91-9876543210',
            '2004-05-14', 'male', 'B.Tech Computer Science', 'Computer Science', 2023,
            8.75, 'active', 'Bengaluru, Karnataka'
          ),
          (
            'STU-2026-002', 'Priya', 'Nair', 'priya.nair@example.edu', '+91-9876543211',
            '2003-11-22', 'female', 'B.Tech Data Science', 'Information Technology', 2022,
            9.10, 'active', 'Kochi, Kerala'
          ),
          (
            'STU-2026-003', 'Rohan', 'Verma', 'rohan.verma@example.edu', '+91-9876543212',
            '2002-08-03', 'male', 'MCA', 'Computer Applications', 2024,
            8.20, 'graduated', 'Pune, Maharashtra'
          )
        ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP
      `);
      console.log('Sample student records seeded.');
    }
  } finally {
    await connection.end();
  }
}

initDatabase().catch((err) => {
  console.error('Database initialization failed:', err.message);
  process.exit(1);
});
