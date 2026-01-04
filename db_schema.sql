CREATE DATABASE IF NOT EXISTS event_ticketing;

USE event_ticketing;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL, -- Storing plain text for prototype (use hash in production)
  role ENUM('admin', 'customer') NOT NULL DEFAULT 'customer'
);

CREATE TABLE IF NOT EXISTS events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  date DATE NOT NULL,
  price DECIMAL(10, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  event_id INT,
  quantity INT NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  booking_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (event_id) REFERENCES events(id)
);

-- Insert Dummy Data
INSERT INTO users (username, password, role) VALUES 
('admin', '123', 'admin'),
('customer1', '123', 'customer'),
('customer2', '123', 'customer')
ON DUPLICATE KEY UPDATE id=id;

INSERT INTO events (name, date, price) VALUES 
('Music Concert', '2025-02-14', 80.00),
('Art Exhibition', '2025-03-05', 50.00),
('Tech Conference', '2025-04-20', 120.00),
('Food Festival', '2025-05-10', 40.00)
ON DUPLICATE KEY UPDATE id=id;
