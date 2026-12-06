export type Withdrawal = {
  id: string;
  name: string;
  reference: string;
  email: string;
  received_at: string;
  customer_sent_at: string | null;
  merchant_sent_at: string | null;
};
