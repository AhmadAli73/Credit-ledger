-- Shop Ledger System (Udhaar Khata) - Database Schema
-- Creates the shop_ledger database and its 4 tables with foreign keys,
-- cascade deletes, indexes, and validation constraints.

CREATE DATABASE IF NOT EXISTS shop_ledger;
USE shop_ledger;

-- 1. Shopkeepers (users)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  shop_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Customers belonging to a shopkeeper
CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  address VARCHAR(255),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_customers_user (user_id)
);

-- 3. Ledger entries (udhaar and payments) for each customer
CREATE TABLE IF NOT EXISTS ledger_entries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  type ENUM('udhaar', 'payment') NOT NULL,
  amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
  description VARCHAR(255),
  entry_date DATE NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  INDEX idx_entries_customer (customer_id),
  INDEX idx_entries_date (entry_date)
);

-- 4. WhatsApp reminder history for each customer
CREATE TABLE IF NOT EXISTS reminders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  message VARCHAR(500) NOT NULL,
  status ENUM('pending', 'sent') DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  sent_at DATETIME NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  INDEX idx_reminders_customer (customer_id)
);
