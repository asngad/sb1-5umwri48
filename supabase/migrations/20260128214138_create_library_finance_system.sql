/*
  # Library Finance Management System

  1. New Tables
    - `members`
      - `id` (uuid, primary key)
      - `student_id` (text, unique) - Student ID number
      - `name` (text) - Full name
      - `email` (text, unique)
      - `phone` (text)
      - `department` (text)
      - `status` (text) - active/inactive
      - `created_at` (timestamptz)
    
    - `books`
      - `id` (uuid, primary key)
      - `code` (text, unique) - Book code/ISBN
      - `title` (text)
      - `author` (text)
      - `category` (text)
      - `stock` (integer)
      - `available` (integer)
      - `created_at` (timestamptz)
    
    - `loans`
      - `id` (uuid, primary key)
      - `member_id` (uuid, foreign key)
      - `book_id` (uuid, foreign key)
      - `loan_date` (timestamptz)
      - `due_date` (timestamptz)
      - `return_date` (timestamptz, nullable)
      - `status` (text) - borrowed/returned/overdue
      - `fine_amount` (numeric) - Late return fine
      - `fine_paid` (boolean)
      - `created_at` (timestamptz)
    
    - `transactions`
      - `id` (uuid, primary key)
      - `member_id` (uuid, foreign key)
      - `loan_id` (uuid, foreign key, nullable)
      - `type` (text) - fine/membership/other
      - `amount` (numeric)
      - `description` (text)
      - `payment_method` (text) - cash/transfer/card
      - `status` (text) - paid/pending
      - `transaction_date` (timestamptz)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for public access (for demo purposes)
    
  3. Important Notes
    - Fine calculation: Late returns incur fines
    - Transaction tracking: All financial activities recorded
    - Member status: Track active/inactive members
    - Book availability: Real-time stock management
*/

-- Create members table
CREATE TABLE IF NOT EXISTS members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id text UNIQUE NOT NULL,
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  phone text NOT NULL,
  department text NOT NULL,
  status text DEFAULT 'active',
  created_at timestamptz DEFAULT now()
);

-- Create books table
CREATE TABLE IF NOT EXISTS books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  title text NOT NULL,
  author text NOT NULL,
  category text NOT NULL,
  stock integer DEFAULT 0,
  available integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create loans table
CREATE TABLE IF NOT EXISTS loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid REFERENCES members(id) ON DELETE CASCADE,
  book_id uuid REFERENCES books(id) ON DELETE CASCADE,
  loan_date timestamptz DEFAULT now(),
  due_date timestamptz NOT NULL,
  return_date timestamptz,
  status text DEFAULT 'borrowed',
  fine_amount numeric DEFAULT 0,
  fine_paid boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid REFERENCES members(id) ON DELETE CASCADE,
  loan_id uuid REFERENCES loans(id) ON DELETE SET NULL,
  type text NOT NULL,
  amount numeric NOT NULL,
  description text NOT NULL,
  payment_method text NOT NULL,
  status text DEFAULT 'paid',
  transaction_date timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE books ENABLE ROW LEVEL SECURITY;
ALTER TABLE loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (demo purposes)
CREATE POLICY "Allow public read access to members"
  ON members FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert to members"
  ON members FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update to members"
  ON members FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete from members"
  ON members FOR DELETE
  TO public
  USING (true);

CREATE POLICY "Allow public read access to books"
  ON books FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert to books"
  ON books FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update to books"
  ON books FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete from books"
  ON books FOR DELETE
  TO public
  USING (true);

CREATE POLICY "Allow public read access to loans"
  ON loans FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert to loans"
  ON loans FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update to loans"
  ON loans FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete from loans"
  ON loans FOR DELETE
  TO public
  USING (true);

CREATE POLICY "Allow public read access to transactions"
  ON transactions FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert to transactions"
  ON transactions FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update to transactions"
  ON transactions FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete from transactions"
  ON transactions FOR DELETE
  TO public
  USING (true);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_loans_member_id ON loans(member_id);
CREATE INDEX IF NOT EXISTS idx_loans_book_id ON loans(book_id);
CREATE INDEX IF NOT EXISTS idx_loans_status ON loans(status);
CREATE INDEX IF NOT EXISTS idx_transactions_member_id ON transactions(member_id);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_transaction_date ON transactions(transaction_date);