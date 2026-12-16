-- Shop Ledger System (Udhaar Khata) - Demo Seed Data
-- Safe to re-run: deletes existing customers for ahmad@shop.com (cascade removes
-- their entries and reminders) before inserting fresh seed data.
-- T-13: All entries include short descriptions, and Imran Ahmed's payment,
-- Ghulam Mustafa's payment, and a small udhaar for Shazia Bibi are dated
-- CURDATE() so Dashboard "Aaj ka Udhaar" (Rs 500) and "Aaj ki Payment" (Rs 3,200)
-- are non-zero on any demo day while keeping all balances exact (Rs 59,500, 4 overdue).

USE shop_ledger;

-- Look up the demo shopkeeper's user_id dynamically (never hardcode user_id)
SELECT id INTO @uid FROM users WHERE email = 'ahmad@shop.com' LIMIT 1;

-- Clear previous seed data for this user so re-running never duplicates rows
DELETE FROM customers WHERE user_id = @uid;

-- 1. Muhammad Ramzan (Balance: 12,500 | Status: overdue)
INSERT INTO customers (user_id, name, phone, address)
VALUES (@uid, 'Muhammad Ramzan', '0301-1234567', 'Mohalla Islam Nagar');
SET @cid = LAST_INSERT_ID();
INSERT INTO ledger_entries (customer_id, type, amount, description, entry_date) VALUES
  (@cid, 'udhaar',  2400.00,  'Atta 10kg + cheeni',   DATE_SUB(CURDATE(), INTERVAL 75 DAY)),
  (@cid, 'payment', 1000.00,  'Partial cash payment', DATE_SUB(CURDATE(), INTERVAL 68 DAY)),
  (@cid, 'udhaar',  3150.00,  'Ghee 5kg + daal',      DATE_SUB(CURDATE(), INTERVAL 62 DAY)),
  (@cid, 'payment', 2000.00,  'Cash payment',         DATE_SUB(CURDATE(), INTERVAL 55 DAY)),
  (@cid, 'udhaar',  11450.00, 'Monthly rashan',       DATE_SUB(CURDATE(), INTERVAL 49 DAY)),
  (@cid, 'payment', 1500.00,  'Cash payment',         DATE_SUB(CURDATE(), INTERVAL 45 DAY));

-- 2. Shazia Bibi (Balance: 3,200 | Status: active | includes today's udhaar Rs 500)
INSERT INTO customers (user_id, name, phone, address)
VALUES (@uid, 'Shazia Bibi', '0322-1234567', 'Street 4 Block B');
SET @cid = LAST_INSERT_ID();
INSERT INTO ledger_entries (customer_id, type, amount, description, entry_date) VALUES
  (@cid, 'udhaar',  3500.00, 'Cooking oil 5L + tea', DATE_SUB(CURDATE(), INTERVAL 6 DAY)),
  (@cid, 'payment', 800.00,  'Cash payment',         DATE_SUB(CURDATE(), INTERVAL 4 DAY)),
  (@cid, 'udhaar',  500.00,  'Sugar 2kg + soap',     CURDATE());

-- 3. Allah Ditta (Balance: 18,750 | Status: overdue, 32 days overdue)
INSERT INTO customers (user_id, name, phone, address)
VALUES (@uid, 'Allah Ditta', '0345-1234567', 'Near Jamia Masjid');
SET @cid = LAST_INSERT_ID();
INSERT INTO ledger_entries (customer_id, type, amount, description, entry_date) VALUES
  (@cid, 'udhaar',  20000.00, 'Monthly rashan',       DATE_SUB(CURDATE(), INTERVAL 76 DAY)),
  (@cid, 'payment', 1250.00,  'Partial cash payment', DATE_SUB(CURDATE(), INTERVAL 62 DAY));

-- 4. Imran Ahmed (Balance: 0 | Status: clear | payment dated today)
INSERT INTO customers (user_id, name, phone, address)
VALUES (@uid, 'Imran Ahmed', '0313-1234567', 'Main Bazaar Road');
SET @cid = LAST_INSERT_ID();
INSERT INTO ledger_entries (customer_id, type, amount, description, entry_date) VALUES
  (@cid, 'udhaar',  1200.00, 'Rice 5kg + spices',    DATE_SUB(CURDATE(), INTERVAL 6 DAY)),
  (@cid, 'payment', 1200.00, 'Full settlement cash', CURDATE());

-- 5. Naseem Akhtar (Balance: 5,600 | Status: overdue)
INSERT INTO customers (user_id, name, phone, address)
VALUES (@uid, 'Naseem Akhtar', '0300-1234567', 'Street 9 Block C');
SET @cid = LAST_INSERT_ID();
INSERT INTO ledger_entries (customer_id, type, amount, description, entry_date) VALUES
  (@cid, 'udhaar',  7000.00, 'Dry groceries + flour', DATE_SUB(CURDATE(), INTERVAL 57 DAY)),
  (@cid, 'payment', 1400.00, 'Cash payment',          DATE_SUB(CURDATE(), INTERVAL 35 DAY));

-- 6. Ghulam Mustafa (Balance: 8,200 | Status: active | payment dated today)
INSERT INTO customers (user_id, name, phone, address)
VALUES (@uid, 'Ghulam Mustafa', '0333-1234567', 'Railway Colony');
SET @cid = LAST_INSERT_ID();
INSERT INTO ledger_entries (customer_id, type, amount, description, entry_date) VALUES
  (@cid, 'udhaar',  10200.00, 'Monthly rashan',      DATE_SUB(CURDATE(), INTERVAL 11 DAY)),
  (@cid, 'payment', 2000.00,  'Installment payment', CURDATE());

-- 7. Rukhsana Parveen (Balance: 1,450 | Status: active)
INSERT INTO customers (user_id, name, phone, address)
VALUES (@uid, 'Rukhsana Parveen', '0321-1234567', 'Street 2 Block A');
SET @cid = LAST_INSERT_ID();
INSERT INTO ledger_entries (customer_id, type, amount, description, entry_date) VALUES
  (@cid, 'udhaar',  1900.00, 'Milk + biscuits + oil', DATE_SUB(CURDATE(), INTERVAL 4 DAY)),
  (@cid, 'payment', 450.00,  'Cash payment',          DATE_SUB(CURDATE(), INTERVAL 2 DAY));

-- 8. Tariq Mehmood (Balance: 9,800 | Status: overdue)
INSERT INTO customers (user_id, name, phone, address)
VALUES (@uid, 'Tariq Mehmood', '0346-1234567', 'Mohalla Farooqabad');
SET @cid = LAST_INSERT_ID();
INSERT INTO ledger_entries (customer_id, type, amount, description, entry_date) VALUES
  (@cid, 'udhaar',  12000.00, 'Bulk tea + pulses',    DATE_SUB(CURDATE(), INTERVAL 67 DAY)),
  (@cid, 'payment', 2200.00,  'Partial cash payment', DATE_SUB(CURDATE(), INTERVAL 51 DAY));
