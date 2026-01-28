export interface Database {
  public: {
    Tables: {
      members: {
        Row: {
          id: string;
          student_id: string;
          name: string;
          email: string;
          phone: string;
          department: string;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          name: string;
          email: string;
          phone: string;
          department: string;
          status?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          name?: string;
          email?: string;
          phone?: string;
          department?: string;
          status?: string;
          created_at?: string;
        };
      };
      books: {
        Row: {
          id: string;
          code: string;
          title: string;
          author: string;
          category: string;
          stock: number;
          available: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          title: string;
          author: string;
          category: string;
          stock?: number;
          available?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          title?: string;
          author?: string;
          category?: string;
          stock?: number;
          available?: number;
          created_at?: string;
        };
      };
      loans: {
        Row: {
          id: string;
          member_id: string;
          book_id: string;
          loan_date: string;
          due_date: string;
          return_date: string | null;
          status: string;
          fine_amount: number;
          fine_paid: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          member_id: string;
          book_id: string;
          loan_date?: string;
          due_date: string;
          return_date?: string | null;
          status?: string;
          fine_amount?: number;
          fine_paid?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          member_id?: string;
          book_id?: string;
          loan_date?: string;
          due_date?: string;
          return_date?: string | null;
          status?: string;
          fine_amount?: number;
          fine_paid?: boolean;
          created_at?: string;
        };
      };
      transactions: {
        Row: {
          id: string;
          member_id: string;
          loan_id: string | null;
          type: string;
          amount: number;
          description: string;
          payment_method: string;
          status: string;
          transaction_date: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          member_id: string;
          loan_id?: string | null;
          type: string;
          amount: number;
          description: string;
          payment_method: string;
          status?: string;
          transaction_date?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          member_id?: string;
          loan_id?: string | null;
          type?: string;
          amount?: number;
          description?: string;
          payment_method?: string;
          status?: string;
          transaction_date?: string;
          created_at?: string;
        };
      };
    };
  };
}
