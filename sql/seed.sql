-- Sample student records for quick verification
USE student_management_db;

INSERT INTO students (
  student_code,
  first_name,
  last_name,
  email,
  phone,
  date_of_birth,
  gender,
  course,
  department,
  enrollment_year,
  gpa,
  status,
  address
) VALUES
  (
    'STU-2026-001',
    'Aarav',
    'Sharma',
    'aarav.sharma@example.edu',
    '+91-9876543210',
    '2004-05-14',
    'male',
    'B.Tech Computer Science',
    'Computer Science',
    2023,
    8.75,
    'active',
    'Bengaluru, Karnataka'
  ),
  (
    'STU-2026-002',
    'Priya',
    'Nair',
    'priya.nair@example.edu',
    '+91-9876543211',
    '2003-11-22',
    'female',
    'B.Tech Data Science',
    'Information Technology',
    2022,
    9.10,
    'active',
    'Kochi, Kerala'
  ),
  (
    'STU-2026-003',
    'Rohan',
    'Verma',
    'rohan.verma@example.edu',
    '+91-9876543212',
    '2002-08-03',
    'male',
    'MCA',
    'Computer Applications',
    2024,
    8.20,
    'graduated',
    'Pune, Maharashtra'
  )
ON DUPLICATE KEY UPDATE
  updated_at = CURRENT_TIMESTAMP;
